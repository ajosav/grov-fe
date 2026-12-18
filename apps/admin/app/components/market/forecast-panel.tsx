import {Link} from 'react-router';

import {useMarketForecasts} from '@grov/hooks';
import type {MarketForecastSeries, MarketFreshness} from '@grov/models';
import {errorMessage} from '@grov/shared';
import {Alert, EmptyState, LoadMore, Skeleton, Tag} from '@grov/ui';

import {sourceLabel} from '../../lib/market/mappings';
import {
  accuracyLine,
  formatMonth,
  isWideRange,
  priceUnit,
  seriesDomain,
  titleCase,
} from '../../lib/market/prices';
import {paths} from '../../paths';
import {RangeBar} from './range-bar';

type Horizon = MarketForecastSeries['horizons'][number];

function HorizonBlock({
  horizon,
  unit,
  domain,
}: {
  horizon: Horizon;
  unit: string;
  domain: readonly [number, number];
}) {
  return (
    <div className="grid content-start gap-3">
      <div className="flex flex-wrap items-baseline gap-x-2">
        <h4 className="text-title-sm">{formatMonth(horizon.targetMonth)}</h4>
        <span className="text-body-sm text-ink-muted">
          {horizon.horizonMonths} {horizon.horizonMonths === 1 ? 'month' : 'months'} ahead
        </span>
      </div>
      <RangeBar
        p10={horizon.p10KoboPerKg}
        p50={horizon.p50KoboPerKg}
        p90={horizon.p90KoboPerKg}
        unit={unit}
        domain={domain}
      />
      <p className="max-w-prose text-body-sm text-ink-muted">{accuracyLine(horizon.accuracy)}</p>
      {isWideRange(horizon.rangeWidthBps) && <Tag tone="estimate">Wide range, low confidence.</Tag>}
    </div>
  );
}

type ForecastStatus = MarketFreshness['lastForecastRunStatus'];

function publicationNote(status: ForecastStatus | undefined, hasPrices?: boolean) {
  if (status === null) return 'The price forecast job has never run.';
  if (status === 'FAILED') return 'The latest price forecast run failed.';
  if (status === 'RUNNING') return 'A price forecast run is in progress.';
  if (hasPrices === false) return 'There are no recorded prices for this commodity.';
  return 'Price forecasts use Lagos retail tracker prices and need a continuous monthly history and enough past observations to estimate a range.';
}

export function ForecastPanel({
  commodityCode,
  runStatus,
  hasPrices,
}: {
  commodityCode: string;
  runStatus?: ForecastStatus;
  hasPrices?: boolean;
}) {
  const list = useMarketForecasts(commodityCode);
  const series = list.data?.pages.flatMap(page => page.data) ?? [];
  if (list.isPending)
    return (
      <div role="status" aria-label="Loading forecasts">
        <Skeleton className="h-24" />
      </div>
    );
  if (list.isError) return <Alert>{errorMessage(list.error)}</Alert>;
  if (!series.length)
    return (
      <EmptyState
        className="admin-settle py-8"
        title="No published price forecast"
        description={
          <>
            {publicationNote(runStatus, hasPrices)} Approved crop calendars feed the supply
            assessment.
          </>
        }
        action={
          <Link
            className="font-semibold text-flame-strong underline underline-offset-4"
            to={paths.supply}
          >
            View supply and availability
          </Link>
        }
      />
    );
  return (
    <div className="grid gap-6">
      {series.map(item => {
        const unit = priceUnit(item.displayUnit);
        const domain = seriesDomain(item.horizons);
        return (
          <section
            key={[item.regionCode, item.sourceCode, item.level].join('|')}
            aria-label={`${titleCase(item.regionCode)} ${item.level.toLowerCase()} forecast`}
            className="admin-row-in grid gap-4 border-t border-line pt-5 first:border-t-0 first:pt-0"
          >
            <div>
              <h3 className="text-body font-semibold">
                {titleCase(item.regionCode)} · {titleCase(item.level)}
                <span className="font-normal text-ink-muted">
                  {' · '}
                  {sourceLabel(item.sourceCode)}
                </span>
              </h3>
              <p className="text-body-sm text-ink-muted">
                Based on prices to {formatMonth(item.generatedForMonth)}.
              </p>
            </div>
            <div className="grid gap-8 md:grid-cols-2">
              {item.horizons.map(horizon => (
                <HorizonBlock
                  key={horizon.horizonMonths}
                  horizon={horizon}
                  unit={unit}
                  domain={domain}
                />
              ))}
            </div>
          </section>
        );
      })}
      <LoadMore
        hasMore={list.hasNextPage}
        loading={list.isFetchingNextPage}
        onLoadMore={() => void list.fetchNextPage()}
      />
    </div>
  );
}
