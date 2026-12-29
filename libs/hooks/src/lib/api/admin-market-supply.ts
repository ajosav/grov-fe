import {useQuery} from '@tanstack/react-query';

import {queryKeys, useApi} from '@grov/api';

export function useMarketSupply(commodityCode?: string) {
  const api = useApi();
  return useQuery({
    queryKey: queryKeys.adminMarketSupply.list({commodityCode}),
    queryFn: () => api.adminMarketSupply.list(commodityCode),
  });
}
