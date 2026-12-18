import {describe, expect, it} from 'vitest';

import {isValidKgPerUnit, sourceLabel, trimKg} from './mappings';

describe('mapping unit size', () => {
  it.each(['50', '2.6', '0.5', '3.300', '123.456', '123456'])('accepts %s', value => {
    expect(isValidKgPerUnit(value)).toBe(true);
  });

  it.each(['', '.', '0', '0.000', '-1', '2.6789', '1234567', '1234.567', '1,5', 'abc', '2.'])(
    'rejects "%s"',
    value => {
      expect(isValidKgPerUnit(value)).toBe(false);
    }
  );

  it('reads the API decimal string without trailing zeros', () => {
    expect(trimKg('2.600')).toBe('2.6');
    expect(trimKg('50.000')).toBe('50');
    expect(trimKg('50')).toBe('50');
  });

  it('names the three sources and falls back to the code', () => {
    expect(sourceLabel('LASG_TRACKER')).toBe('Lagos tracker');
    expect(sourceLabel('NEW_SOURCE')).toBe('NEW_SOURCE');
  });
});
