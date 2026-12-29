import {ArrowDown, ArrowUp, ArrowUpDown} from 'lucide-react';
import {Link} from 'react-router';

import type {FoodPortfolioSort} from '@pikazz/api';
import type {FoodPortfolioRow} from '@pikazz/models';
import {
  Button,
  Checkbox,
  cn,
  formatNaira,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@pikazz/ui';

import {formatCount, formatQty} from '../../../lib/catalogue/insight-format';
import {coverText, coverTone, FOOD_GROUP_LABEL, seasonText} from '../../../lib/foods/food-labels';
import type {FoodColumnKey, FoodPortfolioState} from '../../../lib/foods/food-portfolio-view';
import {foodPath} from '../../../paths';
import {ChangeText, StockStateBadge} from '../../catalogue/products/products-cells';
import {FoodGlyph, FoodStatusBadge, SetupGaps} from '../food-badges';
import {FoodRowActions} from './food-row-actions';

export interface FoodPortfolioTableProps {
  rows: FoodPortfolioRow[];
  state: FoodPortfolioState;
  hidden: FoodColumnKey[];
  selected: ReadonlySet<string>;
  canManage: boolean;
  onToggle: (id: string) => void;
  onToggleAll: (checked: boolean) => void;
  onSort: (sort: FoodPortfolioSort) => void;
}

interface SortHeadProps {
  label: string;
  sort: FoodPortfolioSort;
  state: FoodPortfolioState;
  onSort: (sort: FoodPortfolioSort) => void;
  className?: string;
}

function SortHead({label, sort, state, onSort, className}: SortHeadProps) {
  const active = state.sort === sort;
  const Icon = !active ? ArrowUpDown : state.dir === 'asc' ? ArrowUp : ArrowDown;
  return (
    <TableHead
      className={className}
      aria-sort={active ? (state.dir === 'asc' ? 'ascending' : 'descending') : 'none'}
    >
      <button
        type="button"
        onClick={() => onSort(sort)}
        className={cn('inline-flex items-center gap-1 hover:text-ink', active && 'text-ink')}
      >
        {label}
        <Icon aria-hidden className="size-3.5" />
      </button>
    </TableHead>
  );
}

const TONE_TEXT = {flame: 'text-flame-strong', palm: 'text-palm-strong'} as const;

/**
 * Dense table, laid out like the products list: row selection, hideable columns, numbers
 * right-aligned, and a View button with a row menu. Sorting is server-side; secondary
 * columns fold away as the table narrows.
 */
export function FoodPortfolioTable({
  rows,
  state,
  hidden,
  selected,
  canManage,
  onToggle,
  onToggleAll,
  onSort,
}: FoodPortfolioTableProps) {
  const show = (key: FoodColumnKey) => !hidden.includes(key);
  const all = rows.length > 0 && rows.every(row => selected.has(row.id));
  const some = rows.some(row => selected.has(row.id));
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-10">
            <Checkbox
              aria-label="Select all on this page"
              checked={all ? true : some ? 'indeterminate' : false}
              onCheckedChange={checked => onToggleAll(checked === true)}
            />
          </TableHead>
          <SortHead label="Food" sort="name" state={state} onSort={onSort} />
          {show('products') ? (
            <SortHead
              label="Products"
              sort="products"
              state={state}
              onSort={onSort}
              className="hidden @2xl:table-cell"
            />
          ) : null}
          {show('revenue') ? (
            <SortHead
              label="Revenue"
              sort="revenue"
              state={state}
              onSort={onSort}
              className="text-right"
            />
          ) : null}
          {show('sold') ? (
            <SortHead
              label="Sold"
              sort="sold"
              state={state}
              onSort={onSort}
              className="hidden text-right @3xl:table-cell"
            />
          ) : null}
          {show('stock') ? (
            <SortHead
              label="Stock"
              sort="stock"
              state={state}
              onSort={onSort}
              className="hidden @xl:table-cell"
            />
          ) : null}
          {show('cover') ? (
            <SortHead
              label="Cover"
              sort="cover"
              state={state}
              onSort={onSort}
              className="hidden text-right @3xl:table-cell"
            />
          ) : null}
          {show('planned') ? (
            <SortHead
              label="Planned"
              sort="demand"
              state={state}
              onSort={onSort}
              className="hidden text-right @4xl:table-cell"
            />
          ) : null}
          {show('madeFrom') ? (
            <TableHead className="hidden @4xl:table-cell">Made from</TableHead>
          ) : null}
          {show('season') ? <TableHead className="hidden @4xl:table-cell">Season</TableHead> : null}
          {show('setup') ? <TableHead className="hidden @2xl:table-cell">Setup</TableHead> : null}
          <TableHead className="text-right">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map(row => {
          const tone = coverTone(row.coverDays);
          return (
            <TableRow key={row.id} data-state={selected.has(row.id) ? 'selected' : undefined}>
              <TableCell>
                <Checkbox
                  aria-label={`Select ${row.name}`}
                  checked={selected.has(row.id)}
                  onCheckedChange={() => onToggle(row.id)}
                />
              </TableCell>
              <TableCell className="min-w-48 max-w-80">
                <div className="flex min-w-0 items-center gap-3">
                  <FoodGlyph group={row.foodGroup} />
                  <div className="min-w-0">
                    <div className="flex min-w-0 items-center gap-2">
                      <Link
                        to={foodPath(row.id)}
                        className="truncate font-semibold text-ink underline-offset-4 hover:underline"
                      >
                        {row.name}
                      </Link>
                      {row.status !== 'ACTIVE' ? <FoodStatusBadge status={row.status} /> : null}
                    </div>
                    <div className="truncate text-body-sm text-ink-muted">
                      {row.localName ? `${row.localName} · ` : ''}
                      {FOOD_GROUP_LABEL[row.foodGroup]}
                    </div>
                  </div>
                </div>
              </TableCell>
              {show('products') ? (
                <TableCell className="hidden @2xl:table-cell">
                  {row.products === 0 ? (
                    <Link
                      to={foodPath(row.id, 'products')}
                      className="text-body-sm font-semibold text-flame-strong underline-offset-4 hover:underline"
                    >
                      None linked
                    </Link>
                  ) : (
                    <div className="text-body-sm">
                      <span className="font-semibold tabular">{row.products}</span>{' '}
                      {row.products === 1 ? 'product' : 'products'}
                      {row.liveProducts < row.products ? (
                        <div className="text-ink-muted tabular">{row.liveProducts} live</div>
                      ) : null}
                    </div>
                  )}
                </TableCell>
              ) : null}
              {show('revenue') ? (
                <TableCell className="text-right tabular">
                  <div>{formatNaira(row.revenue.kobo)}</div>
                  <ChangeText bps={row.revenueChangeBps} />
                </TableCell>
              ) : null}
              {show('sold') ? (
                <TableCell className="hidden text-right tabular whitespace-nowrap @3xl:table-cell">
                  <div>{formatQty(row.qtySold, row.baseUnit)}</div>
                  <div className="text-body-sm text-ink-muted">
                    {formatCount(row.orders)} {row.orders === 1 ? 'order' : 'orders'}
                  </div>
                </TableCell>
              ) : null}
              {show('stock') ? (
                <TableCell className="hidden @xl:table-cell">
                  {row.products === 0 ? (
                    <span className="text-body-sm text-ink-muted">—</span>
                  ) : (
                    <div className="grid justify-items-start gap-1">
                      <StockStateBadge state={row.stockState} />
                      {row.availableQty !== null ? (
                        <span className="text-body-sm text-ink-muted tabular">
                          {formatQty(row.availableQty, row.baseUnit)}
                        </span>
                      ) : null}
                    </div>
                  )}
                </TableCell>
              ) : null}
              {show('cover') ? (
                <TableCell
                  className={cn(
                    'hidden text-right tabular @3xl:table-cell',
                    tone ? `font-semibold ${TONE_TEXT[tone]}` : 'text-ink-muted'
                  )}
                >
                  {coverText(row.coverDays)}
                </TableCell>
              ) : null}
              {show('planned') ? (
                <TableCell className="hidden text-right tabular @4xl:table-cell">
                  {row.plannedHouseholds ? (
                    <>
                      <div>
                        {formatCount(row.plannedHouseholds)}{' '}
                        {row.plannedHouseholds === 1 ? 'household' : 'households'}
                      </div>
                      <div className="text-body-sm text-ink-muted">
                        {formatQty(row.plannedQty, row.baseUnit)}
                      </div>
                    </>
                  ) : (
                    <span className="text-ink-muted">—</span>
                  )}
                </TableCell>
              ) : null}
              {show('madeFrom') ? (
                <TableCell className="hidden @4xl:table-cell text-body-sm">
                  {row.madeFrom ? (
                    <Link
                      to={foodPath(row.madeFrom.id)}
                      className="underline-offset-4 hover:underline"
                    >
                      {row.madeFrom.name}
                    </Link>
                  ) : (
                    <span className="text-ink-muted">—</span>
                  )}
                </TableCell>
              ) : null}
              {show('season') ? (
                <TableCell className="hidden @4xl:table-cell">
                  <div className="flex items-center gap-1.5 text-body-sm">
                    {row.inSeason ? (
                      <span aria-hidden className="size-2 shrink-0 rounded-pill bg-leaf" />
                    ) : null}
                    <span className={row.seasonStatus === 'UNSET' ? 'text-ink-muted' : undefined}>
                      {seasonText(row.seasonStatus, row.seasonMonths)}
                    </span>
                    {row.seasonFollowsSource ? (
                      <span className="text-ink-muted">· as source</span>
                    ) : null}
                    {row.inSeason ? <span className="sr-only">, in season now</span> : null}
                  </div>
                </TableCell>
              ) : null}
              {show('setup') ? (
                <TableCell className="hidden @2xl:table-cell">
                  <SetupGaps
                    foodId={row.id}
                    gaps={row.setupGaps}
                    retired={row.status === 'RETIRED'}
                  />
                </TableCell>
              ) : null}
              <TableCell>
                <div className="flex items-center justify-end gap-1">
                  <Button asChild size="sm" variant="secondary" className="h-8">
                    <Link to={foodPath(row.id)}>View</Link>
                  </Button>
                  <FoodRowActions foodId={row.id} name={row.name} canManage={canManage} />
                </div>
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
