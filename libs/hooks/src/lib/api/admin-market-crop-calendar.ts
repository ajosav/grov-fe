import {useInfiniteQuery, useMutation, useQueryClient} from '@tanstack/react-query';

import {type CalendarFilters, type CalendarGroupFilters, queryKeys, useApi} from '@grov/api';
import type {ProposeCropCalendarBody, UpdateCropCalendarBody} from '@grov/models';

export function useMarketCropCalendar(filters: CalendarFilters, enabled = true) {
  const api = useApi();
  return useInfiniteQuery({
    enabled,
    queryKey: queryKeys.adminMarketCropCalendar.list(filters),
    initialPageParam: undefined as string | undefined,
    queryFn: ({pageParam}) => api.adminMarketCropCalendar.list({...filters, cursor: pageParam}),
    getNextPageParam: page => page.meta?.nextCursor ?? undefined,
  });
}
/** One page of foods (or states) at a time, grouped and summarised by the server. */
export function useMarketCropCalendarGroups(filters: CalendarGroupFilters, enabled = true) {
  const api = useApi();
  return useInfiniteQuery({
    enabled,
    queryKey: queryKeys.adminMarketCropCalendar.groups(filters),
    initialPageParam: undefined as string | undefined,
    queryFn: ({pageParam}) => api.adminMarketCropCalendar.groups({...filters, cursor: pageParam}),
    getNextPageParam: page => page.meta?.nextCursor ?? undefined,
  });
}
type CalendarCommand =
  | {action: 'propose'; data: ProposeCropCalendarBody}
  | {action: 'update'; id: string; data: UpdateCropCalendarBody}
  | {action: 'approve' | 'retire'; id: string};
export function useSaveCropCalendar() {
  const api = useApi().adminMarketCropCalendar;
  const cache = useQueryClient();
  return useMutation({
    mutationFn: (command: CalendarCommand) => {
      switch (command.action) {
        case 'propose':
          return api.propose(command.data);
        case 'update':
          return api.update(command.id, command.data);
        default:
          return api.review(command.id, command.action);
      }
    },
    onSuccess: () =>
      Promise.all([
        cache.invalidateQueries({queryKey: queryKeys.adminMarketCropCalendar.all}),
        cache.invalidateQueries({queryKey: queryKeys.adminMarketSupply.all}),
      ]),
  });
}

/** Approves every entry seeded from public sources that nobody has edited. The supply model reads them from then on. */
export function useApproveSeededCalendar() {
  const api = useApi().adminMarketCropCalendar;
  const cache = useQueryClient();
  return useMutation({
    mutationFn: () => api.approveSeeded(),
    onSuccess: () =>
      Promise.all([
        cache.invalidateQueries({queryKey: queryKeys.adminMarketCropCalendar.all}),
        cache.invalidateQueries({queryKey: queryKeys.adminMarketSupply.all}),
      ]),
  });
}
