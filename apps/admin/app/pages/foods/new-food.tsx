import {type ReactNode, useMemo, useRef, useState} from 'react';

import {zodResolver} from '@hookform/resolvers/zod';
import {ArrowDown, ArrowLeft, ArrowUp, Check, Search, X} from 'lucide-react';
import {Controller, useFieldArray, useForm, useWatch} from 'react-hook-form';
import {Link, useNavigate} from 'react-router';
import {z} from 'zod';

import {
  useAllergens,
  useCreateFood,
  useFinishNewFood,
  useFoodUnits,
  useProductsWithoutFood,
} from '@pikazz/hooks';
import {appConfig, PERMISSIONS, type ProductWithoutFood} from '@pikazz/models';
import {errorMessage, PageHeader, usePermissions} from '@pikazz/shared';
import {
  Alert,
  Button,
  Card,
  Checkbox,
  Field,
  Input,
  Label,
  MultiCombobox,
  Skeleton,
  toast,
} from '@pikazz/ui';

import {ProductStepper} from '../../components/catalogue/product-stepper';
import {useUnsavedGuard} from '../../components/common/unsaved-guard';
import {FLAGS, LANGUAGES, namesSchema} from '../../components/foods/food-core-editor';
import {
  baseUnitOptions,
  fieldError,
  FOOD_GROUPS,
  FoodFormError,
  foodLabel,
  foodOptions,
  FoodSeasonFields,
  FoodSelect,
  saveSeason,
  SEASON_STATUSES,
} from '../../components/foods/food-fields';
import type {AdminRouteHandle} from '../../lib/access/route-access';
import {FOOD_GROUP_LABEL, FOOD_STATUS, seasonText} from '../../lib/foods/food-labels';
import {foodPath, paths} from '../../paths';
import type {Route} from './+types/new-food';

export const handle = {
  requires: {allOf: [PERMISSIONS.FOODS.MANAGE]},
} satisfies AdminRouteHandle;

export const meta: Route.MetaFunction = () => [{title: `New food · ${appConfig.brandName} admin`}];

const STEPS = ['Food', 'Unit', 'Season and allergens', 'Products', 'Review'] as const;
const INTRO = [
  'What it is called, at the market and at home. Everything else hangs off this.',
  'The unit stock, sales, plans and forecasts count it in, and how long it keeps.',
  'When it is plentiful, and what households with exclusions need to know.',
  'The products on the shelf that are this food. You can skip this and link them later.',
  'Check it over. You can change any of it later from the food’s page.',
] as const;

const schema = z.object({
  name: z.string().trim().min(1, 'Enter the food’s name').max(120),
  foodGroup: z.enum(FOOD_GROUPS),
  status: z.enum(['CANDIDATE', 'ACTIVE']),
  names: namesSchema,
  baseUnit: z.string().min(1, 'Choose the unit it is counted in'),
  shelfLifeDays: z
    .number({error: 'Enter a number of days'})
    .int('Enter whole days')
    .min(0, 'Enter 0 or more')
    .max(3650, 'Enter at most 3,650 days'),
  flags: z.array(z.enum(FLAGS)).max(5),
  season: z
    .object({seasonStatus: z.enum(SEASON_STATUSES), seasonMonths: z.array(z.number())})
    .refine(
      season => season.seasonStatus !== 'TAGGED' || season.seasonMonths.length > 0,
      'Choose at least one month'
    ),
  allergenIds: z.array(z.string()).max(30),
  allergensChecked: z.boolean(),
});
type Values = z.infer<typeof schema>;

/** The fields each step owns, so Next validates only what is on screen. */
const STEP_FIELDS: (keyof Values)[][] = [
  ['name', 'foodGroup', 'status', 'names'],
  ['baseUnit', 'shelfLifeDays', 'flags'],
  ['season', 'allergenIds', 'allergensChecked'],
  [],
  [],
];

type Linked = Pick<ProductWithoutFood, 'id' | 'displayName' | 'categoryName'>;

/**
 * A food in five short steps. It is created at the end in one request, then its allergens are
 * confirmed and its products linked, and the admin lands on its page.
 */
