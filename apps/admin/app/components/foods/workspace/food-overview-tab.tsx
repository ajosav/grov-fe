import {useState} from 'react';

import {
  ArrowRight,
  Banknote,
  Boxes,
  PackageCheck,
  ReceiptText,
  TrendingUp,
  Users,
} from 'lucide-react';

import type {FoodPerformance} from '@pikazz/models';
import {
  BarList,
  Button,
  formatNaira,
  Panel,
  Segmented,
  Skeleton,
  StatStrip,
  TrendChart,
  type TrendPoint,
} from '@pikazz/ui';

import {
  formatBps,
  formatCount,
  formatNairaCompact,
  formatQty,
  shortDay,
} from '../../../lib/catalogue/insight-format';
import {coverText} from '../../../lib/foods/food-labels';
import {StockStateBadge} from '../../catalogue/products/products-cells';
import {FoodReportError, type FoodReportProps, FoodReportToolbar} from './food-report';

type Metric = 'revenue' | 'sold' | 'orders';

function seriesFor(data: FoodPerformance, metric: Metric) {
  switch (metric) {
    case 'revenue':
      return {
        label: 'Revenue',
        points: data.series.map<TrendPoint>(p => ({x: p.day, value: p.revenue.kobo})),
        format: (v: number) => formatNaira(v),
        axis: formatNairaCompact,
      };
    case 'sold':
      return {
        label: 'Sold',
        points: data.series.map<TrendPoint>(p => ({x: p.day, value: p.qty})),
        format: (v: number) => formatQty(v, data.baseUnit),
      };
    case 'orders':
      return {
        label: 'Orders',
        points: data.series.map<TrendPoint>(p => ({x: p.day, value: p.orders})),
        format: formatCount,
      };
  }
}

export interface FoodOverviewTabProps extends FoodReportProps {
  onTab: (tab: string) => void;
}

/** The food at a glance: what it earned, how long stock lasts, what is planned, and who supplies it. */
export function FoodOverviewTab({food, report, onTab, ...toolbar}: FoodOverviewTabProps) {
  const [metric, setMetric] = useState<Metric>('revenue');
  const data = report.data;
  const k = data?.kpis;
  const series = data ? seriesFor(data, metric) : null;
  const unit = food.baseUnit;

  return (
    <div className="grid gap-4">
      <FoodReportToolbar title="Quick stats" data={data} {...toolbar} />
      {report.isError ? (
        <FoodReportError error={report.error} onRetry={() => void report.refetch()} />
      ) : (
        <StatStrip
          loading={!data}
          stats={[
            {
              key: 'revenue',
              label: 'Revenue',
              icon: <Banknote />,
              tone: 'flame',
              value: k ? formatNaira(k.revenue.value) : '—',
              changeBps: k?.revenue.changeBps,
              onSelect: () => setMetric('revenue'),
              selected: metric === 'revenue',
            },
            {
              key: 'profit',
              label: 'Gross profit',
              icon: <TrendingUp />,
              tone: 'leaf',
              value: k ? formatNaira(k.grossProfit.value) : '—',
              changeBps: k?.grossProfit.changeBps,
              hint: k?.marginBps !== null && k ? `${formatBps(k.marginBps)} margin` : 'No cost yet',
            },
            {
              key: 'sold',
              label: 'Sold',
              icon: <PackageCheck />,
              tone: 'palm',
              value: formatQty(k?.qtySold.value, unit),
              changeBps: k?.qtySold.changeBps,
              onSelect: () => setMetric('sold'),
              selected: metric === 'sold',
            },
            {
              key: 'orders',
              label: 'Orders',
              icon: <ReceiptText />,
              tone: 'sky',
              value: formatCount(k?.orders.value),
              changeBps: k?.orders.changeBps,
              hint: k ? `${formatCount(k.buyers.value)} shoppers` : undefined,
              onSelect: () => setMetric('orders'),
              selected: metric === 'orders',
            },
            {
              key: 'cover',
              label: 'Stock cover',
              icon: <Boxes />,
              tone: 'neutral',
              value: data ? coverText(data.stock.coverDays) : '—',
              hint: data
                ? data.stock.trackedStores
                  ? `${formatQty(data.stock.availableQty, unit)} on hand`
                  : 'Not counted at any store'
                : undefined,
            },
            {
              key: 'planned',
              label: 'Planned',
              icon: <Users />,
              tone: 'neutral',
              value: data ? `${formatCount(data.demand.plannedHouseholds)} households` : '—',
              hint: data ? `${formatQty(data.demand.plannedQty, unit)} needed` : undefined,
            },
          ]}
        />
      )}

      <Panel
        title={`${series?.label ?? 'Trend'} by day`}
        actions={
          <Segmented<Metric>
            label="Chart metric"
            value={metric}
            onChange={setMetric}
            options={[
              {value: 'revenue', label: 'Revenue'},
              {value: 'sold', label: 'Sold'},
              {value: 'orders', label: 'Orders'},
            ]}
            size="sm"
          />
        }
      >
        {!data || !series ? (
          <Skeleton className="h-60" />
        ) : (
          <TrendChart
            points={series.points}
            label={series.label}
            formatValue={series.format}
            formatAxis={series.axis}
            formatX={shortDay}
          />
        )}
      </Panel>

      <div className="grid gap-4 @3xl:grid-cols-2">
        <Panel
          title="Where sales come from"
          description="Revenue by linked product"
          actions={
            <Button variant="ghost" size="sm" onClick={() => onTab('products')}>
              All products <ArrowRight aria-hidden />
            </Button>
          }
        >
          {!data ? (
            <Skeleton className="h-40" />
          ) : data.products.length === 0 ? (
            <div className="grid justify-items-start gap-2">
              <p className="text-body-sm text-ink-muted">
                No product supplies this food yet, so it can’t be sold or stocked.
              </p>
              <Button variant="outline" size="sm" onClick={() => onTab('products')}>
                Link products
              </Button>
            </div>
          ) : (
            <BarList
              items={data.products.slice(0, 6).map(product => ({
                key: product.productId,
                label: product.displayName,
                value: product.revenue.kobo,
                detail: `${formatNaira(product.revenue.kobo)}${
                  product.shareBps !== null ? ` · ${formatBps(product.shareBps, 0)}` : ''
                }`,
              }))}
              formatValue={formatNaira}
            />
          )}
        </Panel>
        <Panel
          title="Stock by store"
          description="Available now, and how long it lasts at the period’s sales"
          flush
          actions={
            <Button variant="ghost" size="sm" onClick={() => onTab('stock')}>
              Stock details <ArrowRight aria-hidden />
            </Button>
          }
        >
          {!data ? (
            <div className="p-4">
              <Skeleton className="h-40" />
            </div>
          ) : data.stores.length === 0 ? (
            <p className="p-4 text-body-sm text-ink-muted">
              No store counts or sells this food yet.
            </p>
          ) : (
            <ul className="divide-y divide-line">
              {data.stores.slice(0, 6).map(store => (
                <li key={store.storeId} className="flex items-center gap-3 px-4 py-2.5">
                  <span className="min-w-0 flex-1 truncate text-body-sm font-semibold">
                    {store.name}
                  </span>
                  <span className="text-body-sm text-ink-muted tabular">
                    {formatQty(store.availableQty, unit)}
                  </span>
                  <span className="w-24 text-right text-body-sm tabular">
                    {coverText(store.coverDays)}
                  </span>
                  <StockStateBadge state={store.stockState} />
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}
