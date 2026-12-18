import {useInfiniteQuery, useQuery} from '@tanstack/react-query';

import {type ForecastFilters, queryKeys, useApi} from '@grov/api';

/** Series for one commodity; stays idle until a commodity is picked. */
export function useMarketForecasts(commodityCode: string | null) {
  const api = useApi();
  const filters: ForecastFilters = {commodityCode: commodityCode ?? undefined};
  return useInfiniteQuery({
    enabled: !!commodityCode,
    queryKey: queryKeys.adminMarketForecasts.list(filters),
    initialPageParam: undefined as string | undefined,
    queryFn: ({pageParam}) => api.adminMarketForecasts.list({...filters, cursor: pageParam}),
    getNextPageParam: page => page.meta?.nextCursor ?? undefined,
  });
}

export function useMarketFreshness() {
  const api = useApi();
  return useQuery({
    queryKey: queryKeys.adminMarketFreshness.all,
    queryFn: () => api.adminMarketForecasts.freshness(),
  });
}
