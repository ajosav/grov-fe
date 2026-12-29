import {zodResolver} from '@hookform/resolvers/zod';
import {Controller, useForm, useWatch} from 'react-hook-form';
import {z} from 'zod';

import {useCities, useFoodAvailability, useMyStores, useSetFoodAvailability} from '@pikazz/hooks';
import {PERMISSIONS, type SetFoodAvailabilityBody} from '@pikazz/models';
import {usePermissions} from '@pikazz/shared';
import {Button, Field, Input, Panel, Skeleton} from '@pikazz/ui';

import {
  fieldError,
  FoodFormError,
  foodLabel,
  foodOptions,
  FoodSave,
  FoodSelect,
} from './food-fields';

interface FoodAvailabilitySectionProps {
  foodId: string;
  editable: boolean;
}

const AVAILABILITY = ['AVAILABLE', 'LIMITED', 'UNAVAILABLE'] as const;
const REASONS = ['OUT_OF_SEASON', 'SUPPLY_SHORTAGE', 'PRICE_SPIKE', 'QUALITY', 'OTHER'] as const;
const availabilitySchema = z
  .object({
    kind: z.enum(['STORE', 'CITY', 'ALL']),
    location: z.string(),
    status: z.enum(AVAILABILITY),
    reason: z.enum(REASONS),
    note: z.string().trim().max(200),
    endsAt: z.string(),
    alsoPauseListings: z.boolean(),
  })
  .superRefine((body, ctx) => {
    if (body.kind !== 'ALL' && !body.location) {
      ctx.addIssue({code: 'custom', path: ['location'], message: 'Choose a store or city'});
    }
    if (body.status === 'AVAILABLE') return;
    if (body.status === 'UNAVAILABLE' && body.alsoPauseListings && !body.endsAt) {
      ctx.addIssue({
        code: 'custom',
        path: ['endsAt'],
        message: 'Choose when listings should resume',
      });
    }
    if (body.endsAt && !(new Date(`${body.endsAt}+01:00`).getTime() > Date.now())) {
      ctx.addIssue({code: 'custom', path: ['endsAt'], message: 'Choose a future date and time'});
    }
  });

