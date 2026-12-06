import type {
  CropCalendarEntry,
  ProposeCropCalendarBody,
  UpdateCropCalendarBody,
} from '@grov/models';

import type {ApiClient} from '../client';

export interface CalendarFilters {
  status?: CropCalendarEntry['status'];
  commodityCode?: string;
}
const base = '/v1/admin/market/crop-calendar';
export function adminMarketCropCalendarApi(client: ApiClient) {
  return {
    list: (params: CalendarFilters & {cursor?: string}) =>
      client.requestEnvelope<CropCalendarEntry[]>({method: 'get', url: base, params}),
    propose: (data: ProposeCropCalendarBody) =>
      client.request<CropCalendarEntry>({method: 'post', url: base, data}),
    update: (id: string, data: UpdateCropCalendarBody) =>
      client.request<CropCalendarEntry>({method: 'patch', url: base + '/' + id, data}),
    review: (id: string, action: 'approve' | 'retire') =>
      client.request<CropCalendarEntry>({method: 'post', url: base + '/' + id + '/' + action}),
  };
}
