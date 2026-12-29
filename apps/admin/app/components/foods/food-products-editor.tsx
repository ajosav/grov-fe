import {useState} from 'react';

import {ArrowDown, ArrowUp} from 'lucide-react';
import {Link} from 'react-router';

import {useDebounce, useFoodProducts, useProducts, useSetFoodProducts} from '@pikazz/hooks';
import type {FoodProduct} from '@pikazz/models';
import {Button, Combobox, Field, Skeleton} from '@pikazz/ui';

import {productPath} from '../../paths';
import {FoodFormError, FoodSave} from './food-fields';

/** The food's product links in brand order; managers add, remove and reorder them here. */
export function FoodProductLinks({foodId, editable}: {foodId: string; editable: boolean}) {
  const query = useFoodProducts(foodId);
  if (query.isPending) return <Skeleton className="h-10" aria-label="Loading linked products" />;
  if (query.isError) {
    return (
      <div className="grid gap-2">
        <FoodFormError error={query.error} />
        <Button
          variant="outline"
          className="justify-self-start"
          onClick={() => void query.refetch()}
        >
          Try again
        </Button>
      </div>
    );
  }
  if (editable) return <FoodProductsForm foodId={foodId} products={query.data} />;
  return query.data.length ? (
    <ol className="grid list-decimal gap-2 pl-5">
      {query.data.map(product => (
        <li key={product.productId}>
          <Link to={productPath(product.productId)} className="underline-offset-4 hover:underline">
            {product.displayName}
          </Link>
        </li>
      ))}
    </ol>
  ) : (
    <p className="text-body-sm text-ink-muted">No linked products</p>
  );
}

type ProductRow = Pick<FoodProduct, 'productId' | 'displayName' | 'sku'>;
function FoodProductsForm({foodId, products}: {foodId: string; products: FoodProduct[]}) {
  const [draft, setDraft] = useState<ProductRow[] | null>(null);
  const [expected, setExpected] = useState<string[] | undefined>();
  const rows = draft ?? products;
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<string | null>(null);
  const q = useDebounce(search.trim());
  const searchProducts = useProducts({q: q || undefined});
  const results =
    searchProducts.data?.pages
      .flatMap(page => page.data)
      .filter(product => !rows.some(row => row.productId === product.id)) ?? [];
  const save = useSetFoodProducts(foodId);
  const edit = (next: ProductRow[]) => {
    if (draft === null) setExpected(products.map(product => product.productId));
    setDraft(next);
    save.reset();
  };
  const move = (index: number, direction: -1 | 1) => {
    const other = rows[index + direction];
    const row = rows[index];
    if (!other || !row) return;
    const next = [...rows];
    next.splice(index + direction, 1, row);
    next.splice(index, 1, other);
    edit(next);
  };
  return (
    <form
      className="grid gap-4"
      onSubmit={event => {
        event.preventDefault();
        if (draft)
          save.mutate(
            {productIds: draft.map(row => row.productId), expectedProductIds: expected},
            {
              onSuccess: () => {
                setDraft(null);
                setExpected(undefined);
              },
            }
          );
      }}
    >
      {rows.length ? (
        <ol className="grid gap-2">
          {rows.map((row, index) => (
            <li
              key={row.productId}
              className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-line p-3"
            >
              <div>
                <Link
                  to={productPath(row.productId)}
                  className="font-semibold underline-offset-4 hover:underline"
                >
                  {index + 1}. {row.displayName}
                </Link>
                <p className="text-body-sm text-ink-muted">{row.sku}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={index === 0 || save.isPending}
                  aria-label={`Move ${row.displayName} up`}
                  onClick={() => move(index, -1)}
                >
                  <ArrowUp aria-hidden className="size-4" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={index === rows.length - 1 || save.isPending}
                  aria-label={`Move ${row.displayName} down`}
                  onClick={() => move(index, 1)}
                >
                  <ArrowDown aria-hidden className="size-4" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  disabled={save.isPending}
                  onClick={() => edit(rows.filter(product => product.productId !== row.productId))}
                >
                  Unlink
                </Button>
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <p className="text-body-sm text-ink-muted">No linked products</p>
      )}
      {rows.length < 20 ? (
        <div className="flex flex-wrap items-end gap-3">
          <Field label="Link another product" className="min-w-0 flex-1">
            <Combobox
              options={results.map(product => ({
                value: product.id,
                label: product.displayName,
                keywords: [product.sku],
              }))}
              value={selected}
              onChange={setSelected}
              onSearch={setSearch}
              loading={searchProducts.isFetching}
            />
          </Field>
          <Button
            type="button"
            variant="outline"
            disabled={!selected || save.isPending}
            onClick={() => {
              const product = results.find(result => result.id === selected);
              if (product)
                edit([
                  ...rows,
                  {productId: product.id, displayName: product.displayName, sku: product.sku},
                ]);
              setSelected(null);
            }}
          >
            Link product
          </Button>
        </div>
      ) : null}
      {draft ? (
        <div className="grid gap-2">
          <FoodSave
            label="Save links and order"
            saving={save.isPending}
            saved={false}
            error={save.error ?? searchProducts.error}
          />
          <Button
            type="button"
            variant="ghost"
            className="justify-self-start"
            disabled={save.isPending}
            onClick={() => {
              setDraft(null);
              setExpected(undefined);
              save.reset();
            }}
          >
            Discard changes
          </Button>
        </div>
      ) : (
        <>
          <FoodFormError error={searchProducts.error} />
          {save.isSuccess ? (
            <span role="status" className="text-body-sm text-ink-muted">
              Saved
            </span>
          ) : null}
        </>
      )}
    </form>
  );
}
