import type {CropCalendarEntry} from '@grov/models';

import {MONTH_NAMES} from '../dashboard/season';
import {monthsSummary} from './calendar';

/**
 * What a buyer does in a month, worked out from the crop calendar alone. It never reads prices:
 * the calendar says when supply arrives and when it runs short, not what either costs.
 */
export const stances = ['STOCK_BEST', 'STOCK', 'HOLD', 'SELL'] as const;
export type Stance = (typeof stances)[number];
/** Peak harvest is still the stock window; the group is what the month asks you to do. */
export type Action = 'STOCK' | 'HOLD' | 'SELL';
export type MonthStances = readonly (Stance | null)[];

type Months = Pick<
  CropCalendarEntry,
  'plantingMonths' | 'harvestMonths' | 'peakHarvestMonths' | 'leanMonths'
>;

const wrap = (month: number) => ((((month - 1) % 12) + 12) % 12) + 1;
const blank = (): (Stance | null)[] => Array.from({length: 12}, () => null);

export const actionOf = (stance: Stance): Action =>
  stance === 'HOLD' || stance === 'SELL' ? stance : 'STOCK';

/**
 * Harvest months are the stock window (peak months are the best of it). The months after harvest
 * are a hold until the first lean month, then a sell-down until the next harvest starts, so stock
 * is cleared before new crop arrives. With no lean month set, the sell window is estimated as the
 * last third of that gap (one to three months), and `estimated` says so. Planting months carry no
 * action of their own. An entry with no harvest gives no advice.
 */
export function entryPlan(entry: Months): {stances: (Stance | null)[]; estimated: boolean} {
  const out = blank();
  const harvest = new Set(entry.harvestMonths);
  if (harvest.size === 0 || harvest.size === 12) return {stances: out, estimated: false};
  const peak = new Set(entry.peakHarvestMonths);
  const lean = new Set(entry.leanMonths);
  for (const month of harvest) out[month - 1] = peak.has(month) ? 'STOCK_BEST' : 'STOCK';
  const last = [...harvest].find(month => !harvest.has(wrap(month + 1)));
  if (last === undefined) return {stances: out, estimated: false};
  const gap: number[] = [];
  for (let month = wrap(last + 1); !harvest.has(month); month = wrap(month + 1)) gap.push(month);
  const leanAt = gap.findIndex(month => lean.has(month));
  const estimated = leanAt < 0 && gap.length > 0;
  const sellFrom =
    leanAt >= 0 ? leanAt : gap.length - Math.min(3, Math.max(1, Math.floor(gap.length / 3)));
  gap.forEach((month, index) => {
    out[month - 1] = index >= sellFrom ? 'SELL' : 'HOLD';
  });
  return {stances: out, estimated};
}

export const entryStances = (entry: Months) => entryPlan(entry).stances;

/** When entries tie in a month, the cautious call wins: never promise a stock window on a split. */
const tieOrder: readonly Stance[] = ['HOLD', 'SELL', 'STOCK', 'STOCK_BEST'];

export interface CropAdvice {
  stances: MonthStances;
  /** False for a month where the entries (states) did not all say the same. */
  agree: readonly boolean[];
  /** Entries that gave advice, i.e. had harvest months. */
  entries: number;
}

export function combineStances(all: readonly MonthStances[]): CropAdvice {
  const used = all.filter(item => item.some(Boolean));
  const stancesOut: (Stance | null)[] = blank();
  const agree: boolean[] = Array.from({length: 12}, () => true);
  for (let index = 0; index < 12; index += 1) {
    const counts = new Map<Stance, number>();
    for (const item of used) {
      const stance = item[index];
      if (stance) counts.set(stance, (counts.get(stance) ?? 0) + 1);
    }
    const top = Math.max(0, ...counts.values());
    const winner = tieOrder.find(stance => counts.get(stance) === top);
    if (winner && top > 0) {
      stancesOut[index] = winner;
      agree[index] = top === used.length;
    }
  }
  return {stances: stancesOut, agree, entries: used.length};
}

