import {useInfiniteQuery} from '@tanstack/react-query';

import {queryKeys, useApi} from '@grov/api';

/** Cursor-paginated list (references/data.md → Rules). */
export function useMarketCommodities(enabled = true) {
  const api = useApi();
  return useInfiniteQuery({
    enabled,
    queryKey: queryKeys.adminMarketCommodities.list({}),
    queryFn: ({pageParam}) => api.adminMarketCommodities.list(pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: page => page.meta?.nextCursor ?? undefined,
  });
}