export function FoodAvailabilitySection({foodId, editable}: FoodAvailabilitySectionProps) {
  const availability = useFoodAvailability(foodId);
  const stores = useMyStores();
  const names = new Map(stores.data?.stores.map(store => [store.id, store.name]));
  return (
    <Panel
      title="Availability exceptions"
      description="Limit or pause this food at one store, a city or everywhere: for the season, a shortage, a price spike or quality. Plans follow these."
    >
      <div className="grid gap-4">
        {availability.isPending ? (
          <Skeleton className="h-10" aria-label="Loading availability" />
        ) : null}
        {availability.isError ? (
          <div className="grid gap-2">
            <FoodFormError error={availability.error} />
            <Button
              className="justify-self-start"
              variant="outline"
              onClick={() => void availability.refetch()}
            >
              Try again
            </Button>
          </div>
        ) : null}
        {availability.data?.length ? (
          <ul className="grid gap-2">
            {availability.data.map(row => (
              <li key={row.storeId} className="rounded-md border border-line p-3">
                <p className="font-semibold">{names.get(row.storeId) ?? row.storeId}</p>
                <p className="text-body-sm text-ink-muted">
                  {foodLabel(row.status)} · {foodLabel(row.reason)}
                  {row.note ? ` · ${row.note}` : ''}
                </p>
                {row.endsAt ? (
                  <p className="text-body-sm text-ink-muted">
                    Ends{' '}
                    {new Intl.DateTimeFormat('en-NG', {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                      timeZone: 'Africa/Lagos',
                    }).format(new Date(row.endsAt))}{' '}
                    WAT
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        ) : availability.data ? (
          <p className="text-body-sm text-ink-muted">
            No exceptions: the food is available wherever its products are listed.
          </p>
        ) : null}
        {editable ? <FoodAvailabilityForm foodId={foodId} editable={editable} /> : null}
      </div>
    </Panel>
  );
}

function FoodAvailabilityForm({foodId}: FoodAvailabilitySectionProps) {
  const {can} = usePermissions();
  const cities = useCities(can(PERMISSIONS.STORES.READ));
  const stores = useMyStores();
  const save = useSetFoodAvailability(foodId);
  const form = useForm<z.infer<typeof availabilitySchema>>({
    resolver: zodResolver(availabilitySchema),
    defaultValues: {
      kind: 'STORE',
      location: '',
      status: 'LIMITED',
      reason: 'SUPPLY_SHORTAGE',
      note: '',
      endsAt: '',
      alsoPauseListings: false,
    },
  });
  const kind = useWatch({control: form.control, name: 'kind'});
  const status = useWatch({control: form.control, name: 'status'});
  const {errors} = form.formState;
  const locations = (kind === 'CITY' ? cities.data : stores.data?.stores) ?? [];
  return (
    <form
      noValidate
      className="grid gap-4 border-t border-line pt-4"
      onSubmit={form.handleSubmit(
        ({
          kind: scopeKind,
          location,
          status: nextStatus,
          reason,
          note,
          endsAt,
          alsoPauseListings,
        }) => {
          const scope: SetFoodAvailabilityBody['scope'] =
            scopeKind === 'ALL'
              ? {kind: 'ALL'}
              : scopeKind === 'CITY'
                ? {kind: 'CITY', cityId: location}
                : {kind: 'STORE', storeId: location};
          save.mutate({
            scope,
            status: nextStatus,
            ...(nextStatus !== 'AVAILABLE'
              ? {
                  reason,
                  note: note || undefined,
                  endsAt: endsAt ? new Date(`${endsAt}+01:00`).toISOString() : undefined,
                  alsoPauseListings: nextStatus === 'UNAVAILABLE' && alsoPauseListings,
                }
              : {}),
          });
        }
      )}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Controller
          name="kind"
          control={form.control}
          render={({field}) => (
            <Field label="Apply to">
              <FoodSelect
                value={field.value}
                onChange={value => {
                  field.onChange(value);
                  form.setValue('location', '');
                }}
                options={[
                  {value: 'STORE', label: 'One store'},
                  ...(can(PERMISSIONS.STORES.READ)
                    ? [{value: 'CITY' as const, label: 'Stores in a city'}]
                    : []),
                  ...(stores.data?.allStores ? [{value: 'ALL' as const, label: 'All stores'}] : []),
                ]}
              />
            </Field>
          )}
        />
        {kind !== 'ALL' ? (
          <Controller
            name="location"
            control={form.control}
            render={({field}) => (
              <Field
                label={kind === 'CITY' ? 'City' : 'Store'}
                error={
                  errors.location?.message ??
                  fieldError(save.error, kind === 'CITY' ? 'scope.cityId' : 'scope.storeId')
                }
              >
                <FoodSelect
                  value={field.value}
                  onChange={field.onChange}
                  options={locations.map(item => ({value: item.id, label: item.name}))}
                />
              </Field>
            )}
          />
        ) : null}
        <Controller
          name="status"
          control={form.control}
          render={({field}) => (
            <Field label="Availability">
              <FoodSelect
                value={field.value}
                onChange={field.onChange}
                options={foodOptions(AVAILABILITY)}
              />
            </Field>
          )}
        />
        {status !== 'AVAILABLE' ? (
          <>
            <Controller
              name="reason"
              control={form.control}
              render={({field}) => (
                <Field label="Reason">
                  <FoodSelect
                    value={field.value}
                    onChange={field.onChange}
                    options={foodOptions(REASONS)}
                  />
                </Field>
              )}
            />
            <Field label="Note" optional>
              <Input maxLength={200} {...form.register('note')} />
            </Field>
            <Field
              label="Ends at (WAT)"
              optional
              error={errors.endsAt?.message ?? fieldError(save.error, 'endsAt')}
            >
              <Input type="datetime-local" {...form.register('endsAt')} />
            </Field>
          </>
        ) : null}
      </div>
      {status === 'UNAVAILABLE' ? (
        <label className="flex min-h-12 items-center gap-2">
          <input type="checkbox" className="size-5" {...form.register('alsoPauseListings')} />
          Also pause listings until the end time
        </label>
      ) : null}
      <FoodSave
        label="Save availability"
        error={save.error ?? stores.error ?? (kind === 'CITY' ? cities.error : null)}
        saving={save.isPending}
        saved={save.isSuccess}
      />
    </form>
  );
}
