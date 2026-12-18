import type {
  AutoConfirmMarketMappingsBody,
  AutoConfirmMarketMappingsResult,
  MarketMapping,
  UpdateMarketMappingBody,
} from '@grov/models';

import type {ApiClient} from '../client';

export interface MappingFilters {
  status?: MarketMapping['status'];
}
const base = '/v1/admin/market/mappings';
export function adminMarketMappingsApi(client: ApiClient) {
  return {
    list: (params: MappingFilters & {cursor?: string}) =>
      client.requestEnvelope<MarketMapping[]>({method: 'get', url: base, params}),
    autoConfirm: (data: AutoConfirmMarketMappingsBody) =>
      client.request<AutoConfirmMarketMappingsResult>({
        method: 'post',
        url: base + '/auto-confirm',
        data,
      }),
    update: (id: string, data: UpdateMarketMappingBody) =>
      client.request<MarketMapping>({
        method: 'patch',
        url: base + '/' + encodeURIComponent(id),
        data,
      }),
  };
}
export type AdminMarketMappingsApi = ReturnType<typeof adminMarketMappingsApi>;
