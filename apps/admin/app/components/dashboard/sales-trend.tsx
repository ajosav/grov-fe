import {ArrowRight} from 'lucide-react';
import {Link} from 'react-router';

import {useCatalogueAnalytics} from '@pikazz/hooks';
import {errorMessage} from '@pikazz/shared';
import {Alert, Button, ColumnChart, formatNaira, Panel, Skeleton, TrendChart} from '@pikazz/ui';

import {
  formatCount,
  formatNairaCompact,
  longDay,
  shortDay,
} from '../../lib/catalogue/insight-format';
import {paths} from '../../paths';
import type {ReportScope} from '../common/use-report-scope';

const CHART_HEIGHT = 240;

export interface SalesTrendProps {
  scope: ReportScope;
}

/** Revenue and orders day by day for the dashboard's period. The full breakdown is in Analytics. */
export function SalesTrend({scope}: SalesTrendProps) {
  const analytics = useCatalogueAnalytics({...scope.range, storeId: scope.storeId});
  const data = analytics.data;
  const revenue = data?.series.map(p => ({x: p.day, value: p.revenue.kobo})) ?? [];
  const orders = data?.series.map(p => ({x: p.day, value: p.orders})) ?? [];

  if (analytics.isError) {
    return (
      <Alert tone="danger" title="Couldn’t load sales">
        <div className="flex flex-wrap items-center gap-3">
          {errorMessage(analytics.error)}
          <Button variant="outline" size="sm" onClick={() => void analytics.refetch()}>
            Try again
          </Button>
        </div>
      </Alert>
    );
  }

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <Panel
        className="lg:col-span-2"
        title="Revenue over time"
        description={
          data
            ? `${longDay(data.period.from)} – ${longDay(data.period.to)}, by order date`
            : undefined
        }
        actions={
          <Button asChild variant="ghost" size="sm">
            <Link to={`${paths.analytics}#analytics-sales-title`}>
              Full report <ArrowRight aria-hidden />
            </Link>
          </Button>
        }
      >
        {!data ? (
          <Skeleton style={{height: CHART_HEIGHT}} />
        ) : revenue.every(p => p.value === 0) ? (
          <p
            className="grid place-items-center text-body-sm text-ink-muted"
            style={{height: CHART_HEIGHT}}
          >
            No sales in this period.
          </p>
        ) : (
          <TrendChart
            points={revenue}
            label="Revenue"
            height={CHART_HEIGHT}
            formatValue={v => formatNaira(v)}
            formatAxis={formatNairaCompact}
            formatX={shortDay}
          />
        )}
      </Panel>
      <Panel
        title="Orders per day"
        description={data ? `${formatCount(data.orders.value)} paid orders` : undefined}
      >
        {!data ? (
          <Skeleton style={{height: CHART_HEIGHT}} />
        ) : orders.every(p => p.value === 0) ? (
          <p
            className="grid place-items-center text-body-sm text-ink-muted"
            style={{height: CHART_HEIGHT}}
          >
            No orders in this period.
          </p>
        ) : (
          <ColumnChart
            points={orders}
            label="Orders"
            height={CHART_HEIGHT}
            formatValue={formatCount}
            formatX={shortDay}
            formatTitle={longDay}
          />
        )}
      </Panel>
    </div>
  );
}
