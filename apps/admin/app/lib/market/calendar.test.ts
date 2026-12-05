import {describe, expect, it} from 'vitest';

import {calendarCells, calendarFieldErrors} from './calendar';

const empty = {plantingMonths: [], harvestMonths: [], peakHarvestMonths: [], leanMonths: []};

describe('crop calendar', () => {
  it('allows an empty proposal and leaves all twelve cells unmarked', () => {
    const cells = calendarCells(empty);
    expect(cells).toHaveLength(12);
    expect(cells.every(({active}) => !active.length)).toBe(true);
    expect(calendarFieldErrors(empty)).toEqual({});
  });

  it('preserves peak and harvest marks across December and January', () => {
    const months = {...empty, harvestMonths: [11, 12, 1], peakHarvestMonths: [1]};
    expect(calendarFieldErrors(months)).toEqual({});
    expect(calendarCells(months)[0]?.active.map(({label}) => label)).toEqual([
      'Harvest',
      'Peak harvest',
    ]);
    expect(calendarCells(months)[11]?.active.map(({label}) => label)).toEqual(['Harvest']);
  });

  it('rejects split periods, planting during harvest and peaks outside harvest', () => {
    expect(
      calendarFieldErrors({
        ...empty,
        plantingMonths: [2, 9],
        harvestMonths: [3, 7],
        peakHarvestMonths: [8],
      })
    ).toMatchObject({
      plantingMonths: expect.any(String),
      harvestMonths: expect.any(String),
      peakHarvestMonths: expect.any(String),
    });
    expect(calendarFieldErrors({...empty, plantingMonths: [1], harvestMonths: [1]})).toHaveProperty(
      'plantingMonths'
    );
  });
});