export default function NewFood() {
  const navigate = useNavigate();
  const {can} = usePermissions();
  const units = useFoodUnits();
  const allergens = useAllergens();
  const create = useCreateFood();
  const finish = useFinishNewFood();
  const request = useRef<{body: string; key: string} | null>(null);
  const [step, setStep] = useState(0);
  const [reached, setReached] = useState(0);
  const [linked, setLinked] = useState<Linked[]>([]);
  const [done, setDone] = useState(false);

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: '',
      foodGroup: 'OTHER',
      status: 'CANDIDATE',
      names: [],
      baseUnit: '',
      shelfLifeDays: 0,
      flags: [],
      season: {seasonStatus: 'UNSET', seasonMonths: []},
      allergenIds: [],
      allergensChecked: false,
    },
  });
  const names = useFieldArray({control: form.control, name: 'names'});
  const values = useWatch({control: form.control}) as Values;
  const {errors, isDirty} = form.formState;
  const guard = useUnsavedGuard(!done && (isDirty || linked.length > 0));
  const busy = create.isPending || finish.isPending;

  const go = async (next: number) => {
    if (next > step) {
      const fields = STEP_FIELDS.slice(step, next).flat();
      if (fields.length && !(await form.trigger(fields, {shouldFocus: true}))) return;
    }
    setStep(next);
    setReached(r => Math.max(r, next));
    window.scrollTo({top: 0});
  };

  const submit = form.handleSubmit(
    ({season, allergensChecked, allergenIds, ...rest}) => {
      const body = {...rest, ...saveSeason(season), allergenIds};
      const encoded = JSON.stringify(body);
      if (request.current?.body !== encoded)
        request.current = {body: encoded, key: crypto.randomUUID()};
      create.mutate(
        {body, idempotencyKey: request.current.key},
        {
          onSuccess: food => {
            setDone(true);
            finish.mutate(
              {
                foodId: food.id,
                allergenIds: allergensChecked ? allergenIds : undefined,
                productIds: linked.map(product => product.id),
              },
              {
                onSuccess: () => toast.success(`${food.name} is ready to set up further`),
                onError: error =>
                  toast.error(
                    `${food.name} was created, but a last step failed: ${errorMessage(error)}`
                  ),
                onSettled: () => void navigate(foodPath(food.id)),
              }
            );
          },
          onError: error => {
            // A rejection ends this attempt; the next try gets a new key (data.md → Idempotency).
            request.current = null;
            const step = fieldError(error, 'name') ? 0 : fieldError(error, 'baseUnit') ? 1 : null;
            if (step !== null) setStep(step);
          },
        }
      );
    },
    () => {
      // Errors on an earlier step: go back to the first one with a problem.
      const first = STEP_FIELDS.findIndex(fields => fields.some(field => errors[field]));
      if (first >= 0) setStep(first);
    }
  );

  const allergenOptions = useMemo(
    () => (allergens.data ?? []).map(allergen => ({value: allergen.id, label: allergen.name})),
    [allergens.data]
  );
  const allergenNames = (allergens.data ?? [])
    .filter(allergen => values.allergenIds?.includes(allergen.id))
    .map(allergen => allergen.name);

  return (
    <>
      {guard.dialog}
      <Link
        to={paths.foods}
        className="mb-3 inline-flex items-center gap-1 text-body-sm text-ink-muted hover:text-ink"
      >
        <ArrowLeft aria-hidden className="size-4" /> Foods
      </Link>
      <PageHeader title="New food" />
      <div className="mx-auto grid max-w-3xl gap-6">
        <ProductStepper
          steps={STEPS}
          current={step}
          reached={reached}
          onSelect={index => void go(index)}
          disabled={busy}
        />
        <form
          noValidate
          onSubmit={event => {
            event.preventDefault();
            if (step < STEPS.length - 1) void go(step + 1);
            else void submit(event);
          }}
        >
          <Card className="grid gap-5 p-5 sm:p-6">
            <header className="grid gap-1">
              <h2 className="text-title-md">{STEPS[step]}</h2>
              <p className="text-body-sm text-ink-muted">{INTRO[step]}</p>
            </header>

            {step === 0 ? (
              <div className="grid gap-4">
                <Field
                  label="Name"
                  hint="The everyday English name, e.g. Ofada rice, Yellow garri, Ugu."
                  error={errors.name?.message ?? fieldError(create.error, 'name')}
                >
                  <Input {...form.register('name')} maxLength={120} />
                </Field>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Controller
                    control={form.control}
                    name="foodGroup"
                    render={({field}) => (
                      <Field label="Food group">
                        <FoodSelect
                          value={field.value}
                          onChange={field.onChange}
                          options={FOOD_GROUPS.map(value => ({
                            value,
                            label: FOOD_GROUP_LABEL[value],
                          }))}
                        />
                      </Field>
                    )}
                  />
                  <Controller
                    control={form.control}
                    name="status"
                    render={({field}) => (
                      <Field label="Start as" hint={FOOD_STATUS[field.value].hint}>
                        <FoodSelect
                          value={field.value}
                          onChange={field.onChange}
                          options={[
                            {value: 'CANDIDATE', label: 'Candidate (set it up first)'},
                            {value: 'ACTIVE', label: 'Active (plans can use it now)'},
                          ]}
                        />
                      </Field>
                    )}
                  />
                </div>
                <fieldset className="grid gap-2">
                  <legend className="mb-1 text-body-sm font-semibold">
                    Local names <span className="font-medium text-ink-muted">(optional)</span>
                  </legend>
                  {names.fields.map((name, index) => (
                    <div
                      key={name.id}
                      className="grid gap-2 sm:grid-cols-[11rem_minmax(0,1fr)_auto] sm:items-end"
                    >
                      <Controller
                        name={`names.${index}.language`}
                        control={form.control}
                        render={({field}) => (
                          <Field label="Language" hideLabel={index > 0}>
                            <FoodSelect
                              value={field.value}
                              onChange={field.onChange}
                              options={LANGUAGES}
                            />
                          </Field>
                        )}
                      />
                      <Field
                        label="Name in that language"
                        hideLabel={index > 0}
                        error={errors.names?.[index]?.name?.message}
                      >
                        <Input {...form.register(`names.${index}.name`)} maxLength={120} />
                      </Field>
                      <Button
                        type="button"
                        variant="ghost"
                        aria-label={`Remove name ${index + 1}`}
                        onClick={() => names.remove(index)}
                      >
                        <X aria-hidden />
                      </Button>
                    </div>
                  ))}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="justify-self-start"
                    disabled={names.fields.length >= 20}
                    onClick={() => names.append({language: 'YO', name: ''})}
                  >
                    Add a local name
                  </Button>
                </fieldset>
              </div>
            ) : null}

            {step === 1 ? (
              <div className="grid gap-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <Controller
                    control={form.control}
                    name="baseUnit"
                    render={({field}) => (
                      <Field
                        label="Counted in"
                        hint="Grams for solids, millilitres for liquids, pieces for things counted one by one."
                        error={errors.baseUnit?.message ?? fieldError(create.error, 'baseUnit')}
                      >
                        <FoodSelect
                          value={field.value}
                          onChange={field.onChange}
                          options={baseUnitOptions(units.data ?? [])}
                          disabled={units.isPending}
                          placeholder={units.isPending ? 'Loading units…' : 'Choose a unit'}
                        />
                      </Field>
                    )}
                  />
                  <Field
                    label="Shelf life in days"
                    hint="How long it keeps once bought. 0 if it doesn’t apply."
                    error={errors.shelfLifeDays?.message}
                  >
                    <Input
                      type="number"
                      inputMode="numeric"
                      min={0}
                      max={3650}
                      {...form.register('shelfLifeDays', {valueAsNumber: true})}
                    />
                  </Field>
                </div>
                <Controller
                  control={form.control}
                  name="flags"
                  render={({field}) => (
                    <Field
                      label="Dietary flags"
                      optional
                      hint="Households can exclude foods by these, for faith, diet or preference."
                    >
                      <MultiCombobox
                        value={field.value}
                        onChange={field.onChange}
                        options={foodOptions(FLAGS)}
                      />
                    </Field>
                  )}
                />
                <FoodFormError error={units.error} />
              </div>
            ) : null}

            {step === 2 ? (
              <div className="grid gap-5">
                <Controller
                  control={form.control}
                  name="season"
                  render={({field}) => (
                    <FoodSeasonFields
                      value={field.value}
                      onChange={field.onChange}
                      error={errors.season?.message ?? errors.season?.root?.message}
                    />
                  )}
                />
                <div className="grid gap-3 border-t border-line pt-4">
                  <Controller
                    control={form.control}
                    name="allergenIds"
                    render={({field}) => (
                      <Field label="Allergens it contains" hint="Leave empty if it contains none.">
                        {allergens.isPending ? (
                          <Skeleton className="h-10" />
                        ) : (
                          <MultiCombobox
                            value={field.value}
                            onChange={field.onChange}
                            options={allergenOptions}
                          />
                        )}
                      </Field>
                    )}
                  />
                  <Controller
                    control={form.control}
                    name="allergensChecked"
                    render={({field}) => (
                      <div className="flex items-start gap-3">
                        <Checkbox
                          id="allergens-checked"
                          checked={field.value}
                          onCheckedChange={checked => field.onChange(checked === true)}
                          className="mt-0.5"
                        />
                        <Label htmlFor="allergens-checked" className="grid gap-0.5">
                          <span>I have checked: this is its complete allergen set</span>
                          <span className="text-body-sm font-normal text-ink-muted">
                            Households with exclusions only get foods whose allergens are confirmed.
                            Leave it unticked if someone else should check.
                          </span>
                        </Label>
                      </div>
                    )}
                  />
                  <FoodFormError error={allergens.error} />
                </div>
              </div>
            ) : null}

            {step === 3 ? (
              <ProductPicker
                linked={linked}
                onChange={setLinked}
                canLink={can(PERMISSIONS.PRODUCTS.MANAGE)}
              />
            ) : null}

            {step === 4 ? (
              <dl className="grid gap-0 divide-y divide-line rounded-md border border-line">
                <ReviewRow label="Name" step={0} onEdit={go}>
                  <span className="font-semibold">{values.name}</span>
                  {values.names?.length ? (
                    <span className="block text-body-sm text-ink-muted">
                      {values.names
                        .map(n => n.name)
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                  ) : null}
                </ReviewRow>
                <ReviewRow label="Group and status" step={0} onEdit={go}>
                  {FOOD_GROUP_LABEL[values.foodGroup]} · {FOOD_STATUS[values.status].label}
                </ReviewRow>
                <ReviewRow label="Unit" step={1} onEdit={go}>
                  Counted in {values.baseUnit} · keeps {values.shelfLifeDays || 0} days
                  {values.flags?.length ? ` · ${values.flags.map(foodLabel).join(', ')}` : ''}
                </ReviewRow>
                <ReviewRow label="Season" step={2} onEdit={go}>
                  {seasonText(values.season.seasonStatus, values.season.seasonMonths)}
                </ReviewRow>
                <ReviewRow label="Allergens" step={2} onEdit={go}>
                  {allergenNames.join(', ') || 'None'}
                  <span className="block text-body-sm text-ink-muted">
                    {values.allergensChecked ? 'Confirmed by you' : 'Not confirmed yet'}
                  </span>
                </ReviewRow>
                <ReviewRow label="Products" step={3} onEdit={go}>
                  {linked.length
                    ? linked.map(product => product.displayName).join(', ')
                    : 'None yet: link them on the food’s page'}
                </ReviewRow>
              </dl>
            ) : null}

            {step === 4 ? <FoodFormError error={create.error ?? finish.error} /> : null}

            <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
              <Button
                type="button"
                variant="ghost"
                disabled={step === 0 || busy}
                onClick={() => void go(step - 1)}
              >
                Back
              </Button>
              <div className="flex items-center gap-2">
                {step === 3 && linked.length === 0 ? (
                  <Button type="button" variant="outline" onClick={() => void go(4)}>
                    Skip for now
                  </Button>
                ) : null}
                <Button type="submit" loading={busy}>
                  {step < STEPS.length - 1 ? (
                    'Next'
                  ) : (
                    <>
                      <Check aria-hidden /> Create food
                    </>
                  )}
                </Button>
              </div>
            </footer>
          </Card>
        </form>
      </div>
    </>
  );
}

