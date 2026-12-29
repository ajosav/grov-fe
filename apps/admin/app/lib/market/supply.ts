const classes = {
  LOW_RISK: {label: 'Lower scarcity risk', tone: 'leaf'},
  NORMAL: {label: 'Normal supply risk', tone: 'sky'},
  HIGH_RISK: {label: 'Higher scarcity risk', tone: 'flame'},
  INSUFFICIENT_EVIDENCE: {label: 'Not enough evidence yet', tone: 'neutral'},
} as const;

export function supplyChip(supplyClass: keyof typeof classes, live?: boolean) {
  return classes[live === true ? supplyClass : 'INSUFFICIENT_EVIDENCE'];
}

function deviation(fraction: number, baseline: string) {
  const percent = Math.round(Math.abs(fraction) * 100);
  if (!percent) return 'About the same as ' + baseline;
  return percent + '% ' + (fraction < 0 ? 'below ' : 'above ') + baseline;
}

const signed = (fraction: number) => {
  const percent = Math.round(fraction * 100);
  return (percent > 0 ? '+' : '') + percent + '%';
};

export function supplyFactorDisplay(
  name: string,
  value: number,
  unit: string,
  note?: string | null
) {
  switch (name) {
    case 'season_phase':
      return {label: 'Crop phase now', text: note || 'Unavailable'};
    case 'recent_rain_anomaly':
      return {
        label: 'Rain, last 3 months',
        text: deviation(value, 'normal') + (note ? ' (' + note + ')' : ''),
      };
    case 'current_dry_run_days':
      return {
        label: 'Current dry run',
        text: value + (value === 1 ? ' day' : ' days') + (note ? ' (' + note + ')' : ''),
      };
    case 'price_change_3m':
      return {label: 'Price, 3 months', text: signed(value)};
    case 'price_change_12m':
      return {label: 'Price, 12 months', text: signed(value)};
    case 'season_watch':
      return {label: 'Season watch', text: note || (value ? 'Watch' : 'No trigger')};
    case 'season_rain_anomaly':
      return {label: 'Seasonal rainfall', text: deviation(value, 'normal')};
    case 'expected_harvest_price_deviation':
      return {
        label: 'Expected harvest price',
        text: deviation(Math.expm1(value), 'the recent average'),
      };
    case 'longest_dry_spell_days':
      return {label: 'Longest dry spell', text: value + (value === 1 ? ' day' : ' days')};
    default:
      return {label: name, text: [value, unit].join(' ').trim()};
  }
}

/** What the season watch says for one assessment: null when the model has not produced one. */
export function seasonWatch(
  factors: readonly {name: string; value: number; note: string | null; states: string[]}[]
) {
  const flag = factors.find(f => f.name === 'season_watch');
  if (!flag) return null;
  const phase = factors.find(f => f.name === 'season_phase');
  return {
    watching: flag.value > 0,
    states: flag.states,
    note: flag.note ?? '',
    phase: phase?.note ?? '',
  };
}
