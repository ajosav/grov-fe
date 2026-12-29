import {useCallback, useEffect, useMemo, useState} from 'react';

import {Download, Leaf, Plus} from 'lucide-react';
import {Link, useSearchParams} from 'react-router';

import {
  useDebounce,
  useExportFoodPortfolio,
  useFoodPortfolio,
  useFoodPortfolioSummary,
  useMyStores,
} from '@pikazz/hooks';
import {appConfig, PERMISSIONS} from '@pikazz/models';
import type {FoodPortfolioRow} from '@pikazz/models';
import {Can, errorMessage, PageHeader, usePermissions} from '@pikazz/shared';
import {Alert, Badge, Button, EmptyState, Pagination, Skeleton, toast} from '@pikazz/ui';

import {ProductsSelectionBar} from '../../components/catalogue/products/products-selection-bar';
import {PageFrame, PageRail} from '../../components/common/page-frame';
import {FoodSectionTabs} from '../../components/foods/food-section-tabs';
import {FoodPortfolioFilterBar} from '../../components/foods/portfolio/food-portfolio-filter-bar';
import {FoodPortfolioRail} from '../../components/foods/portfolio/food-portfolio-rail';
import {FoodPortfolioTable} from '../../components/foods/portfolio/food-portfolio-table';
import type {AdminRouteHandle} from '../../lib/access/route-access';
import {downloadText, toCsv} from '../../lib/catalogue/csv';
import {formatCount, periodParams} from '../../lib/catalogue/insight-format';
import {FOOD_GROUP_LABEL} from '../../lib/foods/food-labels';
import {
  activeFilterCount,
  DEFAULT_HIDDEN_FOOD_COLUMNS,
  FOOD_LENS_LABEL,
  type FoodColumnKey,
  foodPortfolioParams,
  type FoodPortfolioState,
  readFoodPortfolio,
  writeFoodPortfolio,
} from '../../lib/foods/food-portfolio-view';
import {paths} from '../../paths';
import type {Route} from './+types/foods';

export const handle = {
  requires: {allOf: [PERMISSIONS.FOODS.READ]},
  fullBleed: true,
} satisfies AdminRouteHandle;
export const meta: Route.MetaFunction = () => [{title: `All foods · ${appConfig.brandName} admin`}];

function exportRows(rows: FoodPortfolioRow[]) {
  const csv = toCsv([
    [
      'Food',
      'Local name',
      'Group',
      'Status',
      'Products',
      'Live products',
      'Revenue (NGN)',
      'Revenue change %',
      'Sold',
      'Unit',
      'Orders',
      'Stock',
      'Available',
      'Cover (days)',
      'Planned households',
      'Planned quantity',
      'In season',
      'Setup gaps',
    ],
    ...rows.map(row => [
      row.name,
      row.localName,
      FOOD_GROUP_LABEL[row.foodGroup],
      row.status,
      row.products,
      row.liveProducts,
      row.revenue.kobo / 100,
      row.revenueChangeBps === null ? null : row.revenueChangeBps / 100,
      row.qtySold,
      row.baseUnit,
      row.orders,
      row.stockState,
      row.availableQty,
      row.coverDays,
      row.plannedHouseholds,
      row.plannedQty,
      row.inSeason ? 'Yes' : 'No',
      row.setupGaps.join('; '),
    ]),
  ]);
  downloadText(csv, `foods-${new Date().toISOString().slice(0, 10)}.csv`);
}

/**
 * The food portfolio: everything we sell starts as a food, so this is where ops see what each
 * one earns, how long its stock lasts, what households plan to buy and what is still missing.
 */
