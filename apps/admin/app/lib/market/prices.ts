import type {MarketForecastSeries} from '@grov/models';

import {MONTH_NAMES} from '../dashboard/season';

export const WIDE_RANGE_BPS = 4000;

/** "2027-03-01" to "March 2027", read from the text so no time zone can move the month. */
export function formatMonth(date: string | null) {
  if (!date) return '—';
  const [year, month] = date.split('-');
  const name = MONTH_NAMES[Number(month) - 1];
  return name ? name + ' ' + year : '—';
}

export function formatDay(instant: string | null) {
  if (!instant) return 'Never';
  const date = new Date(instant);
  return Number.isNaN(date.getTime())
    ? 'Never'
    : date.toLocaleDateString('en-GB', {day: 'numeric', month: 'short', year: 'numeric'});
}

/** Prices are per kg, or per litre for liquids. */
export function priceUnit(displayUnit: string) {
  return /^(l|litres?|liters?)$/i.test(displayUnit.trim()) ? 'litre' : 'kg';
}

export function titleCase(code: string) {
  return code
    .toLowerCase()
    .split('_')
    .map(part => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

export function isWideRange(rangeWidthBps: number) {
  return rangeWidthBps > WIDE_RANGE_BPS;
}

/**
 * Where a range sits on a scale shared by every horizon of a series, as percentages of the bar.
 * The scale gets 8% padding each side so a bar never runs edge to edge, and a longer horizon
 * visibly spreads wider than a shorter one. Never a direction: it only places three numbers.
 */
export function rangeLayout(
  range: {p10: number; p50: number; p90: number},
  domain: readonly [number, number]
) {
  const span = Math.max(domain[1] - domain[0], 1);
  const low = domain[0] - span * 0.08;
  const scale = span * 1.16;
  const at = (value: number) => Math.min(100, Math.max(0, ((value - low) / scale) * 100));
  return {left: at(range.p10), width: at(range.p90) - at(range.p10), middle: at(range.p50)};
}

/** The widest p10 to p90 stretch across a series' horizons. */
export function seriesDomain(horizons: readonly {p10KoboPerKg: number; p90KoboPerKg: number}[]) {
  return [
    Math.min(...horizons.map(h => h.p10KoboPerKg)),
    Math.max(...horizons.map(h => h.p90KoboPerKg)),
  ] as const;
}

type Accuracy = NonNullable<MarketForecastSeries['horizons'][number]['accuracy']>;

const percent = (bps: number) => {
  const value = bps / 100;
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
};

/** Claims stay inside the back-test: what was measured, over how many months. */
export function accuracyLine(accuracy: Accuracy | null) {
  if (!accuracy) return 'No back-test yet';
  const base = `Back-tested on ${accuracy.n} months: typical error ${percent(accuracy.mapeBps)}%.`;
  return accuracy.coverageBps === null
    ? base
    : `${base} ${percent(accuracy.coverageBps)}% of actuals fell inside this range.`;
}
