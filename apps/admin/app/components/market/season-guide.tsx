import type {ReactNode} from 'react';

import {Link, useSearchParams} from 'react-router';

import {useMarketSupply} from '@grov/hooks';
import type {CropCalendarEntry, SupplyAssessment} from '@grov/models';
import {
  Badge,
  Button,
  EmptyState,
  Segmented,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Tag,
} from '@grov/ui';

import {MONTH_NAMES} from '../../lib/dashboard/season';
import {
  actionCounts,
  type CropGuide,
  cropGuides,
  type GuideItem,
  guideItems,
  type GuideSort,
  type Show,
  sortGuideItems,
  stanceWindows,
} from '../../lib/market/season-guide';
import {paths} from '../../paths';
import {CropMonthHeader} from './crop-month-strip';
import {SeasonRibbon} from './season-ribbon';
import {SupplyClassChip} from './supply-class-chip';

const guideColumns = 'lg:grid-cols-[10rem_minmax(0,15rem)_minmax(0,1fr)_6rem]';

const shows = ['ALL', 'STOCK', 'SELL', 'HOLD', 'NONE'] as const;
const showLabel: Record<Show, string> = {
  ALL: 'All',
  STOCK: 'Stock now',
  SELL: 'Sell now',
  HOLD: 'Hold',
  NONE: 'No call',
};
const sorts: readonly {value: GuideSort; label: string}[] = [
  {value: 'action', label: 'Needs action first'},
  {value: 'change', label: 'Changes soonest'},
  {value: 'name', label: 'A to Z'},
];
const badgeTone = {STOCK: 'flame', HOLD: 'sky', SELL: 'palm'} as const;
const badgeText = {STOCK: 'Stock now', HOLD: 'Hold', SELL: 'Sell now'} as const;

function windowLine(guide: CropGuide) {
  const w = stanceWindows(guide.advice.stances);
  return [
    w.stock && `Stock ${w.stock}${w.best ? ` (best ${w.best})` : ''}`,
    w.hold && `Hold ${w.hold}`,
    w.sell && `Sell ${w.sell}${guide.sellEstimated ? ' (estimated)' : ''}`,
  ]
    .filter(Boolean)
    .join(' · ');
}

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;

interface CropRowProps {
  item: GuideItem;
  month: number;
  supply?: {class: SupplyAssessment['supplyClass']; live: boolean};
}

function CropRow({item: {guide, now}, month, supply}: CropRowProps) {
  const showSupply = supply?.live && supply.class !== 'INSUFFICIENT_EVIDENCE';
  const mixed = guide.splitMonths >= 3;
  return (
    <li className={'admin-row-in grid gap-3 px-4 py-3 lg:items-start ' + guideColumns}>
      <div className="grid content-start gap-1">
        <h3 className="text-body font-semibold">{guide.name}</h3>
        <p className="text-body-sm text-ink-muted">
          {guide.varieties.length ? guide.varieties.join(', ') + ' · ' : ''}
          {plural(guide.states.length, 'state')}
        </p>
        {guide.basis === 'DRAFT' && (
          <Tag tone="estimate" className="justify-self-start">
            Draft
          </Tag>
        )}
      </div>
      <div className="grid content-start gap-1.5">
        <div className="flex flex-wrap items-center gap-2">
          {now.action ? (
            <Badge tone={badgeTone[now.action]}>
              {now.best ? 'Best time to stock' : badgeText[now.action]}
            </Badge>
          ) : (
            <Badge>No call</Badge>
          )}
          {showSupply && supply && <SupplyClassChip supplyClass={supply.class} live />}
        </div>
        <p className="text-body-sm">{now.sentence}</p>
      </div>
      <div className="grid gap-1.5">
        <CropMonthHeader className="lg:hidden" />
        <SeasonRibbon advice={guide.advice} now={month} />
        <p className="text-body-sm text-ink-muted">{windowLine(guide) || 'No windows set.'}</p>
        {mixed && (
          <p className="text-body-sm text-ink-muted">
            Harvest timing differs by state. Filter to one state for a clear call.
          </p>
        )}
        <details>
          <summary className="cursor-pointer text-body-sm underline underline-offset-4">
            States and basis
          </summary>
          <div className="mt-2 grid max-w-prose gap-1.5 text-body-sm">
            <p>
              {guide.basis === 'APPROVED'
                ? 'From approved entries for '
                : 'From unreviewed drafts for '}
              {guide.states.join(', ')}.
            </p>
            {guide.basis === 'DRAFT' && (
              <p>The supply model does not read drafts until they are approved.</p>
            )}
            {guide.basis === 'APPROVED' && guide.drafts > 0 && (
              <p>
                {guide.drafts} more {guide.drafts === 1 ? 'entry is' : 'entries are'} waiting for
                review and not counted here.
              </p>
            )}
            {guide.sellEstimated && (
              <p>
                No lean season is set, so the sell window is worked out from the months before the
                next harvest.
              </p>
            )}
            {showSupply && (
              <Link to={paths.supply} className="underline underline-offset-4">
                Supply evidence
              </Link>
            )}
          </div>
        </details>
      </div>
      <div className="lg:justify-self-end">
        <Button size="sm" variant="outline" asChild>
          <Link to={`${paths.cropCalendarReview}?status=ALL&q=${encodeURIComponent(guide.name)}`}>
            Manage
          </Link>
        </Button>
      </div>
    </li>
  );
}

