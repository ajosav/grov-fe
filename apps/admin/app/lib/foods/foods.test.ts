import {describe, expect, it} from 'vitest';

import {coverText, coverTone, seasonText} from './food-labels';
import {foodPortfolioParams, readFoodPortfolio, writeFoodPortfolio} from './food-portfolio-view';
import {foodSetupGaps, setupProgress} from './food-setup';

describe('seasonText', () => {
  it('names the unset and all-year cases', () => {
    expect(seasonText('UNSET', null)).toBe('Not set');
    expect(seasonText('ALL_YEAR', null)).toBe('All year');
    expect(seasonText('TAGGED', [])).toBe('Not set');
  });

  it('groups months into runs', () => {
    expect(seasonText('TAGGED', [3, 4, 5, 9])).toBe('Mar–May, Sep');
    expect(seasonText('TAGGED', [7])).toBe('Jul');
  });

  it('joins a run across the new year', () => {
    expect(seasonText('TAGGED', [1, 2, 6, 11, 12])).toBe('Nov–Feb, Jun');
  });
});

describe('cover', () => {
  it('reads days in words', () => {
    expect(coverText(null)).toBe('—');
    expect(coverText(0)).toBe('None left');
    expect(coverText(0.4)).toBe('Under a day');
    expect(coverText(1)).toBe('1 day');
    expect(coverText(12.6)).toBe('13 days');
  });

  it('flags short cover', () => {
    expect(coverTone(3)).toBe('flame');
    expect(coverTone(10)).toBe('palm');
    expect(coverTone(30)).toBeUndefined();
    expect(coverTone(null)).toBeUndefined();
  });
});

describe('food portfolio view', () => {
  it('reads defaults from an empty URL', () => {
    const state = readFoodPortfolio(new URLSearchParams());
    expect(state).toMatchObject({lens: 'all', sort: 'revenue', dir: 'desc', page: 1});
  });

  it('turns a lens into server filters', () => {
    const state = readFoodPortfolio(new URLSearchParams('view=unlinked&group=GRAIN&q= rice '));
    expect(foodPortfolioParams(state)).toMatchObject({
      products: 'without',
      foodGroup: 'GRAIN',
      q: 'rice',
    });
  });

  it('drops defaults from the URL and resets the page on a filter change', () => {
    const next = writeFoodPortfolio(new URLSearchParams('page=3&view=out'), {
      lens: 'all',
      foodGroup: 'FRUIT',
    });
    expect(next.toString()).toBe('group=FRUIT');
  });

  it('ignores values it does not know', () => {
    const state = readFoodPortfolio(new URLSearchParams('view=nope&sort=bad&size=7'));
    expect(state).toMatchObject({lens: 'all', sort: 'revenue', pageSize: 10});
  });
});

describe('food setup', () => {
  const ready = {
    status: 'ACTIVE' as const,
    productCount: 1,
    seasonStatus: 'ALL_YEAR' as const,
    allergensChecked: true,
    commodityStatus: 'CONFIRMED' as const,
  };

  it('finds nothing missing on a ready food', () => {
    expect(foodSetupGaps(ready)).toEqual([]);
    expect(setupProgress([])).toEqual({done: 4, total: 4});
  });

  it('lists gaps and counts a pending profile as not done', () => {
    const gaps = foodSetupGaps({...ready, productCount: 0, commodityStatus: 'PROPOSED'});
    expect(gaps).toEqual(['NO_PRODUCTS', 'COMMODITY_PENDING']);
    expect(setupProgress(gaps)).toEqual({done: 2, total: 4});
  });

  it('asks nothing of a retired food', () => {
    expect(foodSetupGaps({...ready, status: 'RETIRED', productCount: 0})).toEqual([]);
  });
});
