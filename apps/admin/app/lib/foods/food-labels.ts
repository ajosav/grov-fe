import type {FoodGroup, FoodSeasonStatus, FoodSetupGap, FoodStatus} from '@pikazz/models';

/** Plain words for the food groups, as ops say them. */
export const FOOD_GROUP_LABEL: Record<FoodGroup, string> = {
  GRAIN: 'Grains',
  TUBER_ROOT: 'Tubers and roots',
  LEGUME: 'Beans and legumes',
  VEGETABLE: 'Vegetables',
  LEAFY_GREEN: 'Leafy greens',
  FRUIT: 'Fruit',
  MEAT: 'Meat',
  FISH_SEAFOOD: 'Fish and seafood',
  EGG: 'Eggs',
  DAIRY: 'Dairy',
  OIL_FAT: 'Oils and fats',
  SEED_NUT: 'Seeds and nuts',
  SPICE_SEASONING: 'Spices and seasoning',
  SUGAR_SWEET: 'Sugar and sweeteners',
  BEVERAGE: 'Drinks',
  OTHER: 'Other',
};

export const FOOD_STATUS: Record<
  FoodStatus,
  {label: string; tone: 'leaf' | 'neutral' | 'palm'; hint: string}
> = {
  ACTIVE: {label: 'Active', tone: 'leaf', hint: 'Used in plans and sold through its products.'},
  CANDIDATE: {
    label: 'Candidate',
    tone: 'palm',
    hint: 'Being set up. Plans don’t use it until it is active.',
  },
  RETIRED: {
    label: 'Retired',
    tone: 'neutral',
    hint: 'No longer planned or sold. Kept for history.',
  },
};

export const MONTH_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

/** "All year", "Not set", or the months grouped into runs: "Nov–Feb, Jun". */
export function seasonText(
  status: FoodSeasonStatus,
  months: readonly number[] | null | undefined
): string {
  if (status === 'ALL_YEAR') return 'All year';
  if (status === 'UNSET' || !months?.length) return 'Not set';
  const sorted = [...new Set(months)].filter(m => m >= 1 && m <= 12).sort((a, b) => a - b);
  if (sorted.length === 12) return 'All year';
  // Runs, joined across December → January so a dry season reads as one range.
  const runs: number[][] = [];
  for (const month of sorted) {
    const last = runs.at(-1);
    if (last && last.at(-1) === month - 1) last.push(month);
    else runs.push([month]);
  }
  const first = runs[0];
  const final = runs.at(-1);
  if (runs.length > 1 && first?.[0] === 1 && final?.at(-1) === 12) {
    runs[0] = [...final, ...first];
    runs.pop();
  }
  return runs
    .map(run => {
      const start = MONTH_SHORT[(run[0] ?? 1) - 1];
      const end = MONTH_SHORT[(run.at(-1) ?? 1) - 1];
      return run.length === 1 ? start : `${start}–${end}`;
    })
    .join(', ');
}

/** Where each setup gap is fixed: the food workspace tab and, for Details, its section. */
export const SETUP_GAP: Record<
  FoodSetupGap,
  {label: string; short: string; why: string; tab: string; section?: string}
> = {
  NO_PRODUCTS: {
    label: 'No products linked',
    short: 'Products',
    why: 'Nothing on the shelf supplies it, so it can’t be sold, stocked or planned into baskets.',
    tab: 'products',
  },
  SEASON_UNSET: {
    label: 'Season not set',
    short: 'Season',
    why: 'Plans and price forecasts need to know when it is in season.',
    tab: 'details',
    section: 'season',
  },
  ALLERGENS_UNCHECKED: {
    label: 'Allergens not confirmed',
    short: 'Allergens',
    why: 'Households with exclusions can’t safely get it until someone confirms its allergens.',
    tab: 'details',
    section: 'allergens',
  },
  NO_COMMODITY: {
    label: 'No market profile',
    short: 'Market profile',
    why: 'Without a price unit and grades it can’t be priced against the market or forecast.',
    tab: 'forecasting',
  },
  COMMODITY_PENDING: {
    label: 'Market profile awaiting approval',
    short: 'Approval',
    why: 'A second admin must approve the proposal before forecasts use it.',
    tab: 'forecasting',
  },
};

export const SETUP_GAPS = Object.keys(SETUP_GAP) as FoodSetupGap[];

/** Days of stock left at the period's sales rate, in words. */
export function coverText(days: number | null | undefined): string {
  if (days === null || days === undefined) return '—';
  if (days <= 0) return 'None left';
  if (days < 1) return 'Under a day';
  const rounded = Math.round(days);
  return `${rounded.toLocaleString('en-NG')} day${rounded === 1 ? '' : 's'}`;
}

/** Cover under a week reads as urgent, under two weeks as a watch. */
export function coverTone(days: number | null | undefined): 'flame' | 'palm' | undefined {
  if (days === null || days === undefined) return undefined;
  if (days < 7) return 'flame';
  if (days < 14) return 'palm';
  return undefined;
}
