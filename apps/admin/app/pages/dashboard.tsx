import {useMe} from '@pikazz/hooks';
import {appConfig, PERMISSIONS} from '@pikazz/models';
import {usePermissions} from '@pikazz/shared';

import {ScopeControls} from '../components/common/scope-controls';
import {useReportScope} from '../components/common/use-report-scope';
import {DashboardHero} from '../components/dashboard/dashboard-hero';
import {InventoryHealthCard} from '../components/dashboard/inventory-health-card';
import {KpiTiles} from '../components/dashboard/kpi-tiles';
import {PriorityActions} from '../components/dashboard/priority-actions';
import {SalesTrend} from '../components/dashboard/sales-trend';
import {SeasonPulseCard} from '../components/dashboard/season-pulse-card';
import {TopProducts} from '../components/dashboard/top-products';
import {useSeasonalFoods} from '../components/intelligence/use-seasonal-foods';
import type {Route} from './+types/dashboard';

export const meta: Route.MetaFunction = () => [{title: `Dashboard · ${appConfig.brandName} admin`}];

/**
 * The landing page, read top to bottom: what needs someone today, the key numbers, how sales are
 * moving, then best sellers, stock health and the season. Each block summarises a page: the full
 * figures live in Analytics and reports, the season and suggestions in Market intelligence.
 * The assistant lives in the shell's "Ask AI" panel.
 */
export default function Dashboard() {
  const {data: me} = useMe();
  const {can} = usePermissions();
  const scope = useReportScope();
  const canCatalogue = can(PERMISSIONS.PRODUCTS.READ);
  const canStock = can(PERMISSIONS.STOCK.READ);
  const canSeason = can(PERMISSIONS.FOODS.READ);
  const season = useSeasonalFoods(canSeason);
  const stores = me?.access.admin?.stores;
  const coverage =
    stores === undefined
      ? undefined
      : stores === 'ALL'
        ? 'All stores'
        : `${stores.length} ${stores.length === 1 ? 'store' : 'stores'}`;
  const bottom = [canCatalogue, canStock, canSeason].filter(Boolean).length;

  return (
    <div className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)] gap-6">
      <DashboardHero
        firstName={me?.firstName}
        scope={coverage}
        actions={
          canCatalogue || can(PERMISSIONS.ORDERS.READ) ? <ScopeControls scope={scope} /> : null
        }
      />
      <PriorityActions scope={scope} season={season} />
      <KpiTiles scope={scope} />
      {canCatalogue ? <SalesTrend scope={scope} /> : null}
      {bottom > 0 ? (
        <div
          className={
            bottom === 1
              ? 'grid gap-4'
              : bottom === 2
                ? 'grid gap-4 lg:grid-cols-2'
                : 'grid gap-4 lg:grid-cols-2 xl:grid-cols-3'
          }
        >
          {canCatalogue ? <TopProducts scope={scope} /> : null}
          {canStock ? <InventoryHealthCard /> : null}
          {canSeason ? (
            <SeasonPulseCard
              className={bottom === 3 ? 'lg:col-span-2 xl:col-span-1' : undefined}
              season={season}
            />
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