export interface Run {
  stance: Stance | null;
  /** Grid column, 1 to 12. */
  start: number;
  length: number;
}

/** Neighbouring months with the same stance, left to right from January, for one bar. */
export function stanceRuns(stancesIn: MonthStances): Run[] {
  const runs: Run[] = [];
  stancesIn.forEach((stance, index) => {
    const previous = runs[runs.length - 1];
    if (previous && previous.stance === stance) previous.length += 1;
    else runs.push({stance, start: index + 1, length: 1});
  });
  return runs;
}

const monthsOf = (stancesIn: MonthStances, match: (stance: Stance) => boolean) =>
  stancesIn.flatMap((stance, index) => (stance && match(stance) ? [index + 1] : []));

/** "Oct to Dec" for each window, or null when the calendar sets none. */
export function stanceWindows(stancesIn: MonthStances) {
  const text = (months: number[]) => (months.length ? monthsSummary(months) : null);
  return {
    stock: text(monthsOf(stancesIn, stance => stance === 'STOCK' || stance === 'STOCK_BEST')),
    best: text(monthsOf(stancesIn, stance => stance === 'STOCK_BEST')),
    hold: text(monthsOf(stancesIn, stance => stance === 'HOLD')),
    sell: text(monthsOf(stancesIn, stance => stance === 'SELL')),
  };
}

export interface Guidance {
  action: Action | null;
  best: boolean;
  /** The first month that asks for something different, and how far off it is. */
  next: {action: Action; month: number; inMonths: number} | null;
  /** One plain sentence on what to do this month. */
  sentence: string;
}

const name = (month: number) => MONTH_NAMES[month - 1] ?? '';

export function guidance(advice: CropAdvice, month: number): Guidance {
  const now = advice.stances[month - 1] ?? null;
  if (!now) {
    return {
      action: null,
      best: false,
      next: null,
      sentence: advice.entries
        ? 'No call for this month.'
        : 'Add harvest months to get stock, hold and sell timing.',
    };
  }
  const action = actionOf(now);
  let next: Guidance['next'] = null;
  for (let ahead = 1; ahead < 12 && !next; ahead += 1) {
    const stance = advice.stances[wrap(month + ahead) - 1];
    if (stance && actionOf(stance) !== action) {
      next = {action: actionOf(stance), month: wrap(month + ahead), inMonths: ahead};
    }
  }
  const windows = stanceWindows(advice.stances);
  const sellsAt = (months: number) => (months === 1 ? 'next month' : `in ${months} months`);
  let sentence: string;
  if (now === 'STOCK_BEST') sentence = 'Best time to stock. Harvest peaks this month.';
  else if (action === 'STOCK') {
    sentence = windows.best
      ? `Stock window. The best month is ${windows.best}.`
      : `Stock window. Harvest runs ${windows.stock}.`;
  } else if (action === 'HOLD') {
    sentence =
      next?.action === 'SELL'
        ? `Hold. Start selling in ${name(next.month)}, ${sellsAt(next.inMonths)}.`
        : 'Hold.';
  } else {
    sentence =
      next?.action === 'STOCK'
        ? `Sell from stock. Clear it by ${name(wrap(next.month - 1))}, before harvest starts in ${name(next.month)}.`
        : 'Sell from stock.';
  }
  return {action, best: now === 'STOCK_BEST', next, sentence};
}

export const actionLabel = {STOCK: 'Stock', HOLD: 'Hold', SELL: 'Sell from stock'} as const;
export const stanceLabel = {
  STOCK_BEST: 'Best time to stock',
  STOCK: 'Stock',
  HOLD: 'Hold',
  SELL: 'Sell from stock',
} as const;