interface SeasonGuideProps {
  entries: readonly CropCalendarEntry[];
  filtered: boolean;
  /** The month in Lagos, 1 to 12. */
  month: number;
  /** The search and state filters the page owns, shown above the guide's own controls. */
  toolbar: ReactNode;
  legend: ReactNode;
  onPropose?: () => void;
}

/** One row per food with its twelve-month stock, hold and sell bar, filtered and sorted by action. */
export function SeasonGuide({
  entries,
  filtered,
  month,
  toolbar,
  legend,
  onPropose,
}: SeasonGuideProps) {
  const [params, setParams] = useSearchParams();
  const show = shows.find(value => value === params.get('show')) ?? 'ALL';
  const sort = sorts.find(option => option.value === params.get('sort'))?.value ?? 'action';
  const patch = (key: string, value: string | undefined) =>
    setParams(
      prev => {
        const next = new URLSearchParams(prev);
        if (value) next.set(key, value);
        else next.delete(key);
        return next;
      },
      {replace: true, preventScrollReset: true}
    );
  const supply = useMarketSupply();
  const supplyByCode = new Map(
    (supply.data ?? []).map(item => [
      item.commodityCode,
      {class: item.supplyClass, live: item.gate?.live === true},
    ])
  );
  const items = guideItems(cropGuides(entries), month);
  const counts = actionCounts(items);
  const visible = sortGuideItems(
    show === 'ALL' ? items : items.filter(item => (item.now.action ?? 'NONE') === show),
    sort
  );
  const drafts = items.filter(item => item.guide.basis === 'DRAFT').length;
  return (
    <div className="grid gap-3">
      {toolbar}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented<Show>
          label="Show"
          size="sm"
          value={show}
          options={shows.map(value => ({
            value,
            label: showLabel[value] + ' ' + counts[value],
          }))}
          onChange={value => patch('show', value === 'ALL' ? undefined : value)}
        />
        <Select
          value={sort}
          onValueChange={value => patch('sort', value === 'action' ? undefined : value)}
        >
          <SelectTrigger aria-label="Sort crops" className="h-9 w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {sorts.map(option => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <p className="max-w-prose text-body-sm text-ink-muted">
          {MONTH_NAMES[month - 1]} in Lagos. Timing comes from the crop calendar only, not prices or
          how long a crop keeps. Check{' '}
          <Link to={paths.marketPrices} className="underline underline-offset-4">
            prices
          </Link>{' '}
          before you commit stock.
          {drafts > 0 && ` ${plural(drafts, 'crop')} still on drafts.`}
        </p>
        {legend}
      </div>
      {!items.length ? (
        <EmptyState
          title={filtered ? 'No crops match these filters' : 'No crop calendars yet'}
          description={
            filtered
              ? undefined
              : 'Add a crop calendar with harvest months and this page will say when to stock, hold and sell.'
          }
          action={
            !filtered && onPropose ? <Button onClick={onPropose}>Propose entry</Button> : undefined
          }
        />
      ) : !visible.length ? (
        <EmptyState title={'No crops to ' + showLabel[show].toLowerCase() + ' this month'} />
      ) : (
        <div className="overflow-hidden rounded-md border border-line bg-surface">
          <div
            aria-hidden="true"
            className={
              'hidden border-b border-line px-4 py-2 text-chip text-ink-muted lg:grid ' +
              guideColumns
            }
          >
            <span>Food</span>
            <span>This month</span>
            <CropMonthHeader />
            <span />
          </div>
          <ul className="divide-y divide-line">
            {visible.map(item => (
              <CropRow
                key={item.guide.key}
                item={item}
                month={month}
                supply={item.guide.codes.map(code => supplyByCode.get(code)).find(s => s?.live)}
              />
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
