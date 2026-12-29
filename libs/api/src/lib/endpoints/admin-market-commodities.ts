import type {MarketCommodity} from '@grov/models';

import type {ApiClient} from '../client';

export function adminMarketCommoditiesApi(client: ApiClient) {
  return {
    list: (cursor?: string) =>
      client.requestEnvelope<MarketCommodity[]>({
        method: 'get',
        url: '/v1/admin/market/commodities',
        params: {cursor},
      }),
  };
}
export type AdminMarketCommoditiesApi = ReturnType<typeof adminMarketCommoditiesApi>;
