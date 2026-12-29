import {describe, expect, it} from 'vitest';

import {
  calendarBar,
  calendarCells,
  calendarFieldErrors,
  monthRange,
  monthsSummary,
} from './calendar';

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

  it('leads each month with its strongest phase and marks where runs start and end', () => {
    const bar = calendarBar({
      ...empty,
      plantingMonths: [4, 5],
      harvestMonths: [9, 10, 11],
      peakHarvestMonths: [10],
    });
    expect(bar.map(({lead}) => lead)).toEqual([
      null,
      null,
      null,
      'plantingMonths',
      'plantingMonths',
      null,
      null,
      null,
      'harvestMonths',
      'peakHarvestMonths',
      'harvestMonths',
      null,
    ]);
    expect(bar[3]).toMatchObject({first: true, last: false});
    expect(bar[4]).toMatchObject({first: false, last: true});
    expect(bar[9]).toMatchObject({first: true, last: true});
  });

  it('runs forward from the first month and wraps past December', () => {
    expect(monthRange(1, 5)).toEqual([1, 2, 3, 4, 5]);
    expect(monthRange(11, 2)).toEqual([1, 2, 11, 12]);
    expect(monthRange(6, 6)).toEqual([6]);
    expect(monthRange(3, 2)).toHaveLength(12);
  });

  it('says a run in words', () => {
    expect(monthsSummary([])).toBe('Not set');
    expect(monthsSummary([3])).toBe('Mar');
    expect(monthsSummary([1, 2, 3, 4, 5])).toBe('Jan to May');
    expect(monthsSummary([11, 12, 1, 2])).toBe('Nov to Feb');
    expect(monthsSummary([2, 3, 7])).toBe('Feb, Mar, Jul');
    expect(monthsSummary(monthRange(3, 2))).toBe('All year');
  });
});
