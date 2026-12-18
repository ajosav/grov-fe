import {expect, it} from 'vitest';

import {seasonWatch, supplyChip, supplyFactorDisplay} from './supply';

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

it('displays the season-watch factors in plain words', () => {
  expect(supplyFactorDisplay('season_phase', 1, '', 'Bauchi: harvest; Kano: growing').text).toBe(
    'Bauchi: harvest; Kano: growing'
  );
  expect(supplyFactorDisplay('recent_rain_anomaly', -0.3, '', 'Kano: -30%').text).toBe(
    '30% below normal (Kano: -30%)'
  );
  expect(supplyFactorDisplay('current_dry_run_days', 12, '', 'Kano: 12 d to 2026-06-30').text).toBe(
    '12 days (Kano: 12 d to 2026-06-30)'
  );
  expect(supplyFactorDisplay('price_change_3m', 0.254, '').text).toBe('+25%');
  expect(supplyFactorDisplay('price_change_12m', -0.1, '').text).toBe('-10%');
  expect(supplyFactorDisplay('season_watch', 0, '', null).text).toBe('No trigger');
});

it('reads the season watch from an assessment, and is null when there is none', () => {
  const factor = (name: string, value: number, note: string | null, states: string[] = []) => ({
    name,
    value,
    note,
    states,
  });
  expect(seasonWatch([factor('season_rain_anomaly', -0.1, null)])).toBeNull();
  expect(
    seasonWatch([
      factor('season_phase', 0, 'Kano: growing', ['Kano']),
      factor('season_watch', 1, 'Kano rain -30% vs norm while growing.', ['Kano']),
    ])
  ).toEqual({
    watching: true,
    states: ['Kano'],
    note: 'Kano rain -30% vs norm while growing.',
    phase: 'Kano: growing',
  });
});
