import {useCatalogueAnalytics, useOrderStats, useStockSummary} from '@pikazz/hooks';
import {PERMISSIONS} from '@pikazz/models';
import {usePermissions} from '@pikazz/shared';
import {formatNaira, Sparkline} from '@pikazz/ui';

import {formatBps, formatCount} from '../../lib/catalogue/insight-format';
import {MetricCard} from '../analytics/metric-card';
import type {ReportScope} from '../common/use-report-scope';

function SalesTiles({scope}: {scope: ReportScope}) {
  const analytics = useCatalogueAnalytics({...scope.range, storeId: scope.storeId});
  const data = analytics.data;
  const failed = analytics.isError;
  const margin =
    data && data.revenue.value > 0
      ? formatBps(Math.round((data.grossProfit.value / data.revenue.value) * 10_000), 1)
      : null;
  return (
    <>
      <MetricCard
        className="lg:col-span-3"
        label="Revenue"
        loading={!data && !failed}
        value={data ? formatNaira(data.revenue.value) : '—'}
        changeBps={data?.revenue.changeBps}
      >
        <Sparkline className="h-14" values={data?.series.map(p => p.revenue.kobo) ?? []} />
      </MetricCard>
      <MetricCard
        className="lg:col-span-3"
        label="Orders"
        loading={!data && !failed}
        value={formatCount(data?.orders.value)}
        changeBps={data?.orders.changeBps}
      >
        <Sparkline className="h-14" values={data?.series.map(p => p.orders) ?? []} />
      </MetricCard>
      <MetricCard
        className="sm:col-span-2 lg:col-span-2"
        label="Gross profit"
        loading={!data && !failed}
        value={data ? formatNaira(data.grossProfit.value) : '—'}
        changeBps={data?.grossProfit.changeBps}
        hint={margin ? `${margin} of revenue, over base price` : 'Over base price'}
      />
    </>
  );
}

function AverageOrderTile({scope}: {scope: ReportScope}) {
  const stats = useOrderStats({...scope.range, storeId: scope.storeId});
  const data = stats.data;
  return (
    <MetricCard
      className="lg:col-span-2"
      label="Average order"
      loading={!data && !stats.isError}
      value={data ? formatNaira(data.averageOrder.value) : '—'}
      changeBps={data?.averageOrder.changeBps}
      hint="Food only, delivery fees excluded"
    />
  );
}

function StockValueTile() {
  const summary = useStockSummary();
  const s = summary.data;
  return (
    <MetricCard
      className="lg:col-span-2"
      label="Stock value"
      loading={summary.isPending}
      value={s ? formatNaira(s.costValue.kobo) : '—'}
      hint={s ? `At cost · ${formatNaira(s.retailValue.kobo)} at retail` : 'At cost'}
    />
  );
}

export interface KpiTilesProps {
  scope: ReportScope;
}

/**
 * The handful of numbers worth a glance every morning, each against the previous period: revenue
 * and orders large with their trend, then profit, basket size and what stock is worth.
 */
export function KpiTiles({scope}: KpiTilesProps) {
  const {can} = usePermissions();
  const canCatalogue = can(PERMISSIONS.PRODUCTS.READ);
  const canOrders = can(PERMISSIONS.ORDERS.READ);
  const canStock = can(PERMISSIONS.STOCK.READ);
  if (!canCatalogue && !canOrders && !canStock) return null;
  return (
    <section aria-label="Key numbers" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
      {canCatalogue ? <SalesTiles scope={scope} /> : null}
      {canOrders ? <AverageOrderTile scope={scope} /> : null}
      {canStock ? <StockValueTile /> : null}
    </section>
  );
}
