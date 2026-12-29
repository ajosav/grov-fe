import type {ReactNode} from 'react';

import {
  ArrowRight,
  CalendarRange,
  CircleCheck,
  PackageX,
  TrendingDown,
  Truck,
  Warehouse,
  Zap,
} from 'lucide-react';
import {Link} from 'react-router';

import {
  useCatalogueAnalytics,
  useGrns,
  useMyStores,
  useStockSummary,
  useTransfers,
} from '@pikazz/hooks';
import {PERMISSIONS} from '@pikazz/models';
import {usePermissions} from '@pikazz/shared';
import {Badge, Button, cn, formatNaira, Skeleton} from '@pikazz/ui';

import {formatCount} from '../../lib/catalogue/insight-format';
import {paths, productPath} from '../../paths';
import type {ReportScope} from '../common/use-report-scope';
import type {SeasonalFoods} from '../intelligence/use-seasonal-foods';

type Urgency = 'urgent' | 'todo' | 'review' | 'season';

const URGENCY: Record<
  Urgency,
  {label: string; tone: 'flame' | 'palm' | 'sky' | 'leaf'; well: string}
> = {
  urgent: {label: 'Urgent', tone: 'flame', well: 'bg-flame-tint text-flame-strong'},
  todo: {label: 'To do', tone: 'palm', well: 'bg-palm-tint text-palm-strong'},
  review: {label: 'Review', tone: 'sky', well: 'bg-sky-tint text-sky-strong'},
  season: {label: 'Season', tone: 'leaf', well: 'bg-leaf-tint text-leaf-strong'},
};

interface ActionRowProps {
  urgency: Urgency;
  icon: ReactNode;
  title: string;
  detail: ReactNode;
  to: string;
  cta: string;
}

function ActionRow({urgency, icon, title, detail, to, cta}: ActionRowProps) {
  const {label, tone, well} = URGENCY[urgency];
  return (
    <li className="admin-row-in flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3.5 sm:flex-nowrap">
      <span
        aria-hidden
        className={cn(
          'flex size-10 shrink-0 items-center justify-center rounded-md [&_svg]:size-5',
          well,
          // The one thing on the page that should catch the eye: rings twice, then rests.
          urgency === 'urgent' && 'admin-ping'
        )}
      >
        {icon}
      </span>
      <div className="grid min-w-0 flex-1 basis-[calc(100%-3.5rem)] gap-0.5 sm:basis-auto">
        <p className="flex flex-wrap items-center gap-2">
          <Badge tone={tone}>{label}</Badge>
          <span className="text-body font-semibold">{title}</span>
        </p>
        <p className="text-body-sm text-ink-muted sm:truncate">{detail}</p>
      </div>
      <Button
        asChild
        variant={urgency === 'urgent' ? 'primary' : 'outline'}
        size="sm"
        className="ml-14 shrink-0 sm:ml-0"
      >
        <Link to={to}>
          {cta} <ArrowRight aria-hidden />
        </Link>
      </Button>
    </li>
  );
}

function RowSkeleton() {
  return (
    <li aria-hidden className="flex items-center gap-4 px-4 py-3.5">
      <Skeleton className="size-10 rounded-md" />
      <div className="grid flex-1 gap-1.5">
        <Skeleton className="h-4 w-64 max-w-full" />
        <Skeleton className="h-3.5 w-40" />
      </div>
    </li>
  );
}

const plural = (count: number, one: string, many: string) =>
  `${formatCount(count)} ${count === 1 ? one : many}`;

/** The store the session works in: stock and receiving follow it, not the location filter. */
function useActiveStoreName(): string {
  const stores = useMyStores().data;
  return stores?.stores.find(store => store.id === stores.activeStoreId)?.name ?? 'your store';
}

function StockActions() {
  const summary = useStockSummary();
  const store = useActiveStoreName();
  const s = summary.data;
  if (summary.isPending) return <RowSkeleton />;
  if (!s) return null;
  if (s.out > 0) {
    return (
      <ActionRow
        urgency="urgent"
        icon={<PackageX />}
        title={`${plural(s.out, 'product is', 'products are')} out of stock`}
        detail={`At ${store}.${s.orderNow ? ` ${formatCount(s.orderNow)} more need ordering now.` : ''} Restock costs about ${formatNaira(s.restockCost.kobo)}.`}
        to={paths.stockRestock}
        cta="Restock"
      />
    );
  }
  if (s.orderNow + s.orderSoon > 0) {
    return (
      <ActionRow
        urgency={s.orderNow > 0 ? 'urgent' : 'todo'}
        icon={<Warehouse />}
        title={`${plural(s.orderNow + s.orderSoon, 'product needs', 'products need')} restocking`}
        detail={`At ${store}: ${formatCount(s.orderNow)} now, ${formatCount(s.orderSoon)} soon. About ${formatNaira(s.restockCost.kobo)} at base prices.`}
        to={paths.stockRestock}
        cta="Plan restock"
      />
    );
  }
  return null;
}

