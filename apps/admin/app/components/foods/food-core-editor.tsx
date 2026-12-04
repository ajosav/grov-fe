import {type ReactNode, useState} from 'react';

import {zodResolver} from '@hookform/resolvers/zod';
import {Controller, useFieldArray, useForm} from 'react-hook-form';
import {Link} from 'react-router';
import {z} from 'zod';

import {
  useAllergens,
  useCheckFoodAllergens,
  useDebounce,
  useFoods,
  useFoodUnits,
  useUpdateFood,
} from '@grov/hooks';
import type {FoodDetail} from '@grov/models';
import {Badge, Button, Combobox, Field, Input, MultiCombobox, Panel} from '@grov/ui';

import {FOOD_GROUP_LABEL, FOOD_STATUS, seasonText} from '../../lib/foods/food-labels';
import {foodPath} from '../../paths';
import {
  baseUnitOptions,
  fieldError,
  FOOD_GROUPS,
  FOOD_STATUSES,
  foodLabel,
  foodOptions,
  FoodSave,
  FoodSeasonFields,
  foodSeasonLabel,
  type FoodSeasonSelection,
  FoodSelect,
  saveSeason,
} from './food-fields';

export const LANGUAGES = [
  {value: 'EN', label: 'English'},
  {value: 'YO', label: 'Yoruba'},
  {value: 'IG', label: 'Igbo'},
  {value: 'HA', label: 'Hausa'},
  {value: 'PCM', label: 'Nigerian Pidgin'},
  {value: 'OTHER', label: 'Other'},
] as const;
export const FLAGS = ['PORK', 'BEEF', 'ALCOHOL', 'ANIMAL_PRODUCT', 'FRIED'] as const;

export const namesSchema = z
  .array(
    z.object({
      language: z.enum(['EN', 'YO', 'IG', 'HA', 'PCM', 'OTHER']),
      name: z.string().trim().min(1, 'Enter the local name').max(120),
    })
  )
  .max(20);

const identitySchema = z.object({
  name: z.string().trim().min(1, 'Enter the food’s name').max(120),
  status: z.enum(FOOD_STATUSES),
  foodGroup: z.enum(FOOD_GROUPS),
  names: namesSchema,
});

const unitSchema = z.object({
  baseUnit: z.string().min(1, 'Choose a base unit'),
  shelfLifeDays: z.number({error: 'Enter a number of days'}).int().min(0).max(3650),
});

interface FoodSectionProps {
  food: FoodDetail;
  editable: boolean;
}

const groupOptions = FOOD_GROUPS.map(value => ({value, label: FOOD_GROUP_LABEL[value]}));
const statusOptions = FOOD_STATUSES.map(value => ({value, label: FOOD_STATUS[value].label}));

