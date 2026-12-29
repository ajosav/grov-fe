import {useMemo} from 'react';

import {useFoodSeasonSummary} from '@pikazz/hooks';

import {lagosMonth, summariseSeason} from '../../lib/dashboard/season';

/**
 * Every active food, sorted by what the season means today. The server returns
 * the foods and the Lagos month in one read, so the dashboard never pages the
 * whole repository. `loading` stays true until that read arrives.
 */
export function useSeasonalFoods(enabled: boolean) {
  const query = useFoodSeasonSummary({enabled});
  const month = query.data?.month ?? lagosMonth(new Date());
  const foods = query.data?.foods;
  const summary = useMemo(() => summariseSeason(foods ?? [], month), [foods, month]);
  return {
    summary,
    month,
    loading: enabled && query.isPending,
    error: query.error,
    refetch: query.refetch,
  };
}

export type SeasonalFoods = ReturnType<typeof useSeasonalFoods>;
