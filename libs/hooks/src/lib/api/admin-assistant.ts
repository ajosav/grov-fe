import {keepPreviousData, useMutation, useQuery, useQueryClient} from '@tanstack/react-query';

import {queryKeys, useApi} from '@grov/api';
import type {AssistantUsageDetailsQuery, AssistantUsageListQuery} from '@grov/models';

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

export function useAdminBrief() {
  const {adminAssistant} = useApi();
  return useQuery({
    queryKey: queryKeys.adminAssistant.brief,
    queryFn: () => adminAssistant.brief(),
  });
}

export function useRefreshAdminBrief() {
  const {adminAssistant} = useApi();
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => adminAssistant.brief(true),
    onSuccess: brief => client.setQueryData(queryKeys.adminAssistant.brief, brief),
  });
}
