import type {SupplyAssessment} from '@grov/models';

import type {ApiClient} from '../client';

export function adminMarketSupplyApi(client: ApiClient) {
  return {
    list: (commodityCode?: string) =>
      client.request<SupplyAssessment[]>({
        method: 'get',
        url: '/v1/admin/market/supply',
        params: {commodityCode},
      }),
  };
}
