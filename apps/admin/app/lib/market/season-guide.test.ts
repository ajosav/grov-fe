import type {CropCalendarEntry} from '@grov/models';

import {
  actionCounts,
  combineStances,
  cropGuides,
  entryPlan,
  entryStances,
  guidance,
  guideItems,
  sortGuideItems,
  stanceRuns,
  stanceWindows,
} from './season-guide';

const sorghum = {
  plantingMonths: [5, 6],
  harvestMonths: [10, 11, 12],
  peakHarvestMonths: [11],
  leanMonths: [6, 7, 8],
};

it('stocks in harvest, holds until the first lean month, then sells down to the next harvest', () => {
  expect(entryStances(sorghum)).toEqual([
    'HOLD',
    'HOLD',
    'HOLD',
    'HOLD',
    'HOLD',
    'SELL',
    'SELL',
    'SELL',
    'SELL',
    'STOCK',
    'STOCK_BEST',
    'STOCK',
  ]);
  expect(entryPlan(sorghum).estimated).toBe(false);
});

it('gives no advice without harvest months', () => {
  const none = entryPlan({...sorghum, harvestMonths: [], peakHarvestMonths: []});
  expect(none.stances.every(s => s === null)).toBe(true);
});

it('still gives a sell point when no lean season is set, and says it is estimated', () => {
  const plan = entryPlan({...sorghum, leanMonths: []});
  expect(plan.estimated).toBe(true);
  // Nine months between harvest and harvest: the last third (three months) is the sell window.
  expect(plan.stances.filter(s => s === 'SELL')).toHaveLength(3);
  expect(plan.stances.filter(s => s === 'HOLD')).toHaveLength(6);
  expect(plan.stances[6]).toBe('SELL');
  expect(plan.stances[8]).toBe('SELL');
  expect(plan.stances[5]).toBe('HOLD');
  // A short gap still gets one sell month.
  const short = entryPlan({
    plantingMonths: [],
    harvestMonths: [3, 4, 5, 6, 7, 8, 9, 10],
    peakHarvestMonths: [],
    leanMonths: [],
  });
  expect(short.stances.filter(s => s === 'SELL')).toHaveLength(1);
});

it('handles a harvest run that wraps the year', () => {
  const stances = entryStances({
    plantingMonths: [6, 7],
    harvestMonths: [11, 12, 1],
    peakHarvestMonths: [12],
    leanMonths: [7, 8, 9],
  });
  expect(stances[10]).toBe('STOCK');
  expect(stances[11]).toBe('STOCK_BEST');
  expect(stances[0]).toBe('STOCK');
  expect(stances[1]).toBe('HOLD');
  expect(stances[6]).toBe('SELL');
  expect(stances[9]).toBe('SELL');
});

it('takes the cautious call when states disagree and marks the month', () => {
  const kano = entryStances(sorghum);
  const kebbi = entryStances({...sorghum, harvestMonths: [11, 12], peakHarvestMonths: []});
  const advice = combineStances([kano, kebbi]);
  expect(advice.entries).toBe(2);
  expect(advice.stances[9]).toBe('SELL');
  expect(advice.agree[9]).toBe(false);
  expect(advice.agree[0]).toBe(true);
});

it('describes the windows and this month in plain words', () => {
  const advice = combineStances([entryStances(sorghum)]);
  expect(stanceWindows(advice.stances)).toEqual({
    stock: 'Oct to Dec',
    best: 'Nov',
    hold: 'Jan to May',
    sell: 'Jun to Sep',
  });
  expect(guidance(advice, 11).sentence).toBe('Best time to stock. Harvest peaks this month.');
  expect(guidance(advice, 10).sentence).toBe('Stock window. The best month is Nov.');
  expect(guidance(advice, 3)).toMatchObject({
    action: 'HOLD',
    next: {action: 'SELL', month: 6, inMonths: 3},
  });
  expect(guidance(advice, 3).sentence).toBe('Hold. Start selling in June, in 3 months.');
  expect(guidance(advice, 9).sentence).toBe(
    'Sell from stock. Clear it by September, before harvest starts in October.'
  );
});

it('builds one bar of runs from January', () => {
  const runs = stanceRuns(combineStances([entryStances(sorghum)]).stances);
  expect(runs.map(run => [run.stance, run.start, run.length])).toEqual([
    ['HOLD', 1, 5],
    ['SELL', 6, 4],
    ['STOCK', 10, 1],
    ['STOCK_BEST', 11, 1],
    ['STOCK', 12, 1],
  ]);
});

const entry = (
  name: string,
  state: string,
  status: CropCalendarEntry['status'],
  months = sorghum
) =>
  ({
    id: name + state + status,
    commodity: {id: name, code: name.toUpperCase(), name},
    state,
    status,
    season: 'MAIN',
    ...months,
  }) as unknown as CropCalendarEntry;

it('rolls varieties and states into one guide per food, approved first, retired ignored', () => {
  const guides = cropGuides([
    entry('Millet', 'Kano', 'PROPOSED'),
    entry('Gari (white)', 'Oyo', 'APPROVED'),
    entry('Gari (yellow)', 'Kano', 'APPROVED'),
    entry('Gari (yellow)', 'Kebbi', 'PROPOSED'),
    entry('Yam', 'Benue', 'RETIRED'),
  ]);
  expect(guides.map(g => [g.name, g.basis, g.drafts, g.varieties, g.states])).toEqual([
    ['Gari', 'APPROVED', 1, ['White', 'Yellow'], ['Kano', 'Oyo']],
    ['Millet', 'DRAFT', 1, [], ['Kano']],
  ]);
});

it('flags a food whose states disagree, and a sell window that is only estimated', () => {
  const [rice] = cropGuides([
    entry('Rice (local)', 'Kano', 'APPROVED', {...sorghum, leanMonths: []}),
    entry('Rice (local)', 'Ebonyi', 'APPROVED', {
      ...sorghum,
      harvestMonths: [8, 9],
      peakHarvestMonths: [],
      leanMonths: [],
    }),
  ]);
  expect(rice?.sellEstimated).toBe(true);
  expect(rice?.splitMonths).toBeGreaterThan(0);
});

it('counts, filters and sorts crops by what this month asks for', () => {
  const guides = cropGuides([
    entry('Alpha', 'Kano', 'APPROVED'),
    entry('Beta', 'Kano', 'APPROVED', {...sorghum, peakHarvestMonths: []}),
    entry('Gamma', 'Kano', 'APPROVED', {...sorghum, harvestMonths: [], peakHarvestMonths: []}),
  ]);
  const november = guideItems(guides, 11);
  expect(actionCounts(november)).toEqual({ALL: 3, STOCK: 2, HOLD: 0, SELL: 0, NONE: 1});
  expect(sortGuideItems(november, 'action').map(i => i.guide.name)).toEqual([
    'Alpha',
    'Beta',
    'Gamma',
  ]);
  expect(actionCounts(guideItems(guides, 7))).toMatchObject({SELL: 2, NONE: 1});
  expect(sortGuideItems(guideItems(guides, 7), 'name').map(i => i.guide.name)[0]).toBe('Alpha');
});
