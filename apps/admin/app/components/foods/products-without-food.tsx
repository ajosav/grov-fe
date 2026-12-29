import {useState} from 'react';

import {Package} from 'lucide-react';

import {
  useDebounce,
  useFoods,
  useLinkProductToFood,
  useProductsWithoutFood,
  useUpdateCategory,
} from '@pikazz/hooks';
import {PERMISSIONS, type ProductWithoutFood} from '@pikazz/models';
import {Can, usePermissions} from '@pikazz/shared';
import {
  Button,
  Combobox,
  ConfirmDialog,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  Field,
} from '@pikazz/ui';

import {ListSection} from '../inventory/list-section';
import {FoodFormError} from './food-fields';

/** Published products in tracked categories that no food claims yet, with a link action each. */
export function ProductsWithoutFood() {
  const query = useProductsWithoutFood();
  const rows = query.data?.pages.flatMap(page => page.data) ?? [];
  return (
    <div className="grid gap-2">
      <ListSection
        label="Products without a food"
        query={query}
        count={rows.length}
        empty={{
          icon: <Package />,
          title: 'No products to link',
          description: 'Every active product in a tracked category is linked to a food.',
        }}
      >
        <ul className="divide-y divide-line">
          {rows.map(product => (
            <li key={product.id} className="flex flex-wrap items-center justify-between gap-3 p-3">
              <div>
                <p className="font-semibold">{product.displayName}</p>
                <p className="text-body-sm text-ink-muted">{product.categoryName}</p>
              </div>
              <Can permission={PERMISSIONS.PRODUCTS.MANAGE}>
                <div className="flex flex-wrap gap-2">
                  <LinkFoodDialog product={product} />
                  <ExemptCategory product={product} />
                </div>
              </Can>
            </li>
          ))}
        </ul>
      </ListSection>
    </div>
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
