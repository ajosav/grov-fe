import {MONTH_NAMES} from '../dashboard/season';

export const phases = [
  {field: 'plantingMonths', label: 'Planting', mark: 'P'},
  {field: 'harvestMonths', label: 'Harvest', mark: 'H'},
  {field: 'peakHarvestMonths', label: 'Peak harvest', mark: '★'},
  {field: 'leanMonths', label: 'Lean', mark: 'L'},
] as const;

type PhaseField = (typeof phases)[number]['field'];
export type CalendarSelection = Record<PhaseField, readonly number[]>;

export function calendarCells(selection: CalendarSelection) {
  return MONTH_NAMES.map((month, index) => ({
    month,
    active: phases.filter(({field}) => selection[field].includes(index + 1)),
  }));
}

export function calendarFieldErrors(selection: CalendarSelection) {
  const errors: Partial<Record<PhaseField, string>> = {};
  for (const field of ['plantingMonths', 'harvestMonths'] as const) {
    const months = new Set(selection[field]);
    const starts = [...months].filter(month => !months.has(month === 1 ? 12 : month - 1));
    if (months.size && starts.length !== 1) errors[field] = 'Choose one continuous run of months.';
  }
  if (selection.plantingMonths.some(month => selection.harvestMonths.includes(month))) {
    errors.plantingMonths = 'Planting and harvest cannot share a month.';
  }
  if (selection.peakHarvestMonths.some(month => !selection.harvestMonths.includes(month))) {
    errors.peakHarvestMonths = 'Choose peak months within the harvest period.';
  }
  return errors;
}

/** The phase that colours a month when several apply: peak, then harvest, planting, lean. */
export const phaseStrength = [
  'peakHarvestMonths',
  'harvestMonths',
  'plantingMonths',
  'leanMonths',
] as const satisfies readonly PhaseField[];

type Lead = PhaseField | null;

/**
 * One bar of twelve months. Neighbouring months with the same leading phase form a run: `first`
 * and `last` say where a run starts and ends, so the bar can round its ends and put the mark
 * once per run instead of once per month.
 */
export function calendarBar(selection: CalendarSelection) {
  const cells = calendarCells(selection);
  const leads: Lead[] = cells.map(
    ({active}) => phaseStrength.find(field => active.some(phase => phase.field === field)) ?? null
  );
  return cells.map(({month}, index) => {
    const lead = leads[index] ?? null;
    return {
      month,
      lead,
      first: index === 0 || leads[index - 1] !== lead,
      last: index === leads.length - 1 || leads[index + 1] !== lead,
    };
  });
}

/**
 * The months from `from` forward to `to`, wrapping past December: Nov to Feb is 11, 12, 1, 2.
 * Seasons wrap, so the run always goes forward from the first month picked.
 */
export function monthRange(from: number, to: number) {
  const months = [from];
  for (let month = from; month !== to;) {
    month = month === 12 ? 1 : month + 1;
    months.push(month);
  }
  return months.sort((a, b) => a - b);
}

const short = (month: number) => (MONTH_NAMES[month - 1] ?? '').slice(0, 3);

/** "Oct to Feb" for one run (wrapping or not), "Mar" for one month, a list otherwise. */
export function monthsSummary(months: readonly number[]) {
  if (!months.length) return 'Not set';
  const set = new Set(months);
  if (set.size === 12) return 'All year';
  const starts = [...set].filter(month => !set.has(month === 1 ? 12 : month - 1));
  if (starts.length !== 1)
    return [...set]
      .sort((a, b) => a - b)
      .map(short)
      .join(', ');
  const start = starts[0] as number;
  const end = [...set].find(month => !set.has(month === 12 ? 1 : month + 1)) as number;
  return start === end ? short(start) : short(start) + ' to ' + short(end);
}
