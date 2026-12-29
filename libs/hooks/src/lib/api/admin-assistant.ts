import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';

import {queryKeys, useApi} from '@pikazz/api';
import type {AssistantUsageDetailsQuery, AssistantUsageListQuery} from '@pikazz/models';

export function useAdminAiUsage(params: AssistantUsageListQuery) {
  const {adminAssistant} = useApi();
  return useQuery({
    queryKey: queryKeys.adminAssistant.list(params),
    queryFn: () => adminAssistant.adminAiUsage(params),
    placeholderData: keepPreviousData,
  });
}

export function useAdminAiUsageFor(id: string | undefined, params: AssistantUsageDetailsQuery) {
  const {adminAssistant} = useApi();
  return useQuery({
    queryKey: queryKeys.adminAssistant.detail(id ?? '', params),
    queryFn: () => adminAssistant.adminAiUsageFor(id ?? '', params),
    enabled: Boolean(id),
  });
}

/** Each socket reconnect needs a fresh ticket, so these calls bypass the query cache. */
export function useAssistantTransport() {
  return useApi().adminAssistant;
}

/** The signed-in admin's own Afrike conversations (saved for 90 days), newest first. */
export function useAssistantConversations(enabled = true) {
  const {adminAssistant} = useApi();
  return useInfiniteQuery({
    queryKey: queryKeys.adminAssistant.conversations,
    queryFn: ({pageParam}) => adminAssistant.assistantConversations(pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: last => last.nextCursor,
    // Saved by a background job after each reply: always re-read when the list opens.
    refetchOnMount: 'always',
    enabled,
  });
}

export function useAssistantConversation(id: string | undefined) {
  const {adminAssistant} = useApi();
  return useQuery({
    queryKey: queryKeys.adminAssistant.conversation(id ?? ''),
    queryFn: () => adminAssistant.assistantConversation(id ?? ''),
    enabled: Boolean(id),
  });
}

export function useDeleteAssistantConversation() {
  const {adminAssistant} = useApi();
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => adminAssistant.deleteAssistantConversation(id),
    onSettled: () => client.invalidateQueries({queryKey: queryKeys.adminAssistant.conversations}),
  });
}