/** "Maize (white)" is the food Maize, variety White. Names with no brackets are their own food. */
export const foodOf = (name: string) => name.replace(/\s*\([^)]*\)\s*$/, '').trim();
const varietyOf = (name: string) => {
  const inside = /\(([^)]*)\)\s*$/.exec(name)?.[1]?.trim();
  return inside ? inside.charAt(0).toUpperCase() + inside.slice(1) : null;
};

export interface CropGuide {
  /** The food, lower case: all varieties and states of it share one guide. */
  key: string;
  name: string;
  varieties: string[];
  /** Commodity codes behind the guide, for looking up supply assessments. */
  codes: string[];
  advice: CropAdvice;
  states: string[];
  /** Approved entries drive the guide; with none, drafts do, and the guide says so. */
  basis: 'APPROVED' | 'DRAFT';
  drafts: number;
  /** True when no entry sets a lean season, so the sell window is worked out from harvest. */
  sellEstimated: boolean;
  /** Months where states disagree, e.g. rice, whose harvest differs by region. */
  splitMonths: number;
}

/** One guide per food, rolled up across its varieties and states; retired entries are ignored. */
export function cropGuides(entries: readonly CropCalendarEntry[]): CropGuide[] {
  const byFood = new Map<string, CropCalendarEntry[]>();
  for (const entry of entries) {
    if (entry.status === 'RETIRED') continue;
    const key = foodOf(entry.commodity.name).toLowerCase();
    byFood.set(key, [...(byFood.get(key) ?? []), entry]);
  }
  return [...byFood.entries()]
    .map(([key, rows]) => {
      const approved = rows.filter(row => row.status === 'APPROVED');
      const used = approved.length ? approved : rows;
      const plans = used.map(row => entryPlan(row));
      const advice = combineStances(plans.map(plan => plan.stances));
      const first = rows[0] as CropCalendarEntry;
      return {
        key,
        name: foodOf(first.commodity.name),
        varieties: [...new Set(rows.flatMap(row => varietyOf(row.commodity.name) ?? []))].sort(),
        codes: [...new Set(rows.map(row => row.commodity.code))],
        advice,
        states: [...new Set(used.map(row => row.state))].sort(),
        basis: approved.length ? ('APPROVED' as const) : ('DRAFT' as const),
        drafts: rows.length - approved.length,
        sellEstimated: plans.some(plan => plan.estimated),
        splitMonths: advice.agree.filter(agrees => !agrees).length,
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

export type Show = Action | 'NONE' | 'ALL';
export type GuideSort = 'action' | 'change' | 'name';
export interface GuideItem {
  guide: CropGuide;
  now: Guidance;
}

export const guideItems = (guides: readonly CropGuide[], month: number): GuideItem[] =>
  guides.map(guide => ({guide, now: guidance(guide.advice, month)}));

export function actionCounts(items: readonly GuideItem[]) {
  const counts: Record<Show, number> = {ALL: items.length, STOCK: 0, HOLD: 0, SELL: 0, NONE: 0};
  for (const item of items) counts[item.now.action ?? 'NONE'] += 1;
  return counts;
}

const rank = {STOCK: 0, SELL: 1000, HOLD: 2000, NONE: 3000} as const;

/**
 * `action`: stock first (best months leading), then sell, hold, and no call, so what needs doing
 * comes first. `change`: the crops whose call changes soonest. `name`: A to Z.
 */
export function sortGuideItems(items: readonly GuideItem[], sort: GuideSort): GuideItem[] {
  const score = ({now}: GuideItem) =>
    sort === 'change'
      ? (now.next?.inMonths ?? 99)
      : rank[now.action ?? 'NONE'] + (now.best ? 0 : 100) + (now.next?.inMonths ?? 12);
  return [...items].sort((a, b) =>
    sort === 'name'
      ? a.guide.name.localeCompare(b.guide.name)
      : score(a) - score(b) || a.guide.name.localeCompare(b.guide.name)
  );
}
