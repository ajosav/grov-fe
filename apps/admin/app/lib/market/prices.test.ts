import {describe, expect, it} from 'vitest';

import {
  accuracyLine,
  formatMonth,
  isWideRange,
  priceUnit,
  rangeLayout,
  seriesDomain,
  titleCase,
} from './prices';

const accuracy = {
  mapeBps: 1200,
  coverageBps: 7800,
  directionHitBps: 6000,
  baseUpBps: 5000,
  n: 24,
  windowFrom: '2024-01-01',
  windowTo: '2025-12-01',
};

describe('forecast display helpers', () => {
  it('names the month from the text, whatever the time zone', () => {
    expect(formatMonth('2027-03-01')).toBe('March 2027');
    expect(formatMonth('2026-12-31')).toBe('December 2026');
    expect(formatMonth(null)).toBe('—');
  });

  it('keeps claims inside the back-test', () => {
    expect(accuracyLine(accuracy)).toBe(
      'Back-tested on 24 months: typical error 12%. 78% of actuals fell inside this range.'
    );
    expect(accuracyLine({...accuracy, mapeBps: 1250, coverageBps: null})).toBe(
      'Back-tested on 24 months: typical error 12.5%.'
    );
    expect(accuracyLine(null)).toBe('No back-test yet');
  });

  it('flags only ranges wider than 40% of the median', () => {
    expect(isWideRange(4000)).toBe(false);
    expect(isWideRange(4001)).toBe(true);
  });

  it('places a range on a scale padded 8% each side', () => {
    const layout = rangeLayout({p10: 100, p50: 150, p90: 200}, [100, 200]);
    expect(layout.middle).toBeCloseTo(50);
    expect(layout.left).toBeCloseTo(6.9, 1);
    expect(layout.left + layout.width).toBeCloseTo(93.1, 1);
  });

  it('keeps horizons on one scale so a longer one spreads wider', () => {
    const horizons = [
      {p10KoboPerKg: 120, p90KoboPerKg: 140},
      {p10KoboPerKg: 100, p90KoboPerKg: 180},
    ];
    const domain = seriesDomain(horizons);
    expect(domain).toEqual([100, 180]);
    const near = rangeLayout({p10: 120, p50: 130, p90: 140}, domain);
    const far = rangeLayout({p10: 100, p50: 140, p90: 180}, domain);
    expect(far.width).toBeGreaterThan(near.width);
  });

  it('survives a flat range', () => {
    const layout = rangeLayout({p10: 100, p50: 100, p90: 100}, [100, 100]);
    expect(layout.left).toBeGreaterThanOrEqual(0);
    expect(layout.width).toBe(0);
  });

  it('prices liquids per litre and everything else per kg', () => {
    expect(priceUnit('litre')).toBe('litre');
    expect(priceUnit('L')).toBe('litre');
    expect(priceUnit('kg')).toBe('kg');
    expect(priceUnit('tuber')).toBe('kg');
  });

  it('turns region and level codes into words', () => {
    expect(titleCase('SW_ZONE')).toBe('Sw Zone');
    expect(titleCase('RETAIL')).toBe('Retail');
  });
});
