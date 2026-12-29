import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';

import {
  type AdminFoodsApi,
  type FoodListParams,
  type FoodPeriodParams,
  type FoodPortfolioParams,
  queryKeys,
  useApi,
} from '@pikazz/api';
import type {
  CheckFoodAllergensBody,
  CreateFoodBody,
  ProposeCommodityBody,
  ReplaceFoodSubstitutesBody,
  ReplaceFoodUnitsBody,
  SetFoodAvailabilityBody,
  UpdateFoodBody,
} from '@pikazz/models';

/** Foods, newest first, searchable in any language (cursor-paginated). Retired foods are left to the caller. */
export function useFoods(filters: FoodListParams = {}, options: {enabled?: boolean} = {}) {
  const api = useApi();
  return useInfiniteQuery({
    queryKey: queryKeys.adminFoods.list(filters),
    queryFn: ({pageParam}) => api.adminFoods.list({...filters, cursor: pageParam}),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: page => page.meta?.nextCursor ?? undefined,
    enabled: options.enabled ?? true,
  });
}

/** Foods with sales, stock cover, margin and plan demand: numbered pages, sorted by the server. */
export function useFoodPortfolio(params: FoodPortfolioParams) {
  const api = useApi();
  return useQuery({
    queryKey: queryKeys.adminFoods.portfolio(params),
    queryFn: () => api.adminFoods.portfolio(params),
    placeholderData: keepPreviousData,
  });
}

/** Every food for the current filters (pages are capped at 10 rows, so this reads them in turn). */
export function useExportFoodPortfolio() {
  const api = useApi();
  return useMutation({
    mutationFn: async (params: FoodPortfolioParams) => {
      const first = await api.adminFoods.portfolio({...params, page: 1, pageSize: 10});
      const pages = Math.min(50, Math.ceil(first.total / 10));
      const rest = await Promise.all(
        Array.from({length: Math.max(0, pages - 1)}, (_, i) =>
          api.adminFoods.portfolio({...params, page: i + 2, pageSize: 10})
        )
      );
      return [first, ...rest].flatMap(page => page.items);
    },
  });
}

/** Portfolio headline: counts, food-linked revenue, stock, season, demand and setup gaps. */
export function useFoodPortfolioSummary(params: FoodPeriodParams = {}) {
  const api = useApi();
  return useQuery({
    queryKey: queryKeys.adminFoods.portfolioSummary(params),
    queryFn: () => api.adminFoods.portfolioSummary(params),
    placeholderData: keepPreviousData,
  });
}

/** One food's sales, stock cover and plan demand, by product and by store. */
export function useFoodPerformance(foodId: string, params: FoodPeriodParams = {}) {
  const api = useApi();
  return useQuery({
    queryKey: queryKeys.adminFoods.performance(foodId, params),
    queryFn: () => api.adminFoods.performance(foodId, params),
    placeholderData: keepPreviousData,
  });
}

/** Active foods with their season months, in one read for the dashboard. */
export function useFoodSeasonSummary(options: {enabled?: boolean} = {}) {
  const api = useApi();
  return useQuery({
    queryKey: queryKeys.adminFoods.seasonSummary,
    queryFn: () => api.adminFoods.seasonSummary(),
    enabled: options.enabled ?? true,
  });
}

/** One food, to start a product from it. Pass no id to stay idle. */
export function useFood(foodId: string | null | undefined) {
  const api = useApi();
  return useQuery({
    queryKey: queryKeys.adminFoods.detail(foodId ?? ''),
    queryFn: () => api.adminFoods.get(foodId as string),
    enabled: Boolean(foodId),
  });
}

/**
 * Link a product to a food as the last brand. The endpoint replaces the whole list, so this
 * reads the current one first and appends. A product that already supplies another food is a 409.
 */
export function useLinkProductToFood() {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({foodId, productId}: {foodId: string; productId: string}) => {
      const current = await api.adminFoods.products(foodId);
      const ids = current.map(link => link.productId);
      if (ids.includes(productId)) return current;
      return api.adminFoods.setProducts(foodId, [...ids, productId], ids);
    },
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({queryKey: queryKeys.adminFoods.all}),
        queryClient.invalidateQueries({queryKey: queryKeys.adminProducts.withoutFood}),
        queryClient.invalidateQueries({queryKey: queryKeys.adminProducts.lists}),
      ]),
  });
}

export function useFoodUnits() {
  const api = useApi();
  return useQuery({queryKey: queryKeys.foodUnits, queryFn: api.adminFoods.units});
}

