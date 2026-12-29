import type {
  CheckFoodAllergensBody,
  CommodityResponse,
  CreateFoodBody,
  FoodAvailability,
  FoodCatalogueItem,
  FoodDetail,
  FoodGroup,
  FoodPerformance,
  FoodPortfolioPage,
  FoodPortfolioSummary,
  FoodProduct,
  FoodReadiness,
  FoodSeasonStatus,
  FoodSeasonSummary,
  FoodSetupGap,
  FoodStatus,
  ProductWithoutFood,
  ProposeCommodityBody,
  ReplaceFoodSubstitutesBody,
  ReplaceFoodUnitsBody,
  SetFoodAvailabilityBody,
  StockState,
  Unit,
  UpdateFoodBody,
} from '@pikazz/models';

import type {ApiClient} from '../client';
import type {AnalyticsPeriodParams} from './admin-product-analytics';

export interface FoodListParams {
  q?: string;
  status?: FoodStatus;
  foodGroup?: FoodGroup;
  seasonStatus?: FoodSeasonStatus;
  forecastEligible?: boolean;
  mapped?: boolean;
  cursor?: string;
  limit?: number;
}

/** A report period in Lagos days (YYYY-MM-DD) and, optionally, one store. */
export type FoodPeriodParams = AnalyticsPeriodParams;

export const FOOD_PORTFOLIO_SORTS = [
  'name',
  'revenue',
  'change',
  'sold',
  'orders',
  'stock',
  'cover',
  'products',
  'demand',
  'margin',
] as const;
export type FoodPortfolioSort = (typeof FOOD_PORTFOLIO_SORTS)[number];

/** Filters, sort and page for `/v1/admin/product-analytics/foods`. The server caps a page at 10 rows. */
export interface FoodPortfolioParams extends FoodPeriodParams {
  q?: string;
  foodGroup?: FoodGroup;
  status?: FoodStatus;
  products?: 'with' | 'without';
  stock?: StockState;
  seasonStatus?: FoodSeasonStatus;
  /** Only foods made from another food. */
  derived?: boolean;
  inSeason?: boolean;
  commodity?: 'none' | 'proposed' | 'confirmed';
  forecastEligible?: boolean;
  needsSetup?: boolean;
  gap?: FoodSetupGap;
  sort?: FoodPortfolioSort;
  dir?: 'asc' | 'desc';
  page?: number;
  pageSize?: number;
}

export function adminFoodsApi(client: ApiClient) {
  const url = (foodId: string) => `/v1/admin/foods/${encodeURIComponent(foodId)}`;
  return {
    list: (params: FoodListParams = {}) =>
      client.requestEnvelope<FoodCatalogueItem[]>({method: 'get', url: '/v1/admin/foods', params}),
    get: (foodId: string) => client.request<FoodDetail>({method: 'get', url: url(foodId)}),
    create: (data: CreateFoodBody, idempotencyKey: string) =>
      client.request<FoodDetail>({
        method: 'post',
        url: '/v1/admin/foods',
        data,
        headers: {'Idempotency-Key': idempotencyKey},
      }),
    update: (foodId: string, data: UpdateFoodBody) =>
      client.request<FoodDetail>({method: 'patch', url: url(foodId), data}),
    checkAllergens: (foodId: string, data: CheckFoodAllergensBody) =>
      client.request<FoodDetail>({method: 'put', url: `${url(foodId)}/allergens`, data}),
    replaceUnits: (foodId: string, data: ReplaceFoodUnitsBody) =>
      client.request<FoodDetail>({method: 'put', url: `${url(foodId)}/units`, data}),
    units: () => client.request<Unit[]>({method: 'get', url: '/v1/admin/units'}),
    replaceSubstitutes: (foodId: string, data: ReplaceFoodSubstitutesBody) =>
      client.request<FoodDetail>({method: 'put', url: `${url(foodId)}/substitutes`, data}),
    availability: (foodId: string) =>
      client.request<FoodAvailability[]>({method: 'get', url: `${url(foodId)}/availability`}),
    setAvailability: (foodId: string, data: SetFoodAvailabilityBody) =>
      client.request<FoodAvailability[]>({method: 'put', url: `${url(foodId)}/availability`, data}),
    seasonSummary: () =>
      client.request<FoodSeasonSummary>({method: 'get', url: '/v1/admin/foods/season-summary'}),
    products: (foodId: string) =>
      client.request<FoodProduct[]>({method: 'get', url: `${url(foodId)}/products`}),
    setProducts: (foodId: string, productIds: string[], expectedProductIds?: string[]) =>
      client.request<FoodProduct[]>({
        method: 'put',
        url: `${url(foodId)}/products`,
        data: {productIds, expectedProductIds},
      }),
    commodity: (foodId: string) =>
      client.request<CommodityResponse>({method: 'get', url: `${url(foodId)}/commodity`}),
    proposeCommodity: (foodId: string, data: ProposeCommodityBody) =>
      client.request<CommodityResponse>({method: 'put', url: `${url(foodId)}/commodity`, data}),
    confirmCommodity: (foodId: string, proposedAt: string) =>
      client.request<CommodityResponse>({
        method: 'post',
        url: `${url(foodId)}/commodity/confirm`,
        params: {proposedAt},
      }),
    readiness: () =>
      client.request<FoodReadiness>({method: 'get', url: '/v1/admin/foods/readiness'}),
    /** `/v1/admin/product-analytics/foods`: the food portfolio with sales, stock and demand. */
    portfolio: (params: FoodPortfolioParams = {}) =>
      client.request<FoodPortfolioPage>({
        method: 'get',
        url: '/v1/admin/product-analytics/foods',
        params,
      }),
    portfolioSummary: (params: FoodPeriodParams = {}) =>
      client.request<FoodPortfolioSummary>({
        method: 'get',
        url: '/v1/admin/product-analytics/foods/summary',
        params,
      }),
    performance: (foodId: string, params: FoodPeriodParams = {}) =>
      client.request<FoodPerformance>({
        method: 'get',
        url: `/v1/admin/product-analytics/foods/${encodeURIComponent(foodId)}`,
        params,
      }),
    productsWithoutFood: (cursor?: string) =>
      client.requestEnvelope<ProductWithoutFood[]>({
        method: 'get',
        url: '/v1/admin/products/without-food',
        params: {cursor},
      }),
  };
}
export type AdminFoodsApi = ReturnType<typeof adminFoodsApi>;
