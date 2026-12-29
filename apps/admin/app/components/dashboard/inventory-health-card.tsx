import {ArrowRight, Boxes} from 'lucide-react';
import {Link} from 'react-router';

import {useMyStores, useStockSummary} from '@pikazz/hooks';
import {errorMessage} from '@pikazz/shared';
import {
  Button,
  cn,
  formatNaira,
  Panel,
  Progress,
  type Segment,
  SegmentBar,
  Skeleton,
} from '@pikazz/ui';

import {formatCount} from '../../lib/catalogue/insight-format';
import {paths} from '../../paths';

export interface InventoryHealthCardProps {
  /** Adds stock value, restock cost and recent flow (the Analytics page). */
  detailed?: boolean;
  className?: string;
}

/**
 * How healthy stock is at the store this session works in: how many products are covered, and
 * how many need ordering. Stock follows the active store, not the location filter.
 */
export function InventoryHealthCard({detailed, className}: InventoryHealthCardProps) {
  const summary = useStockSummary();
  const stores = useMyStores().data;
  const store = stores?.stores.find(s => s.id === stores.activeStoreId)?.name;
  const s = summary.data;

  const segments: Segment[] = s
    ? [
        {key: 'covered', label: 'Covered', value: s.covered, tone: 'leaf'},
        {key: 'over', label: 'Overstocked', value: s.overstocked, tone: 'sky'},
        {key: 'soon', label: 'Order soon', value: s.orderSoon, tone: 'palm'},
        {key: 'now', label: 'Order now or out', value: s.orderNow + s.out, tone: 'flame'},
      ]
    : [];
  const counted = segments.reduce((sum, segment) => sum + segment.value, 0);
  const healthy =
    s && counted > 0 ? Math.round(((s.covered + s.overstocked) / counted) * 100) : null;

  return (
    <Panel
      className={className}
      title={
        <span className="flex items-center gap-2">
          <Boxes aria-hidden className="size-4 text-leaf-strong" /> Stock health
        </span>
      }
      description={store ? `At ${store}` : undefined}
      actions={
        <Button asChild variant="ghost" size="sm">
          <Link to={paths.stockLevels}>
            Stock levels <ArrowRight aria-hidden />
          </Link>
        </Button>
      }
    >
      {summary.isError ? (
        <p className="text-body-sm text-ink-muted">{errorMessage(summary.error)}</p>
      ) : !s ? (
        <div className="grid gap-3">
          <Skeleton className="h-16" />
          <Skeleton className="h-6" />
        </div>
      ) : s.tracked === 0 ? (
        <p className="text-body-sm text-ink-muted">
          No products are counted at this store yet. Health shows once stock is received.
        </p>
      ) : (
        <div
          className={cn(
            'grid gap-5',
            detailed && 'lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-10'
          )}
        >
          <div className="grid content-start gap-4">
            <div className="flex items-center gap-4">
              {healthy !== null ? (
                <Progress
                  variant="ring"
                  tone="leaf"
                  value={healthy}
                  max={100}
                  size={72}
                  center={<span className="tabular">{healthy}%</span>}
                  aria-label={`${healthy}% of counted products have enough stock`}
                />
              ) : null}
              <div className="grid gap-0.5">
                <p className="text-title-sm">
                  {healthy === null
                    ? 'Not enough sales to judge yet'
                    : healthy >= 80
                      ? 'Stock is in good shape'
                      : healthy >= 50
                        ? 'Some products need ordering'
                        : 'Many products need ordering'}
                </p>
                <p className="text-body-sm text-ink-muted">
                  {formatCount(s.tracked)} products tracked
                  {s.needsRestock ? ` · ${formatCount(s.needsRestock)} need restocking` : ''}
                </p>
              </div>
            </div>
            <SegmentBar segments={segments} />
          </div>
          {!detailed ? (
            <dl className="grid grid-cols-2 gap-3 border-t border-line pt-4 text-body-sm">
              <div className="grid gap-0.5">
                <dt className="text-ink-muted">Restock cost</dt>
                <dd className="font-semibold tabular">{formatNaira(s.restockCost.kobo)}</dd>
              </div>
              <div className="grid gap-0.5">
                <dt className="text-ink-muted">No sales in 30 days</dt>
                <dd className="font-semibold tabular">{formatCount(s.noSales)}</dd>
              </div>
            </dl>
          ) : null}
          {detailed ? (
            <dl className="grid content-start gap-x-6 gap-y-3 text-body-sm sm:grid-cols-2">
              {[
                {label: 'Stock value at cost', value: formatNaira(s.costValue.kobo)},
                {label: 'Stock value at retail', value: formatNaira(s.retailValue.kobo)},
                {label: 'Suggested restock cost', value: formatNaira(s.restockCost.kobo)},
                {label: 'Written off, last 30 days', value: formatNaira(s.writeOffValue30d.kobo)},
                {label: 'Deliveries received, last 7 days', value: formatCount(s.receipts7d)},
                {label: 'In stock, no sales in 30 days', value: formatCount(s.noSales)},
              ].map(fact => (
                <div key={fact.label} className="grid gap-0.5 border-b border-line pb-3">
                  <dt className="text-ink-muted">{fact.label}</dt>
                  <dd className="text-body font-semibold tabular">{fact.value}</dd>
                </div>
              ))}
            </dl>
          ) : null}
        </div>
      )}
    </Panel>
  );
}
