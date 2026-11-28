import type {
  AssistantBrief,
  AssistantSessionSnapshot,
  AssistantSocketTicket,
  AssistantUsageDetails,
  AssistantUsageDetailsQuery,
  AssistantUsageList,
  AssistantUsageListQuery,
  CreateAssistantSessionRequest,
} from '@grov/models';

import type {ApiClient} from '../client';

const sessions = '/v1/assistant/sessions';
const usage = '/v1/admin/assistant/usage';

export function adminAssistantApi(client: ApiClient) {
  return {
    createAssistantSession: () => {
      const data = {mode: 'text'} satisfies CreateAssistantSessionRequest;
      return client.request<AssistantSessionSnapshot>({method: 'post', url: sessions, data});
    },
    assistantTicket: (id: string) =>
      client.request<AssistantSocketTicket>({
        method: 'post',
        url: `${sessions}/${id}/socket-tickets`,
      }),
    assistantSession: (id: string) =>
      client.request<AssistantSessionSnapshot>({method: 'get', url: `${sessions}/${id}`}),
    brief: (refresh = false) =>
      client.request<AssistantBrief>({
        method: 'get',
        url: '/v1/admin/assistant/brief',
        params: {refresh: String(refresh)},
      }),
    adminAiUsage: (params: AssistantUsageListQuery) =>
      client.request<AssistantUsageList>({method: 'get', url: usage, params}),
    adminAiUsageFor: (id: string, params: AssistantUsageDetailsQuery) =>
      client.request<AssistantUsageDetails>({method: 'get', url: `${usage}/${id}`, params}),
  };
}
