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

export function supplyFactorDisplay(name: string, value: number, unit: string) {
  switch (name) {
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
