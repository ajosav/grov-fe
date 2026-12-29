import type {
  AssistantConversation,
  AssistantConversationSummary,
  AssistantSessionSnapshot,
  AssistantSocketTicket,
  AssistantUsageDetails,
  AssistantUsageDetailsQuery,
  AssistantUsageList,
  AssistantUsageListQuery,
  CreateAssistantSessionRequest,
} from '@pikazz/models';

import type {ApiClient} from '../client';

const sessions = '/v1/assistant/sessions';
const usage = '/v1/admin/assistant/usage';
const conversations = '/v1/assistant/conversations';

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
    /** The signed-in admin's own past conversations, newest first. */
    assistantConversations: async (cursor?: string) => {
      const page = await client.requestEnvelope<AssistantConversationSummary[]>({
        method: 'get',
        url: conversations,
        params: {limit: 20, ...(cursor ? {cursor} : {})},
      });
      return {items: page.data, nextCursor: page.meta?.nextCursor ?? undefined};
    },
    assistantConversation: (id: string) =>
      client.request<AssistantConversation>({method: 'get', url: `${conversations}/${id}`}),
    deleteAssistantConversation: (id: string) =>
      client.request<void>({method: 'delete', url: `${conversations}/${id}`}),
    adminAiUsage: (params: AssistantUsageListQuery) =>
      client.request<AssistantUsageList>({method: 'get', url: usage, params}),
    adminAiUsageFor: (id: string, params: AssistantUsageDetailsQuery) =>
      client.request<AssistantUsageDetails>({method: 'get', url: `${usage}/${id}`, params}),
  };
}