function ReceivingActions() {
  const drafts = useGrns({status: 'DRAFT', limit: 20});
  const inTransit = useTransfers({direction: 'in', status: 'IN_TRANSIT', limit: 20});
  const store = useActiveStoreName();
  if (drafts.isPending || inTransit.isPending) return <RowSkeleton />;
  const notes = drafts.data?.pages.flatMap(page => page.data) ?? [];
  const transfers = inTransit.data?.pages.flatMap(page => page.data) ?? [];
  const from = [
    ...new Set(notes.map(note => note.supplierName ?? note.receivedFrom).filter(Boolean)),
  ].slice(0, 2);
  return (
    <>
      {notes.length > 0 ? (
        <ActionRow
          urgency="todo"
          icon={<Truck />}
          title={`${plural(notes.length, 'delivery is', 'deliveries are')} waiting to be posted`}
          detail={`Goods received at ${store}${from.length ? ` from ${from.join(', ')}` : ''}. Stock isn’t available to sell until they’re posted.`}
          to={paths.stockGrns}
          cta="Review deliveries"
        />
      ) : null}
      {transfers.length > 0 ? (
        <ActionRow
          urgency="todo"
          icon={<Truck />}
          title={`${plural(transfers.length, 'transfer is', 'transfers are')} on the way in`}
          detail={`From ${[...new Set(transfers.map(t => t.fromStoreName))].slice(0, 2).join(', ')}. Receive and check them when they arrive.`}
          to={paths.stockTransfers}
          cta="View transfers"
        />
      ) : null}
    </>
  );
}

function SalesActions({scope}: {scope: ReportScope}) {
  const analytics = useCatalogueAnalytics({...scope.range, storeId: scope.storeId});
  if (analytics.isPending) return <RowSkeleton />;
  const decliners = (analytics.data?.decliners ?? []).filter(
    row => row.previousRevenue.kobo > row.revenue.kobo
  );
  const top = decliners[0];
  if (!top) return null;
  const others = decliners.length - 1;
  return (
    <ActionRow
      urgency="review"
      icon={<TrendingDown />}
      title={`${top.displayName} is selling less`}
      detail={`${formatNaira(top.revenue.kobo)} this period, down from ${formatNaira(top.previousRevenue.kobo)}.${others > 0 ? ` ${plural(others, 'other product', 'other products')} also slowed.` : ''}`}
      to={productPath(top.productId, 'analytics')}
      cta="Review"
    />
  );
}

function SeasonActions({season}: {season: SeasonalFoods}) {
  if (season.loading) return <RowSkeleton />;
  const {leaving, coming} = season.summary;
  if (leaving.length + coming.length === 0) return null;
  const names = (leaving.length ? leaving : coming).slice(0, 3).map(food => food.name);
  const parts = [
    leaving.length ? plural(leaving.length, 'food leaves', 'foods leave') + ' season soon' : null,
    coming.length ? plural(coming.length, 'food comes', 'foods come') + ' into season' : null,
  ].filter(Boolean);
  return (
    <ActionRow
      urgency="season"
      icon={<CalendarRange />}
      title={parts.join('; ')}
      detail={`${names.join(', ')}${leaving.length + coming.length > names.length ? ' and more' : ''}. Plan buying and listings ahead of the change.`}
      to={`${paths.marketIntelligence}?insight=${leaving.length ? 'leaving' : 'coming'}`}
      cta="View season"
    />
  );
}

export interface PriorityActionsProps {
  scope: ReportScope;
  season: SeasonalFoods;
}

/**
 * What needs someone today, most urgent first, each with the numbers behind it and a way to act.
 * Built from what the backend reports now (stock, receiving, sales, season); nothing is applied
 * from here.
 */
export function PriorityActions({scope, season}: PriorityActionsProps) {
  const {can} = usePermissions();
  const canStock = can(PERMISSIONS.STOCK.READ);
  const canCatalogue = can(PERMISSIONS.PRODUCTS.READ);
  const canSeason = can(PERMISSIONS.FOODS.READ);
  if (!canStock && !canCatalogue && !canSeason) return null;
  return (
    <section
      aria-labelledby="dashboard-actions-title"
      className="min-w-0 overflow-hidden rounded-lg border border-line bg-surface"
    >
      <header className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
        <h2
          id="dashboard-actions-title"
          className="flex items-center gap-2 text-body font-semibold"
        >
          <Zap aria-hidden className="size-4 text-flame" /> Needs your attention
        </h2>
        {canCatalogue ? (
          <Button asChild variant="ghost" size="sm">
            <Link to={paths.marketIntelligence}>
              All insights <ArrowRight aria-hidden />
            </Link>
          </Button>
        ) : null}
      </header>
      <ul className="peer divide-y divide-line">
        {canStock ? <StockActions /> : null}
        {canStock ? <ReceivingActions /> : null}
        {canCatalogue ? <SalesActions scope={scope} /> : null}
        {canSeason ? <SeasonActions season={season} /> : null}
      </ul>
      <p className="admin-settle flex items-center gap-3 px-4 py-5 text-body-sm text-ink-muted peer-has-[li]:hidden">
        <CircleCheck aria-hidden className="size-5 text-leaf-strong" />
        You’re all caught up. Stock, deliveries and sales look steady.
      </p>
    </section>
  );
}
