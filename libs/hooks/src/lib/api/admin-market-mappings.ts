import {
  type InfiniteData,
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query';

import {type MappingFilters, queryKeys, useApi} from '@grov/api';
import type {MarketMapping, UpdateMarketMappingBody} from '@grov/models';

type MappingPages = InfiniteData<{data: MarketMapping[]}>;

export function useMarketMappings(status: NonNullable<MappingFilters['status']>) {
  const api = useApi();
  return useInfiniteQuery({
    queryKey: queryKeys.adminMarketMappings.list({status}),
    initialPageParam: undefined as string | undefined,
    queryFn: ({pageParam}) => api.adminMarketMappings.list({status, cursor: pageParam}),
    getNextPageParam: page => page.meta?.nextCursor ?? undefined,
  });
}

export function useAutoConfirmMarketMappings() {
  const api = useApi().adminMarketMappings;
  const cache = useQueryClient();
  return useMutation({
    mutationFn: api.autoConfirm,
    onSuccess: async result => {
      if (result.dryRun) return;
      await Promise.all([
        cache.invalidateQueries({queryKey: queryKeys.adminMarketMappings.all}),
        cache.invalidateQueries({queryKey: queryKeys.adminMarketCommodities.all}),
      ]);
    },
  });
}

/**
 * Updates the cached lists straight away: the row leaves every status list it no longer belongs
 * to (a confirmed row leaves Proposed without a reload) and is replaced where it still does.
 * The invalidation then refreshes the lists and the commodity price rows.
 */
export function useUpdateMarketMapping() {
  const api = useApi().adminMarketMappings;
  const cache = useQueryClient();
  return useMutation({
    mutationFn: ({id, body}: {id: string; body: UpdateMarketMappingBody}) => api.update(id, body),
    onSuccess: async updated => {
      for (const status of ['PROPOSED', 'CONFIRMED', 'IGNORED'] as const) {
        cache.setQueryData<MappingPages>(queryKeys.adminMarketMappings.list({status}), old =>
          old
            ? {
                ...old,
                pages: old.pages.map(page => ({
                  ...page,
                  data:
                    status === updated.status
                      ? page.data.map(row => (row.id === updated.id ? updated : row))
                      : page.data.filter(row => row.id !== updated.id),
                })),
              }
            : old
        );
      }
      await Promise.all([
        cache.invalidateQueries({queryKey: queryKeys.adminMarketMappings.all}),
        cache.invalidateQueries({queryKey: queryKeys.adminMarketCommodities.all}),
      ]);
    },
  });
}