function ReadRow({label, children}: {label: string; children: ReactNode}) {
  return (
    <div className="grid gap-0.5 sm:grid-cols-[10rem_minmax(0,1fr)] sm:gap-3">
      <dt className="text-body-sm text-ink-muted">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

/** Name, status, group and the names households and markets use. */
export function FoodIdentitySection({food, editable}: FoodSectionProps) {
  return (
    <Panel
      title="Name and local names"
      description="Shoppers and the planner search every name here, in any language."
    >
      {editable ? (
        <FoodIdentityForm food={food} />
      ) : (
        <dl className="grid gap-2">
          <ReadRow label="Name">{food.name}</ReadRow>
          <ReadRow label="Status">{FOOD_STATUS[food.status].label}</ReadRow>
          <ReadRow label="Food group">{FOOD_GROUP_LABEL[food.foodGroup]}</ReadRow>
          {LANGUAGES.map(language => {
            const names = food.names.filter(name => name.language === language.value);
            if (!names.length) return null;
            return (
              <ReadRow key={language.value} label={language.label}>
                {names.map(row => row.name).join(', ')}
              </ReadRow>
            );
          })}
        </dl>
      )}
    </Panel>
  );
}

function FoodIdentityForm({food}: {food: FoodDetail}) {
  const save = useUpdateFood(food.id);
  const defaults = {
    name: food.name,
    status: food.status,
    foodGroup: food.foodGroup,
    names: food.names,
  };
  const form = useForm<z.infer<typeof identitySchema>>({
    resolver: zodResolver(identitySchema),
    defaultValues: defaults,
  });
  const names = useFieldArray({control: form.control, name: 'names'});
  const {errors, isDirty} = form.formState;
  return (
    <form
      noValidate
      onSubmit={form.handleSubmit(values =>
        save.mutate(values, {onSuccess: () => form.reset(values)})
      )}
      className="grid gap-4"
    >
      <div className="grid gap-3 sm:grid-cols-3">
        <Field
          label="Name"
          className="sm:col-span-3"
          error={errors.name?.message ?? fieldError(save.error, 'name')}
        >
          <Input {...form.register('name')} maxLength={120} />
        </Field>
        <Controller
          name="status"
          control={form.control}
          render={({field}) => (
            <Field
              label="Status"
              hint={FOOD_STATUS[field.value].hint}
              error={fieldError(save.error, 'status')}
            >
              <FoodSelect value={field.value} onChange={field.onChange} options={statusOptions} />
            </Field>
          )}
        />
        <Controller
          name="foodGroup"
          control={form.control}
          render={({field}) => (
            <Field label="Food group" className="sm:col-span-2">
              <FoodSelect value={field.value} onChange={field.onChange} options={groupOptions} />
            </Field>
          )}
        />
      </div>
      <fieldset className="grid gap-2">
        <legend className="mb-1 text-body-sm font-semibold">Local names</legend>
        {names.fields.length === 0 ? (
          <p className="text-body-sm text-ink-muted">
            No local names yet. Add what people call it at the market, in each language.
          </p>
        ) : null}
        {names.fields.map((name, index) => (
          <div
            key={name.id}
            className="grid gap-2 sm:grid-cols-[12rem_minmax(0,1fr)_auto] sm:items-end"
          >
            <Controller
              name={`names.${index}.language`}
              control={form.control}
              render={({field}) => (
                <Field label="Language" hideLabel={index > 0}>
                  <FoodSelect value={field.value} onChange={field.onChange} options={LANGUAGES} />
                </Field>
              )}
            />
            <Field
              label="Name in that language"
              hideLabel={index > 0}
              error={
                errors.names?.[index]?.name?.message ??
                fieldError(save.error, `names.${index}.name`)
              }
            >
              <Input {...form.register(`names.${index}.name`)} maxLength={120} />
            </Field>
            <Button
              type="button"
              variant="ghost"
              aria-label={`Remove name ${index + 1}`}
              onClick={() => names.remove(index)}
            >
              Remove
            </Button>
          </div>
        ))}
        <Button
          className="justify-self-start"
          type="button"
          variant="outline"
          size="sm"
          disabled={names.fields.length >= 20}
          onClick={() => names.append({language: 'YO', name: ''})}
        >
          Add a local name
        </Button>
      </fieldset>
      <FoodSave
        label="Save names"
        saving={save.isPending}
        saved={save.isSuccess}
        error={save.error}
        dirty={isDirty}
        onDiscard={() => {
          save.reset();
          form.reset(defaults);
        }}
      />
    </form>
  );
}

/** The unit everything about the food is counted in, and how long it keeps. */
export function FoodUnitSection({food, editable}: FoodSectionProps) {
  return (
    <Panel
      title="Unit and shelf life"
      description="Stock, sales, plans and forecasts all count this food in its base unit."
    >
      {editable ? (
        <FoodUnitForm food={food} />
      ) : (
        <dl className="grid gap-2">
          <ReadRow label="Base unit">{food.baseUnit}</ReadRow>
          <ReadRow label="Shelf life">{food.shelfLifeDays} days</ReadRow>
        </dl>
      )}
    </Panel>
  );
}

function FoodUnitForm({food}: {food: FoodDetail}) {
  const units = useFoodUnits();
  const save = useUpdateFood(food.id);
  const defaults = {baseUnit: food.baseUnit, shelfLifeDays: food.shelfLifeDays};
  const form = useForm<z.infer<typeof unitSchema>>({
    resolver: zodResolver(unitSchema),
    defaultValues: defaults,
  });
  const {errors, isDirty} = form.formState;
  return (
    <form
      noValidate
      onSubmit={form.handleSubmit(values =>
        save.mutate(values, {onSuccess: () => form.reset(values)})
      )}
      className="grid gap-4"
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Controller
          name="baseUnit"
          control={form.control}
          render={({field}) => (
            <Field
              label="Base unit"
              hint="Changing it changes how every quantity is read."
              error={errors.baseUnit?.message ?? fieldError(save.error, 'baseUnit')}
            >
              <FoodSelect
                value={field.value}
                onChange={field.onChange}
                disabled={units.isPending}
                options={
                  units.data
                    ? baseUnitOptions(units.data, food.baseUnit)
                    : [{value: food.baseUnit, label: food.baseUnit}]
                }
              />
            </Field>
          )}
        />
        <Field
          label="Shelf life in days"
          hint="How long it keeps once bought. Batches use it for expiry."
          error={errors.shelfLifeDays?.message ?? fieldError(save.error, 'shelfLifeDays')}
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
      <FoodSave
        label="Save unit and shelf life"
        saving={save.isPending}
        saved={save.isSuccess}
        error={save.error ?? units.error}
        dirty={isDirty}
        onDiscard={() => {
          save.reset();
          form.reset(defaults);
        }}
      />
    </form>
  );
}

export function FoodSeasonSection({food, editable}: FoodSectionProps) {
  return (
    <Panel
      title="Season"
      description="When it is plentiful and cheapest. Plans lean on in-season foods and forecasts expect the price swing. A food made from another (cassava flakes from cassava) can follow that food’s season."
    >
      {editable ? (
        <FoodSeasonForm food={food} />
      ) : (
        <SeasonReadout food={food} />
      )}
    </Panel>
  );
}

/** What season is in force, and for a derived food, whose it is. */
function SeasonReadout({food}: {food: FoodDetail}) {
  return (
    <div className="grid gap-1">
      <p>{foodSeasonLabel(food)}</p>
      {food.sourceFood && food.seasonStatus !== 'FROM_SOURCE' ? (
        <p className="text-body-sm text-ink-muted">
          Made from{' '}
          <Link className="underline underline-offset-4" to={foodPath(food.sourceFood.id)}>
            {food.sourceFood.name}
          </Link>
          , with its own season.
        </p>
      ) : null}
    </div>
  );
}

function FoodSeasonForm({food}: {food: FoodDetail}) {
  const initialSource = food.sourceFood;
  const initial: FoodSeasonSelection = {
    seasonStatus: food.seasonStatus,
    seasonMonths: food.seasonMonths ?? [],
  };
  const [season, setSeason] = useState<FoodSeasonSelection>(initial);
  const [source, setSource] = useState(initialSource);
  const [search, setSearch] = useState('');
  const q = useDebounce(search.trim());
  const foods = useFoods({q: q || undefined, status: 'ACTIVE'});
  const [attempted, setAttempted] = useState(false);
  const save = useUpdateFood(food.id);
  const missingMonths = season.seasonStatus === 'TAGGED' && season.seasonMonths.length === 0;
  const sourceChanged = (source?.id ?? null) !== (initialSource?.id ?? null);
  const dirty =
    sourceChanged ||
    season.seasonStatus !== initial.seasonStatus ||
    (season.seasonStatus === 'TAGGED' &&
      season.seasonMonths.join() !== initial.seasonMonths.join());
  // One level only: a food that is itself made from another cannot be a source.
  const options = [
    ...(source ? [{value: source.id, label: source.name}] : []),
    ...(foods.data?.pages
      .flatMap(page => page.data)
      .filter(option => option.id !== food.id && option.id !== source?.id && !option.sourceFood)
      .map(option => ({value: option.id, label: option.name})) ?? []),
  ];
  return (
    <form
      className="grid gap-4"
      onSubmit={event => {
        event.preventDefault();
        setAttempted(true);
        if (!missingMonths) {
          save.mutate({
            ...saveSeason(season),
            ...(sourceChanged ? {sourceFoodId: source?.id ?? null} : {}),
          });
        }
      }}
    >
      <Field
        label="Made from"
        optional
        hint="Pick the food this one is processed from, such as cassava for cassava flakes. It keeps its own products, unit and prices."
        error={fieldError(save.error, 'sourceFoodId')}
      >
        <Combobox
          value={source?.id ?? null}
          options={options}
          placeholder="Not made from another food"
          onSearch={setSearch}
          loading={foods.isFetching}
          onChange={id => {
            const picked = id === null ? null : options.find(option => option.value === id);
            setSource(picked ? {id: picked.value, name: picked.label} : null);
            // A season that follows the source has nothing to follow without one.
            if (!picked && season.seasonStatus === 'FROM_SOURCE') {
              setSeason({seasonStatus: 'UNSET', seasonMonths: []});
            }
          }}
        />
      </Field>
      <FoodSeasonFields
        value={season}
        onChange={setSeason}
        followSource={source?.name}
        error={
          attempted && missingMonths
            ? 'Choose at least one month'
            : (fieldError(save.error, 'seasonMonths') ?? fieldError(save.error, 'seasonStatus'))
        }
      />
      {season.seasonStatus === 'FROM_SOURCE' && source ? (
        <p className="text-body-sm text-ink-muted" aria-live="polite">
          {sourceChanged || initial.seasonStatus !== 'FROM_SOURCE' ? (
            'Its season will be ' + source.name + '’s once you save.'
          ) : (
            <>
              Follows{' '}
              <Link className="underline underline-offset-4" to={foodPath(source.id)}>
                {source.name}
              </Link>
              : {seasonText(food.effectiveSeasonStatus, food.effectiveSeasonMonths)}. Change the
              season on that food and this one follows.
            </>
          )}
        </p>
      ) : null}
      <FoodSave
        label="Save season"
        saving={save.isPending}
        saved={save.isSuccess}
        error={save.error}
        dirty={dirty}
        onDiscard={() => {
          save.reset();
          setAttempted(false);
          setSeason(initial);
          setSource(initialSource);
        }}
      />
    </form>
  );
}

export function FoodAllergensSection({food, editable}: FoodSectionProps) {
  return (
    <Panel
      title="Allergens"
      description="Households with exclusions only get this food once its full allergen set is confirmed."
      actions={
        <Badge tone={food.allergensChecked ? 'leaf' : 'flame'}>
          {food.allergensChecked ? 'Confirmed' : 'Not confirmed'}
        </Badge>
      }
    >
      {editable ? (
        <FoodAllergensForm food={food} />
      ) : (
        <p>{food.allergens.map(allergen => allergen.name).join(', ') || 'No allergens recorded'}</p>
      )}
    </Panel>
  );
}

function FoodAllergensForm({food}: {food: FoodDetail}) {
  const allergens = useAllergens();
  const save = useCheckFoodAllergens(food.id);
  const [ids, setIds] = useState(food.allergens.map(allergen => allergen.id));
  const options = new Map(
    [...food.allergens, ...(allergens.data ?? [])].map(allergen => [
      allergen.id,
      {value: allergen.id, label: allergen.name},
    ])
  );
  if (allergens.isPending) return <p role="status">Loading allergens…</p>;
  return (
    <form
      className="grid gap-4"
      onSubmit={event => {
        event.preventDefault();
        if (!allergens.isError) save.mutate({allergenIds: ids});
      }}
    >
      <Field
        label="Every allergen this food contains"
        hint="Leave it empty if you have checked and it contains none. Saving confirms the set."
      >
        <MultiCombobox value={ids} onChange={setIds} options={[...options.values()]} />
      </Field>
      <FoodSave
        label={food.allergensChecked ? 'Save and confirm again' : 'Confirm allergens'}
        saving={save.isPending}
        saved={save.isSuccess}
        error={save.error ?? allergens.error}
      />
    </form>
  );
}

/** Dietary flags: what households can exclude beyond allergens. */
export function FoodFlagsSection({food, editable}: FoodSectionProps) {
  return (
    <Panel
      title="Dietary flags"
      description="Households can exclude foods by these, for faith, diet or preference."
    >
      {editable ? (
        <FoodFlagsForm food={food} />
      ) : (
        <p>{food.flags.map(foodLabel).join(', ') || 'No flags'}</p>
      )}
    </Panel>
  );
}

function FoodFlagsForm({food}: {food: FoodDetail}) {
  const save = useUpdateFood(food.id);
  const [flags, setFlags] = useState(food.flags);
  const [saved, setSaved] = useState(food.flags);
  const dirty = [...flags].sort().join() !== [...saved].sort().join();
  return (
    <form
      className="grid gap-4"
      onSubmit={event => {
        event.preventDefault();
        save.mutate({flags}, {onSuccess: () => setSaved(flags)});
      }}
    >
      <Field label="Flags" hint="Choose every one that applies.">
        <MultiCombobox
          value={flags}
          onChange={next => setFlags(next.filter(f => FLAGS.includes(f as never)) as typeof flags)}
          options={foodOptions(FLAGS)}
        />
      </Field>
      <FoodSave
        label="Save flags"
        saving={save.isPending}
        saved={save.isSuccess}
        error={save.error}
        dirty={dirty}
        onDiscard={() => {
          save.reset();
          setFlags(saved);
        }}
      />
    </form>
  );
}
