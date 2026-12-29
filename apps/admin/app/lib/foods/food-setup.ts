import type {FoodSeasonStatus, FoodSetupGap, FoodStatus} from '@pikazz/models';

export interface FoodSetupFacts {
  status: FoodStatus;
  productCount: number;
  seasonStatus: FoodSeasonStatus;
  allergensChecked: boolean;
  commodityStatus: 'PROPOSED' | 'CONFIRMED' | null;
}

/**
 * The same checks the server makes for the portfolio (`setupGaps` in grov-be), for the one food
 * open in its workspace. Retired foods need nothing.
 */
export function foodSetupGaps(food: FoodSetupFacts): FoodSetupGap[] {
  if (food.status === 'RETIRED') return [];
  const gaps: FoodSetupGap[] = [];
  if (food.productCount === 0) gaps.push('NO_PRODUCTS');
  if (food.seasonStatus === 'UNSET') gaps.push('SEASON_UNSET');
  if (!food.allergensChecked) gaps.push('ALLERGENS_UNCHECKED');
  if (food.commodityStatus === null) gaps.push('NO_COMMODITY');
  else if (food.commodityStatus === 'PROPOSED') gaps.push('COMMODITY_PENDING');
  return gaps;
}

/** The checklist steps, done or not, in the order ops work through them. */
export const SETUP_STEPS = [
  'NO_PRODUCTS',
  'SEASON_UNSET',
  'ALLERGENS_UNCHECKED',
  'NO_COMMODITY',
] as const satisfies readonly FoodSetupGap[];

/** How many of the four steps are done. A pending market profile is not done yet. */
export function setupProgress(gaps: readonly FoodSetupGap[]): {done: number; total: number} {
  const open = new Set(gaps.map(gap => (gap === 'COMMODITY_PENDING' ? 'NO_COMMODITY' : gap)));
  return {done: SETUP_STEPS.filter(step => !open.has(step)).length, total: SETUP_STEPS.length};
}
