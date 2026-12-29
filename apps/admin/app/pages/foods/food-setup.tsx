import {Check} from 'lucide-react';
import {Link, useSearchParams} from 'react-router';

import {useFoodPortfolio, useFoodPortfolioSummary} from '@pikazz/hooks';
import {appConfig, type FoodSetupGap, PERMISSIONS} from '@pikazz/models';
import {errorMessage, PageHeader} from '@pikazz/shared';
import {
  Alert,
  Button,
  EmptyState,
  formatNaira,
  Pagination,
  Panel,
  RECORDS_PER_PAGE,
  Segmented,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Skeleton,
  StatRail,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@pikazz/ui';

import {PageFrame, PageRail} from '../../components/common/page-frame';
import {FoodGlyph, FoodStatusBadge, SetupGaps} from '../../components/foods/food-badges';
import {FoodSectionTabs} from '../../components/foods/food-section-tabs';
import {ProductsWithoutFood} from '../../components/foods/products-without-food';
import type {AdminRouteHandle} from '../../lib/access/route-access';
import {formatCount} from '../../lib/catalogue/insight-format';
import {FOOD_GROUP_LABEL, SETUP_GAP, SETUP_GAPS} from '../../lib/foods/food-labels';
import {foodPath} from '../../paths';
import type {Route} from './+types/food-setup';

export const handle = {
  requires: {allOf: [PERMISSIONS.FOODS.READ]},
  fullBleed: true,
} satisfies AdminRouteHandle;
export const meta: Route.MetaFunction = () => [
  {title: `Setup gaps · ${appConfig.brandName} admin`},
];

type Section = 'foods' | 'products';
type GapView = 'all' | FoodSetupGap;

/**
 * The work list that keeps the portfolio healthy: foods that can’t yet drive stock, plans or
 * forecasts (most-sold first, so the gaps that cost most come first), and products no food claims.
 */
export default function FoodSetup() {
  const [params, setParams] = useSearchParams();
  const section: Section = params.get('tab') === 'products' ? 'products' : 'foods';
  const gap = (SETUP_GAPS.find(value => value === params.get('gap')) ?? 'all') as GapView;
  const pageSize = RECORDS_PER_PAGE.find(size => size === Number(params.get('pageSize'))) ?? 10;
  const page = Math.max(1, Number(params.get('page')) || 1);
  const set = (patch: Record<string, string | undefined>) =>
    setParams(
      previous => {
        const next = new URLSearchParams(previous);
        for (const [key, value] of Object.entries(patch)) {
          if (value) next.set(key, value);
          else next.delete(key);
        }
        if (!('page' in patch)) next.delete('page');
        return next;
      },
      {replace: true, preventScrollReset: true}
    );

  const summary = useFoodPortfolioSummary();
  const s = summary.data;
  const gapCount = (view: GapView): number | undefined => {
    if (!s) return undefined;
    const count: Record<GapView, number> = {
      all: s.gaps.needsSetup,
      NO_PRODUCTS: s.withoutProducts,
      SEASON_UNSET: s.gaps.seasonUnset,
      ALLERGENS_UNCHECKED: s.gaps.allergensUnchecked,
      NO_COMMODITY: s.gaps.noCommodity,
      COMMODITY_PENDING: s.gaps.commodityPending,
    };
    return count[view];
  };
  const foodsText = (count: number | undefined) =>
    count === undefined ? undefined : `${formatCount(count)} food${count === 1 ? '' : 's'}`;

  const toggleGap = (view: FoodSetupGap) => set({gap: gap === view ? undefined : view});
  const gapRow = (view: FoodSetupGap, tone: 'flame' | 'palm' | 'sky') => ({
    key: view,
    label: SETUP_GAP[view].label,
    info: SETUP_GAP[view].why,
    tone,
    value: s ? formatCount(gapCount(view) ?? 0) : '—',
    selected: section === 'foods' && gap === view,
    onSelect: () => (section === 'foods' ? toggleGap(view) : set({tab: undefined, gap: view})),
  });

  const rail = (
    <StatRail
      loading={summary.isPending}
      sections={[
        {
          key: 'gaps',
          title: 'Still to set up',
          meta: s ? foodsText(gapCount('all')) : undefined,
          rows: [
            gapRow('NO_PRODUCTS', 'flame'),
            gapRow('SEASON_UNSET', 'palm'),
            gapRow('ALLERGENS_UNCHECKED', 'palm'),
            gapRow('NO_COMMODITY', 'sky'),
            gapRow('COMMODITY_PENDING', 'sky'),
          ],
          note: 'A food is ready once it has products, a season, confirmed allergens and an approved market profile.',
        },
        {
          key: 'products',
          cards: [
            {
              title: 'Products',
              rows: [
                {
                  key: 'unlinked',
                  label: 'Published, no food',
                  info: 'Their sales and stock don’t count towards any food until they are linked.',
                  value: s ? formatCount(s.unlinkedProducts) : '—',
                  selected: section === 'products',
                  onSelect: () => set({tab: section === 'products' ? undefined : 'products'}),
                },
              ],
            },
          ],
        },
      ]}
    />
  );

  return (
    <PageFrame
      header={
        <PageHeader
          title="Setup gaps"
          description="Foods that can’t yet drive stock, plans or forecasts, and products no food claims. Most-sold first, so the gaps that cost most come first."
        />
      }
      tabs={<FoodSectionTabs />}
    >
      <PageRail>{rail}</PageRail>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Segmented<Section>
          label="Show"
          value={section}
          onChange={next => set({tab: next === 'foods' ? undefined : next, gap: undefined})}
          options={[
            {value: 'foods', label: 'Foods to finish'},
            {value: 'products', label: 'Products without a food'},
          ]}
        />
        {section === 'foods' ? (
          <Select
            value={gap}
            onValueChange={value => set({gap: value === 'all' ? undefined : value})}
          >
            <SelectTrigger aria-label="Setup gap" className="h-9 w-64">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">
                Every gap{s ? ` (${formatCount(gapCount('all') ?? 0)})` : ''}
              </SelectItem>
              {SETUP_GAPS.map(view => (
                <SelectItem key={view} value={view}>
                  {SETUP_GAP[view].label}
                  {s ? ` (${formatCount(gapCount(view) ?? 0)})` : ''}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : null}
      </div>

      {section === 'products' ? (
        <Panel
          title="Products without a food"
          description="Link each to the food it is, so its sales and stock count towards that food. Mark a category as not food (bags, kitchen items) to stop asking."
          flush
        >
          <ProductsWithoutFood />
        </Panel>
      ) : (
        <div className="grid gap-3">
          {gap !== 'all' ? (
            <p className="text-body-sm text-ink-muted">{SETUP_GAP[gap].why}</p>
          ) : null}
          <FoodsToFinish
            pageSize={pageSize}
            onPageSize={size => set({pageSize: size === 10 ? undefined : String(size)})}
            gap={gap}
            page={page}
            onPage={next => set({page: String(next)})}
          />
        </div>
      )}
    </PageFrame>
  );
}

function FoodsToFinish({
  gap,
  page,
  onPage,
  pageSize,
  onPageSize,
}: {
  gap: GapView;
  page: number;
  pageSize: number;
  onPageSize: (size: number) => void;
  onPage: (page: number) => void;
}) {
  const query = useFoodPortfolio({
    ...(gap === 'all' ? {needsSetup: true} : {gap}),
    sort: 'revenue',
    dir: 'desc',
    page,
    pageSize,
  });
  const rows = query.data?.items ?? [];
  const total = query.data?.total ?? 0;
  return (
    <section
      aria-label="Foods to finish"
      className="@container min-w-0 overflow-clip rounded-lg border border-line bg-surface"
    >
      {query.isPending ? (
        <div className="grid gap-2 p-4">
          {Array.from({length: 5}, (_, i) => (
            <Skeleton key={i} className="h-12" />
          ))}
        </div>
      ) : query.isError ? (
        <Alert tone="danger" title="Couldn’t load foods" className="m-4">
          <div className="flex flex-wrap items-center gap-3">
            {errorMessage(query.error)}
            <Button variant="outline" size="sm" onClick={() => void query.refetch()}>
              Try again
            </Button>
          </div>
        </Alert>
      ) : rows.length === 0 ? (
        <div className="p-4">
          <EmptyState
            icon={<Check />}
            title={gap === 'all' ? 'Every food is set up' : 'Nothing left here'}
            description={
              gap === 'all'
                ? 'Every active and candidate food has products, a season, confirmed allergens and an approved market profile.'
                : 'No food has this gap.'
            }
          />
        </div>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Food</TableHead>
              <TableHead>Still to do</TableHead>
              <TableHead className="hidden text-right @2xl:table-cell">Revenue</TableHead>
              <TableHead className="hidden text-right @3xl:table-cell">Planned</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map(row => (
              <TableRow key={row.id}>
                <TableCell>
                  <div className="flex min-w-0 items-center gap-3">
                    <FoodGlyph group={row.foodGroup} className="size-9" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <Link
                          to={foodPath(row.id)}
                          className="truncate font-semibold underline-offset-4 hover:underline"
                        >
                          {row.name}
                        </Link>
                        {row.status !== 'ACTIVE' ? <FoodStatusBadge status={row.status} /> : null}
                      </div>
                      <div className="truncate text-body-sm text-ink-muted">
                        {FOOD_GROUP_LABEL[row.foodGroup]}
                      </div>
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <SetupGaps foodId={row.id} gaps={row.setupGaps} />
                </TableCell>
                <TableCell className="hidden text-right tabular @2xl:table-cell">
                  {formatNaira(row.revenue.kobo)}
                </TableCell>
                <TableCell className="hidden text-right tabular @3xl:table-cell">
                  {row.plannedHouseholds ? `${formatCount(row.plannedHouseholds)} households` : '—'}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      {total > 0 ? (
        <div className="border-t border-line px-4 py-3">
          <Pagination
            loadingLabel={
              query.isFetching && query.isPlaceholderData ? `Loading page ${page}…` : undefined
            }
            page={page}
            pageCount={Math.ceil(total / pageSize)}
            total={total}
            pageSize={pageSize}
            onPageSizeChange={onPageSize}
            onPageChange={onPage}
          />
        </div>
      ) : null}
    </section>
  );
}
