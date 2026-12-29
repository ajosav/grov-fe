import {Package, Plus} from 'lucide-react';
import {Link} from 'react-router';

import {useFileUrls} from '@pikazz/hooks';
import {PERMISSIONS} from '@pikazz/models';
import {usePermissions} from '@pikazz/shared';
import {
  Badge,
  Button,
  EmptyState,
  formatNaira,
  Panel,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@pikazz/ui';

import {formatBps, formatCount, formatQty} from '../../../lib/catalogue/insight-format';
import {paths, productPath} from '../../../paths';
import {ActiveBadge} from '../../catalogue/category-badges';
import {ProductThumb} from '../../catalogue/product-thumb';
import {ChangeText, StockStateBadge} from '../../catalogue/products/products-cells';
import {FoodProductLinks} from '../food-products-editor';
import {FoodReportError, type FoodReportProps, FoodReportToolbar} from './food-report';

function priceText(min: {kobo: number} | null, max: {kobo: number} | null) {
  if (!min) return '—';
  return max && max.kobo !== min.kobo ? `from ${formatNaira(min.kobo)}` : formatNaira(min.kobo);
}

/** Every product that supplies the food, with how each sells and stocks, then the links themselves. */
export function FoodProductsTab({food, report, ...toolbar}: FoodReportProps) {
  const {can} = usePermissions();
  const canLink = can(PERMISSIONS.PRODUCTS.MANAGE);
  const data = report.data;
  const products = data?.products ?? [];
  const covers = useFileUrls(products.flatMap(p => (p.coverImagePath ? [p.coverImagePath] : [])));
  const newProduct = `${paths.newProduct}?foodId=${encodeURIComponent(food.id)}`;

  return (
    <div className="grid gap-4">
      <FoodReportToolbar title="Products supplying this food" data={data} {...toolbar} />
      {report.isError ? (
        <FoodReportError error={report.error} onRetry={() => void report.refetch()} />
      ) : !data ? (
        <Skeleton className="h-48" />
      ) : products.length === 0 ? (
        <div className="rounded-lg border border-line bg-surface p-4">
          <EmptyState
            icon={<Package />}
            title="No products supply this food"
            description="Link the products on the shelf that are this food, or add a new one. Until then it can’t be sold, stocked or put in a basket."
            action={
              canLink ? (
                <Button asChild>
                  <Link to={newProduct} state={{food}}>
                    <Plus aria-hidden /> Add a product for it
                  </Link>
                </Button>
              ) : undefined
            }
          />
        </div>
      ) : (
        <div className="@container min-w-0 overflow-clip rounded-lg border border-line bg-surface">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-10 text-right">#</TableHead>
                <TableHead>Product</TableHead>
                <TableHead className="hidden @3xl:table-cell">Status</TableHead>
                <TableHead className="hidden text-right @2xl:table-cell">Price</TableHead>
                <TableHead className="hidden @3xl:table-cell">Stock</TableHead>
                <TableHead className="hidden text-right @4xl:table-cell">Sold</TableHead>
                <TableHead className="text-right">Revenue</TableHead>
                <TableHead className="hidden text-right @xl:table-cell">Share</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {products.map(product => (
                <TableRow key={product.productId}>
                  <TableCell className="text-right text-ink-muted tabular">
                    {product.rank}
                  </TableCell>
                  <TableCell>
                    <div className="flex min-w-0 items-center gap-3">
                      <ProductThumb
                        url={
                          product.coverImagePath
                            ? covers.data?.get(product.coverImagePath)
                            : undefined
                        }
                        name={product.displayName}
                      />
                      <div className="min-w-0">
                        <Link
                          to={productPath(product.productId)}
                          className="block truncate font-semibold underline-offset-4 hover:underline"
                        >
                          {product.displayName}
                        </Link>
                        <div className="truncate text-body-sm text-ink-muted">
                          {product.brand ? `${product.brand} · ` : ''}
                          {product.sku}
                          {product.defaultSizeLabel ? ` · ${product.defaultSizeLabel}` : ''}
                        </div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="hidden @3xl:table-cell">
                    <ActiveBadge active={product.active} draft={product.draft} />
                  </TableCell>
                  <TableCell className="hidden text-right tabular @2xl:table-cell">
                    {priceText(product.priceMin, product.priceMax)}
                    {product.marginBps !== null ? (
                      <div className="text-body-sm text-ink-muted">
                        {formatBps(product.marginBps)} margin
                      </div>
                    ) : null}
                  </TableCell>
                  <TableCell className="hidden @3xl:table-cell">
                    <div className="grid justify-items-start gap-1">
                      <StockStateBadge state={product.stockState} />
                      {product.availableQty !== null ? (
                        <span className="text-body-sm text-ink-muted tabular">
                          {formatQty(product.availableQty, product.baseUnit)}
                        </span>
                      ) : null}
                    </div>
                  </TableCell>
                  <TableCell className="hidden text-right @4xl:table-cell">
                    <div className="tabular">{formatQty(product.qtySold, product.baseUnit)}</div>
                    <div className="text-body-sm text-ink-muted tabular">
                      {formatCount(product.orders)} orders
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="font-semibold tabular">{formatNaira(product.revenue.kobo)}</div>
                    <ChangeText bps={product.revenueChangeBps} />
                  </TableCell>
                  <TableCell className="hidden text-right tabular @xl:table-cell">
                    {product.shareBps === null ? '—' : formatBps(product.shareBps, 0)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {products.some(p => p.baseUnit !== food.baseUnit) ? (
            <p className="border-t border-line px-4 py-2 text-body-sm text-ink-muted">
              <Badge tone="palm">Note</Badge> Some products are counted in another unit, so their
              quantities aren’t added to this food’s totals.
            </p>
          ) : null}
        </div>
      )}

      {can(PERMISSIONS.PRODUCTS.READ) ? (
        <Panel
          title="Links and brand preference"
          description="The order is the brand preference: plans and baskets reach for the first product in stock, then the next."
          actions={
            canLink && products.length > 0 ? (
              <Button variant="outline" size="sm" asChild>
                <Link to={newProduct} state={{food}}>
                  <Plus aria-hidden /> New product
                </Link>
              </Button>
            ) : undefined
          }
        >
          <FoodProductLinks foodId={food.id} editable={canLink} />
        </Panel>
      ) : null}
    </div>
  );
}