export default function Foods() {
  const [params, setParams] = useSearchParams();
  const state = useMemo(() => readFoodPortfolio(params), [params]);
  const update = useCallback(
    (patch: Partial<FoodPortfolioState>) =>
      setParams(previous => writeFoodPortfolio(previous, patch), {
        replace: true,
        preventScrollReset: true,
      }),
    [setParams]
  );

  // Typing updates the box at once and the URL (and so the request) after a pause.
  const [text, setText] = useState(state.q);
  const q = useDebounce(text.trim(), 300);
  useEffect(() => {
    if (q !== state.q.trim()) update({q});
  }, [q, state.q, update]);

  const {can} = usePermissions();
  const canManage = can(PERMISSIONS.FOODS.MANAGE);
  const [hidden, setHidden] = useState<FoodColumnKey[]>(DEFAULT_HIDDEN_FOOD_COLUMNS);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const exporter = useExportFoodPortfolio();

  const scope = {storeId: state.storeId, ...periodParams(state.period)};
  const summary = useFoodPortfolioSummary(scope);
  const portfolio = useFoodPortfolio(foodPortfolioParams(state));
  const stores = useMyStores();
  const rows = portfolio.data?.items ?? [];
  const total = portfolio.data?.total ?? 0;
  const s = summary.data;
  // A new filter or page shows other foods: start the selection again.
  const listKey = JSON.stringify(foodPortfolioParams(state));
  useEffect(() => setSelected(new Set()), [listKey]);
  const selectedRows = rows.filter(row => selected.has(row.id));
  const toggle = (id: string) =>
    setSelected(current => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const toggleAll = (checked: boolean) =>
    setSelected(checked ? new Set(rows.map(row => row.id)) : new Set());

  const filtered = Boolean(state.q || state.lens !== 'all' || activeFilterCount(state));

  return (
    <PageFrame
      header={
        <PageHeader
          title="All foods"
          description={`Every food ${appConfig.brandName} sells, the products that supply it, and how it sells, stocks and plans.`}
          actions={
            <>
              <Button
                variant="outline"
                size="sm"
                loading={exporter.isPending}
                onClick={() =>
                  exporter.mutate(foodPortfolioParams(state), {
                    onSuccess: all => {
                      exportRows(all);
                      toast.success(`Exported ${all.length} foods`);
                    },
                    onError: error => toast.error(errorMessage(error)),
                  })
                }
              >
                <Download aria-hidden /> Export
              </Button>
              <Can permission={PERMISSIONS.FOODS.MANAGE}>
                <Button size="sm" asChild>
                  <Link to={paths.newFood}>
                    <Plus aria-hidden /> New food
                  </Link>
                </Button>
              </Can>
            </>
          }
        />
      }
      tabs={<FoodSectionTabs />}
    >
      <PageRail>
        <FoodPortfolioRail
          summary={s}
          loading={summary.isPending}
          lens={state.lens}
          onLens={lens => update({lens})}
        />
      </PageRail>
      {summary.isError ? (
        <Alert tone="danger" title="Couldn’t load the food summary" className="mb-4">
          <div className="flex flex-wrap items-center gap-3">
            {errorMessage(summary.error)}
            <Button variant="outline" size="sm" onClick={() => void summary.refetch()}>
              Try again
            </Button>
          </div>
        </Alert>
      ) : null}
      <section
        aria-labelledby="foods-list"
        className="@container min-w-0 overflow-clip rounded-lg border border-line bg-surface"
      >
        <header className="flex items-center gap-2 px-4 pt-4">
          <h2 id="foods-list" className="text-body font-semibold">
            {FOOD_LENS_LABEL[state.lens]}
          </h2>
          <Badge>{portfolio.data ? formatCount(total) : '…'}</Badge>
        </header>
        <FoodPortfolioFilterBar
          text={text}
          onTextChange={setText}
          state={state}
          onChange={update}
          stores={stores.data?.stores}
          hidden={hidden}
          onHidden={setHidden}
        />
        {portfolio.isPending ? (
          <div className="grid gap-2 p-4" aria-label="Loading foods">
            {Array.from({length: 6}, (_, i) => (
              <Skeleton key={i} className="h-14" />
            ))}
          </div>
        ) : portfolio.isError ? (
          <Alert tone="danger" title="Couldn’t load foods" className="m-4">
            <div className="flex flex-wrap items-center gap-3">
              {errorMessage(portfolio.error)}
              <Button variant="outline" size="sm" onClick={() => void portfolio.refetch()}>
                Try again
              </Button>
            </div>
          </Alert>
        ) : rows.length === 0 ? (
          <div className="p-4">
            {filtered ? (
              <EmptyState
                icon={<Leaf />}
                title="No foods match"
                description="Try another view, search or filter."
                action={
                  <Button
                    variant="outline"
                    onClick={() => {
                      setText('');
                      setParams(
                        previous => {
                          const next = new URLSearchParams();
                          for (const key of ['period', 'from', 'to', 'storeId']) {
                            const value = previous.get(key);
                            if (value) next.set(key, value);
                          }
                          return next;
                        },
                        {replace: true}
                      );
                    }}
                  >
                    Clear view and filters
                  </Button>
                }
              />
            ) : (
              <EmptyState
                icon={<Leaf />}
                title="No foods yet"
                description="Add the first food: its name, group and the unit it is counted in. Then link the products that supply it."
                action={
                  <Can permission={PERMISSIONS.FOODS.MANAGE}>
                    <Button asChild>
                      <Link to={paths.newFood}>
                        <Plus aria-hidden /> New food
                      </Link>
                    </Button>
                  </Can>
                }
              />
            )}
          </div>
        ) : (
          <>
            <ProductsSelectionBar
              noun="foods"
              count={selectedRows.length}
              pageCount={rows.length}
              showSelectAll={false}
              canManage={false}
              busy={false}
              onToggleAll={toggleAll}
              onPublish={() => undefined}
              onUnpublish={() => undefined}
              onExport={() => exportRows(selectedRows)}
              onClear={() => setSelected(new Set())}
            />
            <div
              className={portfolio.isPlaceholderData ? 'opacity-60 transition-opacity' : undefined}
            >
              <FoodPortfolioTable
                rows={rows}
                state={state}
                hidden={hidden}
                selected={selected}
                canManage={canManage}
                onToggle={toggle}
                onToggleAll={toggleAll}
                onSort={sort =>
                  update({
                    sort,
                    dir:
                      state.sort === sort
                        ? state.dir === 'desc'
                          ? 'asc'
                          : 'desc'
                        : sort === 'name'
                          ? 'asc'
                          : 'desc',
                  })
                }
              />
            </div>
          </>
        )}

        {total > 0 ? (
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 border-t border-line px-4 py-3">
            <Pagination
              loadingLabel={
                portfolio.isFetching && portfolio.isPlaceholderData
                  ? `Loading page ${state.page}…`
                  : undefined
              }
              page={state.page}
              pageCount={Math.ceil(total / state.pageSize)}
              total={total}
              pageSize={state.pageSize}
              onPageChange={page => update({page})}
              className="min-w-0 flex-1 basis-80"
            />
          </div>
        ) : null}
      </section>
    </PageFrame>
  );
}
