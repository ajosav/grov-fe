import {useEffect, useMemo, useState} from 'react';

import {Package} from 'lucide-react';

import {
  useDebounce,
  useFoods,
  useLinkProductToFood,
  useProductsWithoutFood,
  useUpdateCategory,
} from '@pikazz/hooks';
import {PERMISSIONS, type ProductWithoutFood} from '@pikazz/models';
import {Can, errorMessage, usePermissions} from '@pikazz/shared';
import {
  Alert,
  Button,
  type ColumnDef,
  Combobox,
  ConfirmDialog,
  DataTable,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  EmptyState,
  Field,
} from '@pikazz/ui';

import {FoodFormError} from './food-fields';

const columns: ColumnDef<ProductWithoutFood>[] = [
  {
    accessorKey: 'displayName',
    header: 'Product',
    cell: ({row}) => <span className="font-semibold">{row.original.displayName}</span>,
  },
  {accessorKey: 'categoryName', header: 'Category'},
  {
    id: 'actions',
    header: 'Actions',
    cell: ({row}) => (
      <Can permission={PERMISSIONS.PRODUCTS.MANAGE}>
        <div className="flex flex-wrap gap-2">
          <LinkFoodDialog product={row.original} />
          <ExemptCategory product={row.original} />
        </div>
      </Can>
    ),
  },
];

export function ProductsWithoutFood() {
  const query = useProductsWithoutFood();
  const {hasNextPage, isFetching, isError, fetchNextPage} = query;
  useEffect(() => {
    if (hasNextPage && !isFetching && !isError) void fetchNextPage();
  }, [hasNextPage, isFetching, isError, fetchNextPage]);
  const rows = useMemo(() => query.data?.pages.flatMap(page => page.data) ?? [], [query.data]);
  if (query.isError)
    return (
      <Alert tone="danger" title="Couldn’t load products without a food">
        {errorMessage(query.error)}
        <Button
          variant="outline"
          size="sm"
          onClick={() => void (query.isFetchNextPageError ? fetchNextPage() : query.refetch())}
        >
          Try again
        </Button>
      </Alert>
    );
  return (
    <DataTable
      columns={columns}
      data={rows}
      getRowId={row => row.id}
      caption="Products without a food"
      pageSize={10}
      loading={query.isPending}
      loadingMore={query.isFetchingNextPage}
      empty={
        <EmptyState
          icon={<Package />}
          title="No products to link"
          description="Every active product in a tracked category is linked to a food."
        />
      }
    />
  );
}

function LinkFoodDialog({product}: {product: ProductWithoutFood}) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">Link to a food</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Link {product.displayName}</DialogTitle>
          <DialogDescription>Choose the food this product supplies.</DialogDescription>
        </DialogHeader>
        {open ? <LinkFoodForm product={product} close={() => setOpen(false)} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function LinkFoodForm({product, close}: {product: ProductWithoutFood; close: () => void}) {
  const [search, setSearch] = useState('');
  const [chosen, setChosen] = useState<{value: string; label: string} | undefined>();
  const q = useDebounce(search.trim());
  const filters = useFoods({q: q || undefined});
  const options =
    filters.data?.pages.flatMap(page =>
      page.data.map(food => ({value: food.id, label: food.name}))
    ) ?? [];
  const link = useLinkProductToFood();
  return (
    <>
      <Field label="Food">
        <Combobox
          value={chosen?.value ?? null}
          options={
            chosen && !options.some(option => option.value === chosen.value)
              ? [chosen, ...options]
              : options
          }
          onChange={id => setChosen(options.find(option => option.value === id))}
          onSearch={setSearch}
          loading={filters.isFetching}
          searchPlaceholder="Search by food or local name"
        />
      </Field>
      <FoodFormError error={link.error ?? filters.error} />
      <DialogFooter>
        <Button variant="ghost" onClick={close} disabled={link.isPending}>
          Cancel
        </Button>
        <Button
          disabled={!chosen}
          loading={link.isPending}
          onClick={() => {
            if (chosen)
              link.mutate({foodId: chosen.value, productId: product.id}, {onSuccess: close});
          }}
        >
          Link product
        </Button>
      </DialogFooter>
    </>
  );
}

function ExemptCategory({product}: {product: ProductWithoutFood}) {
  const [open, setOpen] = useState(false);
  const update = useUpdateCategory();
  const {can} = usePermissions();
  if (!can(PERMISSIONS.PRODUCTS.MANAGE)) return null;
  return (
    <>
      <Button variant="ghost" onClick={() => setOpen(true)}>
        Not a food
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title={`Exempt ${product.categoryName}?`}
        description="No product in this category will be asked for a food (packaging, kitchen items and the like). You can turn it back on in the category."
        confirmLabel="Don’t ask for this category"
        loading={update.isPending}
        onConfirm={() =>
          update.mutate(
            {id: product.categoryId, body: {tracksCommodity: false}},
            {onSuccess: () => setOpen(false)}
          )
        }
      >
        <FoodFormError error={update.error} />
      </ConfirmDialog>
    </>
  );
}
