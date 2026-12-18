import type {
  ApproveSeededCropCalendarResult,
  CropCalendarEntry,
  CropCalendarGroup,
  ProposeCropCalendarBody,
  UpdateCropCalendarBody,
} from '@grov/models';

import type {ApiClient} from '../client';

export interface CalendarFilters {
  status?: CropCalendarEntry['status'];
  commodityCode?: string;
  state?: CropCalendarEntry['state'];
  season?: CropCalendarEntry['season'];
  confidence?: CropCalendarEntry['confidence'];
  /** One food, whatever its varieties ("Gari" covers "Gari (white)"). */
  food?: string;
  /** Part of a commodity name or code, or of a state name. */
  q?: string;
}
export interface CalendarGroupFilters {
  groupBy: 'food' | 'state';
  status?: CropCalendarEntry['status'];
  state?: CropCalendarEntry['state'];
  season?: CropCalendarEntry['season'];
  confidence?: CropCalendarEntry['confidence'];
  q?: string;
}
const base = '/v1/admin/market/crop-calendar';
export function adminMarketCropCalendarApi(client: ApiClient) {
  return {
    list: (params: CalendarFilters & {cursor?: string}) =>
      client.requestEnvelope<CropCalendarEntry[]>({method: 'get', url: base, params}),
    /** Entries grouped by food or state, counted and summarised on the server. */
    groups: (params: CalendarGroupFilters & {cursor?: string}) =>
      client.requestEnvelope<CropCalendarGroup[]>({method: 'get', url: base + '/groups', params}),
    propose: (data: ProposeCropCalendarBody) =>
      client.request<CropCalendarEntry>({method: 'post', url: base, data}),
    update: (id: string, data: UpdateCropCalendarBody) =>
      client.request<CropCalendarEntry>({method: 'patch', url: base + '/' + id, data}),
    approveSeeded: () =>
      client.request<ApproveSeededCropCalendarResult>({
        method: 'post',
        url: base + '/approve-seeded',
      }),
    review: (id: string, action: 'approve' | 'retire') =>
      client.request<CropCalendarEntry>({method: 'post', url: base + '/' + id + '/' + action}),
  };
}
