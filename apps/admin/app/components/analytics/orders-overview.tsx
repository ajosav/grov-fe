import {useOrderStats} from '@pikazz/hooks';
import {errorMessage} from '@pikazz/shared';
import {Alert, Button, formatNaira, Segmented} from '@pikazz/ui';

import {formatCount, longDay} from '../../lib/catalogue/insight-format';
import type {ReportScope} from '../common/use-report-scope';
import {MetricCard} from './metric-card';
import {MealPlanNotice} from './order-filter-notice';
import {OrderPatternCard} from './order-pattern-card';
import {itemTypeParam, type OrderTypeFilter, useOrderFilters} from './use-order-filters';

const TYPE_OPTIONS: readonly {value: OrderTypeFilter; label: string}[] = [
  {value: 'ALL', label: 'All orders'},
  {value: 'FOOD_PACKAGE', label: 'Food packages'},
  {value: 'FOOD_PRODUCT', label: 'Food products'},
  {value: 'MEAL_PLAN', label: 'Meal plans'},
];

export interface OrdersOverviewProps {
  scope: ReportScope;
}

/**
 * Orders over a date range, by what was bought, then when people order. The period and location
 * are the page's, so Sales above and Revenue below always cover the same days.
 */
export function OrdersOverview({scope}: OrdersOverviewProps) {
  const filters = useOrderFilters();
  const mealPlan = filters.type === 'MEAL_PLAN';
  const stats = useOrderStats(
    {
      ...scope.range,
      storeId: scope.storeId,
      itemType: itemTypeParam(filters.type),
    },
    {enabled: !mealPlan}
  );
  const data = mealPlan ? undefined : stats.data;
  const typeRow = (type: 'FOOD_PACKAGE' | 'FOOD_PRODUCT') =>
    data?.byItemType.find(row => row.type === type);

  return (
    <section aria-labelledby="analytics-orders-title" className="grid gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="grid gap-0.5">
          <h2 id="analytics-orders-title" className="scroll-mt-20 text-title-sm">
            Orders
          </h2>
          {data ? (
            <p className="text-body-sm text-ink-muted">
              {longDay(data.period.from)} – {longDay(data.period.to)} against{' '}
              {longDay(data.period.previousFrom)} – {longDay(data.period.previousTo)}, by order
              date. Paid orders only.
            </p>
          ) : null}
        </div>
      </div>

      <Segmented
        label="Orders of"
        options={TYPE_OPTIONS}
        value={filters.type}
        onChange={filters.setType}
        size="sm"
        className="justify-self-start"
      />

      {mealPlan ? (
        <MealPlanNotice what="orders" />
      ) : stats.isError ? (
        <Alert tone="danger" title="Couldn’t load orders">
          <div className="flex flex-wrap items-center gap-3">
            {errorMessage(stats.error)}
            <Button variant="outline" size="sm" onClick={() => void stats.refetch()}>
              Try again
            </Button>
          </div>
        </Alert>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard
              label="Orders"
              loading={!data}
              value={formatCount(data?.orders.value)}
              changeBps={data?.orders.changeBps}
            />
            <MetricCard
              label="Average order"
              loading={!data}
              value={data ? formatNaira(data.averageOrder.value) : '—'}
              changeBps={data?.averageOrder.changeBps}
              hint={data ? 'Food, delivery fees excluded' : undefined}
            />
            <MetricCard
              label="Food packages"
              loading={!data}
              value={formatCount(typeRow('FOOD_PACKAGE')?.orders)}
              hint={data ? formatNaira(typeRow('FOOD_PACKAGE')?.revenue.kobo ?? 0) : undefined}
            />
            <MetricCard
              label="Food products"
              loading={!data}
              value={formatCount(typeRow('FOOD_PRODUCT')?.orders)}
              hint={data ? formatNaira(typeRow('FOOD_PRODUCT')?.revenue.kobo ?? 0) : undefined}
            />
          </div>
          <OrderPatternCard pattern={data?.pattern} />
        </>
      )}
    </section>
  );
}
