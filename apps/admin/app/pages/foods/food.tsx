import {type ReactNode, useCallback} from 'react';

import {ArrowLeft, Leaf} from 'lucide-react';
import {Link, useParams, useSearchParams} from 'react-router';

import {isApiError} from '@pikazz/api';
import {useFood, useFoodCommodity, useFoodPerformance, useMyStores} from '@pikazz/hooks';
import {appConfig, ErrorCode, type FoodDetail, PERMISSIONS} from '@pikazz/models';
import {errorMessage, usePermissions} from '@pikazz/shared';
import {Alert, Button, Card, EmptyState, Skeleton, Tabs, TabsContent} from '@pikazz/ui';

import {ProductTabNav} from '../../components/catalogue/product/product-tab-nav';
import {PageFrame} from '../../components/common/page-frame';
import {
  DETAIL_SECTIONS,
  type DetailSection,
  FoodDetailsTab,
} from '../../components/foods/workspace/food-details-tab';
import {FoodForecastingTab} from '../../components/foods/workspace/food-forecasting-tab';
import {FoodMealsTab} from '../../components/foods/workspace/food-meals-tab';
import {FoodOverviewTab} from '../../components/foods/workspace/food-overview-tab';
import {FoodProductsTab} from '../../components/foods/workspace/food-products-tab';
import {FoodStockTab} from '../../components/foods/workspace/food-stock-tab';
import {FoodWorkspaceHeader} from '../../components/foods/workspace/food-workspace-header';
import type {AdminRouteHandle} from '../../lib/access/route-access';
import {
  periodParams,
  type PeriodValue,
  readPeriod,
  writePeriod,
} from '../../lib/catalogue/insight-format';
import {foodSetupGaps} from '../../lib/foods/food-setup';
import {paths} from '../../paths';
import type {Route} from './+types/food';

export const handle = {
  requires: {allOf: [PERMISSIONS.FOODS.READ]},
  fullBleed: true,
} satisfies AdminRouteHandle;

export const meta: Route.MetaFunction = () => [{title: `Food · ${appConfig.brandName} admin`}];

const TABS = ['overview', 'products', 'stock', 'forecasting', 'details', 'meals'] as const;
type Tab = (typeof TABS)[number];
const TAB_LABEL: Record<Tab, string> = {
  overview: 'Overview',
  products: 'Products',
  stock: 'Stock and supply',
  forecasting: 'Forecasting',
  details: 'Details',
  meals: 'Meals',
};

/** The month in Lagos, where the business runs (seasons are Lagos months). */
function lagosMonth(): number {
  return Number(
    new Intl.DateTimeFormat('en-GB', {month: 'numeric', timeZone: 'Africa/Lagos'}).format(
      new Date()
    )
  );
}

function Padded({children}: {children: ReactNode}) {
  return <div className="px-4 py-6 sm:px-6 lg:px-10 lg:py-8">{children}</div>;
}

export default function FoodPage() {
  const {foodId = ''} = useParams();
  const food = useFood(foodId);
  const back = (
    <Link
      to={paths.foods}
      className="mb-3 inline-flex items-center gap-1 text-body-sm text-ink-muted hover:text-ink"
    >
      <ArrowLeft aria-hidden className="size-4" /> Foods
    </Link>
  );

  if (food.isPending) {
    return (
      <Padded>
        {back}
        <Skeleton className="mb-5 h-40" aria-label="Loading food" />
        <Skeleton className="h-96" />
      </Padded>
    );
  }
  if (food.isError) {
    const code = isApiError(food.error) ? food.error.code : undefined;
    if (code === 'FOOD_NOT_FOUND' || code === ErrorCode.NOT_FOUND) {
      return (
        <Padded>
          {back}
          <Card>
            <EmptyState
              icon={<Leaf />}
              title="Food not found"
              description="It may have been removed, or the link is wrong."
              action={
                <Button asChild variant="outline">
                  <Link to={paths.foods}>All foods</Link>
                </Button>
              }
            />
          </Card>
        </Padded>
      );
    }
    return (
      <Padded>
        {back}
        <Alert tone="danger" title="Couldn’t load this food">
          <div className="flex flex-wrap items-center gap-3">
            {errorMessage(food.error)}
            <Button variant="outline" size="sm" onClick={() => void food.refetch()}>
              Try again
            </Button>
          </div>
        </Alert>
      </Padded>
    );
  }
  return <FoodWorkspace key={food.data.id} food={food.data} back={back} />;
}

