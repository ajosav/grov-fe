import {useState} from 'react';

import {zodResolver} from '@hookform/resolvers/zod';
import {Controller, useFieldArray, useForm} from 'react-hook-form';
import {z} from 'zod';

import {
  useDebounce,
  useFoods,
  useFoodUnits,
  useReplaceFoodSubstitutes,
  useReplaceFoodUnits,
} from '@pikazz/hooks';
import type {FoodDetail} from '@pikazz/models';
import {Button, Combobox, Field, Input, Panel} from '@pikazz/ui';

import {fieldError, FoodSave, FoodSelect} from './food-fields';

interface FoodMeasuresProps {
  food: FoodDetail;
  editable: boolean;
}

const measuresSchema = z.object({
  units: z
    .array(
      z.object({
        unit: z.string().min(1, 'Choose a unit'),
        qtyBase: z
          .string()
          .regex(/^\d{1,9}(\.\d{1,3})?$/, 'Enter a number with up to three decimal places')
          .refine(value => Number(value) > 0, 'Enter an amount above zero'),
        note: z.string().trim().max(80),
      })
    )
    .max(20),
});

export function FoodMeasuresSection({food, editable}: FoodMeasuresProps) {
  return (
    <Panel
      title="Measures"
      description={`Everyday measures people buy and cook in, each converted to ${food.baseUnit}. Meals and product sizes use them.`}
    >
      {editable ? (
        <FoodMeasuresForm food={food} />
      ) : food.units.length ? (
        <ul className="grid gap-2">
          {food.units.map(unit => (
            <li key={unit.unit}>
              1 {unit.name} = {unit.qtyBase.value} {unit.qtyBase.unit}
              {unit.note ? ` · ${unit.note}` : ''}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-body-sm text-ink-muted">No measures yet</p>
      )}
    </Panel>
  );
}

function FoodMeasuresForm({food}: {food: FoodDetail}) {
  const units = useFoodUnits();
  const save = useReplaceFoodUnits(food.id);
  const form = useForm({
    resolver: zodResolver(measuresSchema),
    defaultValues: {
      units: food.units.map(unit => ({
        unit: unit.unit,
        qtyBase: unit.qtyBase.value,
        note: unit.note ?? '',
      })),
    },
  });
  const rows = useFieldArray({control: form.control, name: 'units'});
  const errors = form.formState.errors.units;
  const base = units.data?.find(unit => unit.code === food.baseUnit);
  const options = (units.data ?? [])
    .filter(
      unit => unit.active && !(unit.kind === 'STANDARD' && unit.dimension === base?.dimension)
    )
    .map(unit => ({value: unit.code, label: unit.name}));
  return (
    <form
      noValidate
      className="grid gap-4"
      onSubmit={form.handleSubmit(values =>
        save.mutate({
          units: values.units.map(unit => ({
            unit: unit.unit,
            qtyBase: unit.qtyBase,
            ...(unit.note ? {note: unit.note} : {}),
          })),
        })
      )}
    >
      {rows.fields.map((row, index) => (
        <div key={row.id} className="grid gap-3 rounded-md border border-line p-3 sm:grid-cols-2">
          <Controller
            name={`units.${index}.unit`}
            control={form.control}
            render={({field}) => (
              <Field
                label="Measure"
                error={
                  errors?.[index]?.unit?.message ?? fieldError(save.error, `units.${index}.unit`)
                }
              >
                <FoodSelect
                  value={field.value}
                  onChange={field.onChange}
                  options={
                    field.value && !options.some(option => option.value === field.value)
                      ? [{value: field.value, label: field.value}, ...options]
                      : options
                  }
                />
              </Field>
            )}
          />
          <Field
            label={`Amount in ${food.baseUnit}`}
            error={
              errors?.[index]?.qtyBase?.message ?? fieldError(save.error, `units.${index}.qtyBase`)
            }
          >
            <Input inputMode="decimal" {...form.register(`units.${index}.qtyBase`)} />
          </Field>
          <Field label="Note" optional>
            <Input maxLength={80} {...form.register(`units.${index}.note`)} />
          </Field>
          <Button
            type="button"
            variant="ghost"
            className="self-end justify-self-start"
            onClick={() => rows.remove(index)}
          >
            Remove measure
          </Button>
        </div>
      ))}
      <Button
        type="button"
        variant="outline"
        className="justify-self-start"
        disabled={rows.fields.length >= 20 || units.isPending}
        onClick={() => rows.append({unit: '', qtyBase: '', note: ''})}
      >
        Add measure
      </Button>
      <FoodSave
        label="Save measures"
        error={save.error ?? units.error}
        saving={save.isPending}
        saved={save.isSuccess}
      />
    </form>
  );
}

const substitutesSchema = z.object({
  substitutes: z
    .array(
      z.object({
        foodId: z.string().min(1),
        name: z.string(),
        ratioBps: z.number().int().min(1).max(100_000),
        likeForLike: z.boolean(),
      })
    )
    .max(50),
});

export function FoodSubstitutesSection({food, editable}: FoodMeasuresProps) {
  return (
    <Panel
      title="Substitutes"
      description="What the planner may use instead when this food is out, out of season or too dear."
    >
      {editable ? (
        <FoodSubstitutesForm food={food} />
      ) : food.substitutes.length ? (
        <ul className="grid gap-2">
          {food.substitutes.map(substitute => (
            <li key={substitute.foodId}>
              {substitute.name} · {substitute.ratioBps / 100}% of the amount
              {substitute.likeForLike ? ' · Like for like' : ''}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-body-sm text-ink-muted">No substitutes yet</p>
      )}
    </Panel>
  );
}

function FoodSubstitutesForm({food}: {food: FoodDetail}) {
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<string | null>(null);
  const q = useDebounce(search.trim());
  const foods = useFoods({q: q || undefined, status: 'ACTIVE'});
  const save = useReplaceFoodSubstitutes(food.id);
  const form = useForm({
    resolver: zodResolver(substitutesSchema),
    defaultValues: {substitutes: food.substitutes},
  });
  const rows = useFieldArray({control: form.control, name: 'substitutes'});
  const options =
    foods.data?.pages
      .flatMap(page => page.data)
      .filter(option => option.id !== food.id && !rows.fields.some(row => row.foodId === option.id))
      .map(option => ({value: option.id, label: option.name})) ?? [];
  return (
    <form
      noValidate
      className="grid gap-4"
      onSubmit={form.handleSubmit(values =>
        save.mutate({
          substitutes: values.substitutes.map(({foodId, ratioBps, likeForLike}) => ({
            foodId,
            ratioBps,
            likeForLike,
          })),
        })
      )}
    >
      {rows.fields.map((row, index) => (
        <div key={row.id} className="grid gap-2 rounded-md border border-line p-3 sm:grid-cols-2">
          <p className="font-semibold sm:col-span-2">{row.name}</p>
          <Controller
            name={`substitutes.${index}.ratioBps`}
            control={form.control}
            render={({field}) => (
              <Field
                label="Amount to use"
                hint={`Percent of the ${food.name.toLowerCase()} amount. 100 means the same quantity.`}
                error={
                  form.formState.errors.substitutes?.[index]?.ratioBps?.message ??
                  fieldError(save.error, `substitutes.${index}.ratioBps`)
                }
              >
                <div className="flex items-center gap-2">
                  <Input
                    type="number"
                    inputMode="decimal"
                    min={0.01}
                    max={1000}
                    step={0.01}
                    value={Number.isFinite(field.value) ? field.value / 100 : ''}
                    onChange={event => field.onChange(Math.round(Number(event.target.value) * 100))}
                    onBlur={field.onBlur}
                  />
                  <span aria-hidden className="text-body-sm text-ink-muted">
                    %
                  </span>
                </div>
              </Field>
            )}
          />
          <label className="flex min-h-12 items-center gap-2 self-center">
            <input
              type="checkbox"
              className="size-5"
              {...form.register(`substitutes.${index}.likeForLike`)}
            />{' '}
            Like-for-like substitute
          </label>
          <Button
            className="justify-self-start"
            type="button"
            variant="ghost"
            onClick={() => rows.remove(index)}
          >
            Remove substitute
          </Button>
        </div>
      ))}
      {rows.fields.length < 50 ? (
        <div className="flex flex-wrap items-end gap-3">
          <Field label="Find a substitute" className="min-w-0 flex-1">
            <Combobox
              value={selected}
              options={options}
              onChange={setSelected}
              onSearch={setSearch}
              loading={foods.isFetching}
            />
          </Field>
          <Button
            type="button"
            variant="outline"
            disabled={!selected}
            onClick={() => {
              const option = options.find(item => item.value === selected);
              if (option)
                rows.append({
                  foodId: option.value,
                  name: option.label,
                  ratioBps: 10_000,
                  likeForLike: false,
                });
              setSelected(null);
            }}
          >
            Add substitute
          </Button>
        </div>
      ) : null}
      <FoodSave
        label="Save substitutes"
        error={save.error ?? foods.error}
        saving={save.isPending}
        saved={save.isSuccess}
      />
    </form>
  );
}
