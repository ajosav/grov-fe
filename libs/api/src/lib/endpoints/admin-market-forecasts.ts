import type {MarketForecastSeries, MarketFreshness} from '@grov/models';

import type {ApiClient} from '../client';

export interface ForecastFilters {
  commodityCode?: string;
  regionCode?: string;
  level?: MarketForecastSeries['level'];
}
const base = '/v1/admin/market';
export function adminMarketForecastsApi(client: ApiClient) {
  return {
    list: (params: ForecastFilters & {cursor?: string}) =>
      client.requestEnvelope<MarketForecastSeries[]>({
        method: 'get',
        url: base + '/forecasts',
        params,
      }),
    freshness: () => client.request<MarketFreshness>({method: 'get', url: base + '/freshness'}),
  };
}
export type AdminMarketForecastsApi = ReturnType<typeof adminMarketForecastsApi>;