function ReviewRow({
  label,
  step,
  onEdit,
  children,
}: {
  label: string;
  step: number;
  onEdit: (step: number) => void;
  children: ReactNode;
}) {
  return (
    <div className="grid gap-1 p-3 sm:grid-cols-[10rem_minmax(0,1fr)_auto] sm:items-start sm:gap-3">
      <dt className="text-body-sm text-ink-muted">{label}</dt>
      <dd className="min-w-0">{children}</dd>
      <dd>
        <Button type="button" variant="ghost" size="sm" onClick={() => onEdit(step)}>
          Edit<span className="sr-only"> {label.toLowerCase()}</span>
        </Button>
      </dd>
    </div>
  );
}

/** Products not linked to any food yet, to link to the new one in brand order. */
function ProductPicker({
  linked,
  onChange,
  canLink,
}: {
  linked: Linked[];
  onChange: (next: Linked[]) => void;
  canLink: boolean;
}) {
  const query = useProductsWithoutFood();
  const [search, setSearch] = useState('');
  const all = query.data?.pages.flatMap(page => page.data) ?? [];
  const needle = search.trim().toLowerCase();
  const results = all.filter(
    product =>
      !linked.some(row => row.id === product.id) &&
      (!needle ||
        product.displayName.toLowerCase().includes(needle) ||
        product.categoryName.toLowerCase().includes(needle))
  );
  const move = (index: number, by: -1 | 1) => {
    const next = [...linked];
    const [row] = next.splice(index, 1);
    if (row) next.splice(index + by, 0, row);
    onChange(next);
  };

  if (!canLink) {
    return (
      <Alert tone="info" title="Linking needs product access">
        Ask someone who manages products to link this food’s products once it exists.
      </Alert>
    );
  }
  return (
    <div className="grid gap-4">
      {linked.length ? (
        <div className="grid gap-2">
          <p className="text-body-sm font-semibold">
            Linking {linked.length} product{linked.length === 1 ? '' : 's'}, in brand preference
            order
          </p>
          <ol className="grid gap-1.5">
            {linked.map((product, index) => (
              <li
                key={product.id}
                className="flex items-center gap-2 rounded-md border border-line px-3 py-2"
              >
                <span className="w-5 text-body-sm text-ink-muted tabular">{index + 1}</span>
                <span className="min-w-0 flex-1 truncate text-body-sm font-semibold">
                  {product.displayName}
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Move ${product.displayName} up`}
                  disabled={index === 0}
                  onClick={() => move(index, -1)}
                >
                  <ArrowUp aria-hidden />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Move ${product.displayName} down`}
                  disabled={index === linked.length - 1}
                  onClick={() => move(index, 1)}
                >
                  <ArrowDown aria-hidden />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Don’t link ${product.displayName}`}
                  onClick={() => onChange(linked.filter(row => row.id !== product.id))}
                >
                  <X aria-hidden />
                </Button>
              </li>
            ))}
          </ol>
        </div>
      ) : null}

      <div className="grid gap-2">
        <div className="relative">
          <Search
            aria-hidden
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-muted"
          />
          <Input
            type="search"
            aria-label="Search products without a food"
            placeholder="Search products not linked to a food"
            className="pl-9"
            value={search}
            onChange={event => setSearch(event.target.value)}
          />
        </div>
        {query.isPending ? (
          <Skeleton className="h-32" />
        ) : query.isError ? (
          <FoodFormError error={query.error} />
        ) : results.length === 0 ? (
          <p className="text-body-sm text-ink-muted">
            {all.length === 0
              ? 'Every product is already linked to a food. Add a product for this food from its page once it exists.'
              : 'No unlinked product matches.'}
          </p>
        ) : (
          <ul className="grid max-h-80 divide-y divide-line overflow-y-auto rounded-md border border-line">
            {results.map(product => (
              <li key={product.id} className="flex items-center gap-3 px-3 py-2">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-body-sm font-semibold">{product.displayName}</p>
                  <p className="truncate text-chip font-normal text-ink-muted">
                    {product.categoryName}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    onChange([
                      ...linked,
                      {
                        id: product.id,
                        displayName: product.displayName,
                        categoryName: product.categoryName,
                      },
                    ])
                  }
                >
                  Link
                </Button>
              </li>
            ))}
          </ul>
        )}
        {query.hasNextPage ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="justify-self-start"
            loading={query.isFetchingNextPage}
            onClick={() => void query.fetchNextPage()}
          >
            Load more products
          </Button>
        ) : null}
      </div>
    </div>
  );
}
