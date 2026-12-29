import {ArrowRight} from 'lucide-react';

import type {FoodDetail, FoodPerformance} from '@pikazz/models';
import {BarList, Button, cn, Panel, Skeleton} from '@pikazz/ui';

import {formatCount, formatQty} from '../../../lib/catalogue/insight-format';
import {coverText, MONTH_SHORT, seasonText} from '../../../lib/foods/food-labels';
import {FoodCommoditySection} from '../food-commodity-editor';
import {FoodReportError, type FoodReportProps, FoodReportToolbar} from './food-report';

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

/** The year at a glance: in-season months filled, this month outlined. */
function SeasonCalendar({food, month}: {food: FoodDetail; month: number}) {
  const months =
    food.effectiveSeasonStatus === 'ALL_YEAR'
      ? MONTH_SHORT.map((_, i) => i + 1)
      : food.effectiveSeasonStatus === 'TAGGED'
        ? (food.effectiveSeasonMonths ?? [])
        : [];
  return (
    <div className="grid gap-3">
      <ol className="grid grid-cols-6 gap-1.5 @lg:grid-cols-12" aria-label="Months in season">
        {MONTH_SHORT.map((label, i) => {
          const inSeason = months.includes(i + 1);
          const now = month === i + 1;
          return (
            <li
              key={label}
              className={cn(
                'flex h-12 flex-col items-center justify-center rounded-sm text-body-sm',
                inSeason
                  ? 'bg-leaf-tint font-semibold text-leaf-strong'
                  : 'bg-surface-sunken text-ink-muted',
                now && 'ring-2 ring-ink ring-offset-2 ring-offset-surface'
              )}
            >
              <span aria-hidden>{label}</span>
              <span className="sr-only">
                {MONTH_NAMES[i]}
                {inSeason ? ', in season' : ', out of season'}
                {now ? ', this month' : ''}
              </span>
            </li>
          );
        })}
      </ol>
      <p className="text-body-sm text-ink-muted">
        {food.effectiveSeasonStatus === 'UNSET'
          ? 'Season not set. Plans and forecasts treat it as unknown until you set it.'
          : `In season: ${seasonText(food.effectiveSeasonStatus, food.effectiveSeasonMonths)}${
              food.sourceFood && food.seasonStatus === 'FROM_SOURCE'
                ? `, as ${food.sourceFood.name}`
                : ''
            }.`}
      </p>
    </div>
  );
}

function DemandPanel({food, data}: {food: FoodDetail; data: FoodPerformance | undefined}) {
  const unit = food.baseUnit;
  return (
    <Panel
      title="Supply against planned demand"
      description="What households’ current and next plans need, next to what is on hand."
    >
      {!data ? (
        <Skeleton className="h-36" />
      ) : (
        <div className="grid gap-4">
          <BarList
            items={[
              {
                key: 'stock',
                label: 'On hand now',
                value: data.stock.availableQty ?? 0,
                detail:
                  data.stock.availableQty === null
                    ? 'Not counted'
                    : formatQty(data.stock.availableQty, unit),
              },
              {
                key: 'current',
                label: 'Current plans need',
                value: data.demand.currentQty,
                detail: formatQty(data.demand.currentQty, unit),
              },
              {
                key: 'upcoming',
                label: 'Next plans need',
                value: data.demand.upcomingQty,
                detail: formatQty(data.demand.upcomingQty, unit),
              },
            ]}
            formatValue={value => formatQty(value, unit)}
          />
          <dl className="grid grid-cols-2 gap-3 border-t border-line pt-3 text-body-sm @lg:grid-cols-4">
            <div>
              <dt className="text-ink-muted">Households planning</dt>
              <dd className="font-semibold tabular">
                {formatCount(data.demand.plannedHouseholds)}
              </dd>
            </div>
            <div>
              <dt className="text-ink-muted">Sold per day</dt>
              <dd className="font-semibold tabular">{formatQty(data.stock.dailySales, unit)}</dd>
            </div>
            <div>
              <dt className="text-ink-muted">Stock cover</dt>
              <dd className="font-semibold tabular">{coverText(data.stock.coverDays)}</dd>
            </div>
            <div>
              <dt className="text-ink-muted">Meals using it</dt>
              <dd className="font-semibold tabular">{formatCount(data.demand.meals)}</dd>
            </div>
          </dl>
        </div>
      )}
    </Panel>
  );
}

export interface FoodForecastingTabProps extends FoodReportProps {
  month: number;
  onTab: (tab: string, section?: string) => void;
}

/** What forecasts read for this food: its season, its planned demand, and its market profile. */
export function FoodForecastingTab({
  food,
  report,
  month,
  onTab,
  ...toolbar
}: FoodForecastingTabProps) {
  return (
    <div className="grid gap-4">
      <FoodReportToolbar title="Forecasting" data={report.data} {...toolbar} />
      {report.isError ? (
        <FoodReportError error={report.error} onRetry={() => void report.refetch()} />
      ) : null}
      <div className="grid items-start gap-4 @4xl:grid-cols-2">
        <DemandPanel food={food} data={report.data} />
        <Panel
          title="Season"
          actions={
            <Button variant="ghost" size="sm" onClick={() => onTab('details', 'season')}>
              Edit season <ArrowRight aria-hidden />
            </Button>
          }
        >
          <SeasonCalendar food={food} month={month} />
        </Panel>
      </div>
      <FoodCommoditySection food={food} />
    </div>
  );
}
