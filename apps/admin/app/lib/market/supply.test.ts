import {expect, it} from 'vitest';

import {supplyChip, supplyFactorDisplay} from './supply';

it('requires a live gate for every directional class', () => {
  for (const value of ['LOW_RISK', 'NORMAL', 'HIGH_RISK'] as const) {
    expect(supplyChip(value)).toEqual({label: 'Not enough evidence yet', tone: 'neutral'});
    expect(supplyChip(value, false)).toEqual(supplyChip(value));
  }
  expect(supplyChip('HIGH_RISK', true).tone).toBe('flame');
  expect(supplyChip('LOW_RISK', true).tone).toBe('leaf');
  expect(supplyChip('NORMAL', true).tone).toBe('sky');
  expect(supplyChip('INSUFFICIENT_EVIDENCE', true).tone).toBe('neutral');
});

it('displays rainfall fractions, log price deviations, dry days and unknown factors', () => {
  expect(supplyFactorDisplay('season_rain_anomaly', -0.6, '').text).toBe('60% below normal');
  expect(supplyFactorDisplay('expected_harvest_price_deviation', 0.31, '').text).toBe(
    '36% above the recent average'
  );
  expect(supplyFactorDisplay('longest_dry_spell_days', 1, '').text).toBe('1 day');
  expect(supplyFactorDisplay('soil', 2, 'units')).toEqual({label: 'soil', text: '2 units'});
});
