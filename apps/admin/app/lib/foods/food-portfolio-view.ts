import {FOOD_PORTFOLIO_SORTS, type FoodPortfolioParams, type FoodPortfolioSort} from '@pikazz/api';
import type {FoodGroup, FoodSeasonStatus, FoodStatus} from '@pikazz/models';

import {periodParams, type PeriodValue, readPeriod, writePeriod} from '../catalogue/insight-format';
import {FOOD_GROUP_LABEL} from './food-labels';

/** Quick views over the portfolio. Each is a preset of the server's filters. */
export const FOOD_LENSES = [
  'all',
  'selling',
  'unlinked',
  'setup',
  'out',
  'low',
  'in_season',
] as const;
export type FoodLens = (typeof FOOD_LENSES)[number];

export const FOOD_LENS_LABEL: Record<FoodLens, string> = {
  all: 'All foods',
  selling: 'With products',
  unlinked: 'No products',
  setup: 'Needs setup',
  out: 'Out of stock',
  low: 'Running low',
  in_season: 'In season',
};

const LENS_FILTERS: Record<FoodLens, Partial<FoodPortfolioParams>> = {
  all: {},
  selling: {products: 'with'},
  unlinked: {products: 'without'},
  setup: {needsSetup: true},
  out: {stock: 'OUT'},
  low: {stock: 'LOW'},
  in_season: {inSeason: true},
};

/** The foods table never shows more than ten rows at once. */
export const PAGE_SIZE = 10;

/** Columns the admin can hide, as in the products list. The food name and actions always show. */
export const FOOD_COLUMNS = [
  {key: 'products', label: 'Products'},
  {key: 'revenue', label: 'Revenue'},
  {key: 'sold', label: 'Sold'},
  {key: 'stock', label: 'Stock'},
  {key: 'cover', label: 'Cover'},
  {key: 'planned', label: 'Planned'},
  {key: 'madeFrom', label: 'Made from'},
  {key: 'season', label: 'Season'},
  {key: 'setup', label: 'Setup'},
] as const;
export type FoodColumnKey = (typeof FOOD_COLUMNS)[number]['key'];
export const DEFAULT_HIDDEN_FOOD_COLUMNS: FoodColumnKey[] = ['sold', 'planned'];

export interface FoodPortfolioState {
  lens: FoodLens;
  q: string;
  foodGroup?: FoodGroup;
  status?: FoodStatus;
  seasonStatus?: FoodSeasonStatus;
  /** Only foods made from another food. */
  derived?: boolean;
  commodity?: FoodPortfolioParams['commodity'];
  storeId?: string;
  period: PeriodValue;
  sort: FoodPortfolioSort;
  dir: 'asc' | 'desc';
  page: number;
  pageSize: number;
}

const one = <T extends string>(value: string | null, options: readonly T[]): T | undefined =>
  options.includes(value as T) ? (value as T) : undefined;

const GROUPS = Object.keys(FOOD_GROUP_LABEL) as FoodGroup[];

/** The whole view lives in the URL, so it can be bookmarked and shared. */
export function readFoodPortfolio(params: URLSearchParams): FoodPortfolioState {
  return {
    lens: one(params.get('view'), FOOD_LENSES) ?? 'all',
    q: params.get('q') ?? '',
    foodGroup: one(params.get('group'), GROUPS),
    status: one(params.get('status'), ['CANDIDATE', 'ACTIVE', 'RETIRED'] as const),
    seasonStatus: one(params.get('season'), [
      'UNSET',
      'ALL_YEAR',
      'TAGGED',
      'FROM_SOURCE',
    ] as const),
    derived: params.get('derived') === '1' ? true : undefined,
    commodity: one(params.get('commodity'), ['none', 'proposed', 'confirmed'] as const),
    storeId: params.get('storeId') ?? undefined,
    period: readPeriod(params),
    sort: one(params.get('sort'), FOOD_PORTFOLIO_SORTS) ?? 'revenue',
    dir: params.get('dir') === 'asc' ? 'asc' : 'desc',
    page: Math.max(1, Number(params.get('page')) || 1),
    pageSize: PAGE_SIZE,
  };
}

const KEY: Partial<Record<keyof FoodPortfolioState, string>> = {
  lens: 'view',
  foodGroup: 'group',
  seasonStatus: 'season',
};
const DEFAULT: Partial<Record<keyof FoodPortfolioState, string | number>> = {
  lens: 'all',
  sort: 'revenue',
  dir: 'desc',
  page: 1,
  pageSize: PAGE_SIZE,
};

export function writeFoodPortfolio(
  previous: URLSearchParams,
  patch: Partial<FoodPortfolioState>
): URLSearchParams {
  const next = new URLSearchParams(previous);
  for (const [key, value] of Object.entries(patch) as [keyof FoodPortfolioState, unknown][]) {
    if (key === 'period') {
      writePeriod(next, value as PeriodValue);
      continue;
    }
    const name = KEY[key] ?? key;
    if (value === undefined || value === '' || value === false || value === DEFAULT[key])
      next.delete(name);
    else next.set(name, value === true ? '1' : String(value));
  }
  // Any change other than paging starts again at page 1.
  if (!('page' in patch)) next.delete('page');
  return next;
}

export function foodPortfolioParams(state: FoodPortfolioState): FoodPortfolioParams {
  return {
    q: state.q.trim() || undefined,
    foodGroup: state.foodGroup,
    status: state.status,
    seasonStatus: state.seasonStatus,
    derived: state.derived,
    commodity: state.commodity,
    ...LENS_FILTERS[state.lens],
    storeId: state.storeId,
    ...periodParams(state.period),
    sort: state.sort,
    dir: state.dir,
    page: state.page,
    pageSize: state.pageSize,
  };
}

/** Filters beyond the lens, for the "Filters" badge and the empty state. */
export function activeFilterCount(state: FoodPortfolioState): number {
  return [state.foodGroup, state.status, state.seasonStatus, state.derived, state.commodity].filter(
    Boolean
  ).length;
}
