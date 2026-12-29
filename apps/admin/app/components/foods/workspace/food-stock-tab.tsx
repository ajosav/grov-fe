import {Boxes, CalendarClock, PackageX, TrendingDown, Users} from 'lucide-react';

import {PERMISSIONS} from '@pikazz/models';
import {usePermissions} from '@pikazz/shared';
import {
  cn,
  formatNaira,
  Skeleton,
  StatStrip,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@pikazz/ui';

import {formatCount, formatQty} from '../../../lib/catalogue/insight-format';
import {coverText, coverTone} from '../../../lib/foods/food-labels';
import {StockStateBadge} from '../../catalogue/products/products-cells';
import {FoodAvailabilitySection} from '../food-availability-editor';
import {FoodReportError, type FoodReportProps, FoodReportToolbar} from './food-report';

const TONE_TEXT = {flame: 'text-flame-strong', palm: 'text-palm-strong'} as const;

/** Stock across stores against what sells and what households plan, then the availability rules. */
export function FoodStockTab({food, report, ...toolbar}: FoodReportProps) {
  const {can} = usePermissions();
  const data = report.data;
  const stock = data?.stock;
  const unit = food.baseUnit;

  return (
    <div className="grid gap-4">
      <FoodReportToolbar title="Stock and supply" data={data} {...toolbar} />
      {report.isError ? (
        <FoodReportError error={report.error} onRetry={() => void report.refetch()} />
      ) : (
        <StatStrip
          loading={!data}
          stats={[
            {
              key: 'available',
              label: 'Available',
              icon: <Boxes />,
              tone: 'neutral',
              value: stock ? formatQty(stock.availableQty, unit) : '—',
              hint: stock
                ? stock.trackedStores
                  ? `At ${stock.trackedStores} store${stock.trackedStores === 1 ? '' : 's'}`
                  : 'Not counted at any store'
                : undefined,
            },
            {
              key: 'cover',
              label: 'Cover',
              icon: <CalendarClock />,
              tone: coverTone(stock?.coverDays) ?? 'neutral',
              value: stock ? coverText(stock.coverDays) : '—',
              hint: 'At the period’s sales rate',
            },
            {
              key: 'daily',
              label: 'Sold per day',
              icon: <TrendingDown />,
              tone: 'neutral',
              value: stock ? formatQty(stock.dailySales, unit) : '—',
              hint: 'Average over the period',
            },
            {
              key: 'out',
              label: 'Stores out or low',
              icon: <PackageX />,
              tone: stock?.outStores ? 'flame' : 'neutral',
              value: stock ? `${stock.outStores} out · ${stock.lowStores} low` : '—',
            },
            {
              key: 'planned',
              label: 'Planned',
              icon: <Users />,
              tone: 'palm',
              value: data ? formatQty(data.demand.plannedQty, unit) : '—',
              hint: data
                ? `${formatCount(data.demand.plannedHouseholds)} households, current and next plans`
                : undefined,
            },
          ]}
        />
      )}

      <section
        aria-labelledby="food-stores"
        className="@container min-w-0 overflow-clip rounded-lg border border-line bg-surface"
      >
        <header className="grid gap-0.5 px-4 pt-4 pb-3">
          <h2 id="food-stores" className="text-body font-semibold">
            By store
          </h2>
          <p className="text-body-sm text-ink-muted">
            Stores that count, sell or plan this food. Cover under a week is marked.
          </p>
        </header>
        {!data ? (
          <div className="p-4">
            <Skeleton className="h-32" />
          </div>
        ) : data.stores.length === 0 ? (
          <p className="border-t border-line p-4 text-body-sm text-ink-muted">
            No store counts, sells or plans this food yet.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Store</TableHead>
                <TableHead>Stock</TableHead>
                <TableHead className="text-right">Available</TableHead>
                <TableHead className="text-right">Cover</TableHead>
                <TableHead className="hidden text-right @2xl:table-cell">Sold</TableHead>
                <TableHead className="hidden text-right @3xl:table-cell">Revenue</TableHead>
                <TableHead className="hidden text-right @2xl:table-cell">Planned</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.stores.map(store => {
                const tone = coverTone(store.coverDays);
                return (
                  <TableRow key={store.storeId}>
                    <TableCell className="font-semibold">{store.name}</TableCell>
                    <TableCell>
                      <StockStateBadge state={store.stockState} />
                    </TableCell>
                    <TableCell className="text-right tabular">
                      {formatQty(store.availableQty, unit)}
                    </TableCell>
                    <TableCell
                      className={cn(
                        'text-right tabular',
                        tone ? `font-semibold ${TONE_TEXT[tone]}` : 'text-ink-muted'
                      )}
                    >
                      {coverText(store.coverDays)}
                    </TableCell>
                    <TableCell className="hidden text-right tabular @2xl:table-cell">
                      {formatQty(store.qtySold, unit)}
                    </TableCell>
                    <TableCell className="hidden text-right tabular @3xl:table-cell">
                      {formatNaira(store.revenue.kobo)}
                    </TableCell>
                    <TableCell className="hidden text-right @2xl:table-cell">
                      {store.plannedHouseholds ? (
                        <>
                          <div className="tabular">{formatQty(store.plannedQty, unit)}</div>
                          <div className="text-body-sm text-ink-muted tabular">
                            {store.plannedHouseholds} households
                          </div>
                        </>
                      ) : (
                        <span className="text-ink-muted">—</span>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </section>

      <FoodAvailabilitySection foodId={food.id} editable={can(PERMISSIONS.FOODS.MANAGE)} />
    </div>
  );
}