/**
 * One identity banner over every tab. Reports share the period and location in the URL, so moving
 * between Overview, Products and Stock keeps the same window.
 */
function FoodWorkspace({food, back}: {food: FoodDetail; back: ReactNode}) {
  const [params, setParams] = useSearchParams();
  const tab: Tab = TABS.includes(params.get('tab') as Tab)
    ? (params.get('tab') as Tab)
    : 'overview';
  const section = DETAIL_SECTIONS.find(value => value === params.get('section')) as
    DetailSection | undefined;
  const period = readPeriod(params);
  const storeId = params.get('storeId') ?? undefined;
  const {can} = usePermissions();

  const setParam = useCallback(
    (patch: (next: URLSearchParams) => void) =>
      setParams(
        previous => {
          const next = new URLSearchParams(previous);
          patch(next);
          return next;
        },
        {replace: true, preventScrollReset: true}
      ),
    [setParams]
  );
  const goTo = (next: string, nextSection?: string) =>
    setParam(p => {
      if (next === 'overview') p.delete('tab');
      else p.set('tab', next);
      if (nextSection) p.set('section', nextSection);
      else p.delete('section');
    });

  const report = useFoodPerformance(food.id, {storeId, ...periodParams(period)});
  const commodity = useFoodCommodity(food.id);
  const stores = useMyStores();
  const month = lagosMonth();
  const inSeason =
    food.effectiveSeasonStatus === 'UNSET'
      ? null
      : food.effectiveSeasonStatus === 'ALL_YEAR' ||
        (food.effectiveSeasonMonths ?? []).includes(month);
  const gapsKnown = Boolean(report.data && commodity.data);
  const gaps = gapsKnown
    ? foodSetupGaps({
        status: food.status,
        productCount: report.data?.products.length ?? 0,
        seasonStatus: food.effectiveSeasonStatus,
        allergensChecked: food.allergensChecked,
        commodityStatus: commodity.data?.profile?.status ?? null,
      })
    : [];

  const shared = {
    food,
    report,
    period,
    onPeriod: (value: PeriodValue) => setParam(p => writePeriod(p, value)),
    storeId,
    onStore: (value: string | undefined) =>
      setParam(p => (value ? p.set('storeId', value) : p.delete('storeId'))),
    stores: stores.data?.stores,
  };

  return (
    <Tabs value={tab} onValueChange={value => goTo(value)} className="flex flex-1 flex-col">
      <PageFrame
        contain
        tabs={
          <ProductTabNav
            label="Food sections"
            tabs={TABS.map(value => ({
              value,
              label:
                value === 'products' && report.data
                  ? `Products (${report.data.products.length})`
                  : value === 'meals'
                    ? `Meals (${food.mealsUsing.length})`
                    : TAB_LABEL[value],
            }))}
          />
        }
        header={
          <div className="pb-4">
            {back}
            <FoodWorkspaceHeader
              food={food}
              profile={commodity.data ? commodity.data.profile : undefined}
              inSeason={inSeason}
              gaps={gaps}
              gapsKnown={gapsKnown}
              onTab={goTo}
            />
          </div>
        }
      >
        <div className="@container min-w-0">
          <TabsContent value="overview">
            <FoodOverviewTab {...shared} onTab={goTo} />
          </TabsContent>
          <TabsContent value="products">
            <FoodProductsTab {...shared} />
          </TabsContent>
          <TabsContent value="stock">
            <FoodStockTab {...shared} />
          </TabsContent>
          <TabsContent value="forecasting">
            <FoodForecastingTab {...shared} month={month} onTab={goTo} />
          </TabsContent>
          <TabsContent value="details">
            <FoodDetailsTab
              food={food}
              editable={can(PERMISSIONS.FOODS.MANAGE)}
              section={section}
            />
          </TabsContent>
          <TabsContent value="meals">
            <FoodMealsTab food={food} />
          </TabsContent>
        </div>
      </PageFrame>
    </Tabs>
  );
}