export function useFoodProducts(foodId: string) {
  const api = useApi();
  return useQuery({
    queryKey: queryKeys.adminFoods.products(foodId),
    queryFn: () => api.adminFoods.products(foodId),
  });
}

export function useFoodCommodity(foodId: string) {
  const api = useApi();
  return useQuery({
    queryKey: queryKeys.adminFoods.commodity(foodId),
    queryFn: () => api.adminFoods.commodity(foodId),
  });
}

export function useFoodAvailability(foodId: string) {
  const api = useApi();
  return useQuery({
    queryKey: queryKeys.adminFoods.availability(foodId),
    queryFn: () => api.adminFoods.availability(foodId),
  });
}

export function useFoodReadiness() {
  const api = useApi();
  return useQuery({queryKey: queryKeys.adminFoods.readiness, queryFn: api.adminFoods.readiness});
}

export function useProductsWithoutFood() {
  const api = useApi();
  return useInfiniteQuery({
    queryKey: queryKeys.adminProducts.withoutFood,
    queryFn: ({pageParam}) => api.adminFoods.productsWithoutFood(pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: page => page.meta?.nextCursor ?? undefined,
  });
}

function useFoodWrite<TInput, TResult>(
  write: (api: AdminFoodsApi, input: TInput) => Promise<TResult>
) {
  const {adminFoods} = useApi();
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: TInput) => write(adminFoods, input),
    onSuccess: () => client.invalidateQueries({queryKey: queryKeys.adminFoods.all}),
  });
}

/**
 * Finishes a food made in the guided flow: confirms its allergen set and links its products, in
 * that order. Each step is its own request, so a failure leaves the food and whatever succeeded.
 */
export function useFinishNewFood() {
  const api = useApi();
  const client = useQueryClient();
  return useMutation({
    mutationFn: async ({
      foodId,
      allergenIds,
      productIds,
    }: {
      foodId: string;
      /** Confirm this as the complete set (an empty list confirms "none"). Leave out to skip. */
      allergenIds?: string[];
      productIds: string[];
    }) => {
      if (allergenIds) await api.adminFoods.checkAllergens(foodId, {allergenIds});
      if (productIds.length) await api.adminFoods.setProducts(foodId, productIds, []);
    },
    onSettled: () =>
      Promise.all([
        client.invalidateQueries({queryKey: queryKeys.adminFoods.all}),
        client.invalidateQueries({queryKey: queryKeys.adminProducts.withoutFood}),
        client.invalidateQueries({queryKey: queryKeys.adminProducts.lists}),
      ]),
  });
}

export function useCreateFood() {
  return useFoodWrite((api, input: {body: CreateFoodBody; idempotencyKey: string}) =>
    api.create(input.body, input.idempotencyKey)
  );
}

export function useUpdateFood(foodId: string) {
  return useFoodWrite((api, body: UpdateFoodBody) => api.update(foodId, body));
}

export function useCheckFoodAllergens(foodId: string) {
  return useFoodWrite((api, body: CheckFoodAllergensBody) => api.checkAllergens(foodId, body));
}

export function useReplaceFoodUnits(foodId: string) {
  return useFoodWrite((api, body: ReplaceFoodUnitsBody) => api.replaceUnits(foodId, body));
}

export function useReplaceFoodSubstitutes(foodId: string) {
  return useFoodWrite((api, body: ReplaceFoodSubstitutesBody) =>
    api.replaceSubstitutes(foodId, body)
  );
}

export function useSetFoodAvailability(foodId: string) {
  return useFoodWrite((api, body: SetFoodAvailabilityBody) => api.setAvailability(foodId, body));
}

export function useProposeFoodCommodity(foodId: string) {
  return useFoodWrite((api, body: ProposeCommodityBody) => api.proposeCommodity(foodId, body));
}

export function useConfirmFoodCommodity(foodId: string) {
  return useFoodWrite((api, proposedAt: string) => api.confirmCommodity(foodId, proposedAt));
}

export function useSetFoodProducts(foodId: string) {
  const api = useApi();
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({
      productIds,
      expectedProductIds,
    }: {
      productIds: string[];
      expectedProductIds?: string[];
    }) => api.adminFoods.setProducts(foodId, productIds, expectedProductIds),
    onSuccess: () =>
      Promise.all([
        client.invalidateQueries({queryKey: queryKeys.adminFoods.all}),
        client.invalidateQueries({queryKey: queryKeys.adminProducts.withoutFood}),
        client.invalidateQueries({queryKey: queryKeys.adminProducts.lists}),
      ]),
  });
}
