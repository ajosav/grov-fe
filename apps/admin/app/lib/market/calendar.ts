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
