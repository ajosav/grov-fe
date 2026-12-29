import {zodResolver} from '@hookform/resolvers/zod';
import {Controller, useForm} from 'react-hook-form';
import {z} from 'zod';

import {
  useConfirmFoodCommodity,
  useFoodCommodity,
  useFoodUnits,
  useProposeFoodCommodity,
} from '@pikazz/hooks';
import {type CommodityProfile, type FoodDetail, PERMISSIONS} from '@pikazz/models';
import {usePermissions} from '@pikazz/shared';
import {Badge, Button, Field, Input, Panel, Skeleton, Textarea} from '@pikazz/ui';

import {commodityTone, fieldError, FoodFormError, FoodSave, FoodSelect} from './food-fields';

export function FoodCommoditySection({food}: {food: FoodDetail}) {
  const {can} = usePermissions();
  const commodity = useFoodCommodity(food.id);
  const confirm = useConfirmFoodCommodity(food.id);
  const profile = commodity.data?.profile;
  return (
    <Panel
      title="Market profile"
      description="The unit and grades this food is priced in against the market. Someone proposes it; a second admin approves it before forecasts use it."
    >
      {commodity.isPending ? (
        <Skeleton className="h-12" aria-label="Loading market profile" />
      ) : null}
      {commodity.isError ? (
        <div className="grid gap-2">
          <FoodFormError error={commodity.error} />
          <Button
            variant="outline"
            className="justify-self-start"
            onClick={() => void commodity.refetch()}
          >
            Try again
          </Button>
        </div>
      ) : null}
      {commodity.data ? (
        <div className="grid gap-4">
          {profile ? (
            <>
              <div className="flex flex-wrap items-center gap-2" aria-live="polite">
                <Badge tone={commodityTone(profile.status)}>
                  {profile.status === 'PROPOSED' ? 'Awaiting approval' : 'Approved'}
                </Badge>
                <span className="text-body-sm text-ink-muted">
                  {profile.forecastEligible
                    ? 'Used in forecasts'
                    : profile.requestedForecastEligibility && profile.status === 'PROPOSED'
                      ? 'Forecasting requested'
                      : 'Not used in forecasts'}
                </span>
              </div>
              <dl className="grid gap-2 text-body-sm">
                <div>
                  <dt className="inline font-semibold">Price unit </dt>
                  <dd className="inline">{profile.displayUnit}</dd>
                </div>
                <div>
                  <dt className="inline font-semibold">Grades </dt>
                  <dd className="inline">{profile.grades.join(', ') || 'Ungraded'}</dd>
                </div>
                {profile.displayGrade ? (
                  <div>
                    <dt className="inline font-semibold">Display grade </dt>
                    <dd className="inline">{profile.displayGrade}</dd>
                  </div>
                ) : null}
              </dl>
              {profile.status === 'PROPOSED' && can(PERMISSIONS.FOODS.COMMODITY_APPROVE) ? (
                profile.canConfirm ? (
                  <div className="grid gap-2">
                    <FoodFormError error={confirm.error} />
                    <Button
                      className="justify-self-start"
                      loading={confirm.isPending}
                      onClick={() => confirm.mutate(profile.proposedAt)}
                    >
                      Approve profile
                    </Button>
                  </div>
                ) : (
                  <p className="text-body-sm text-ink-muted">
                    Another admin with approval access must approve your proposal.
                  </p>
                )
              ) : null}
            </>
          ) : (
            <p className="text-body-sm text-ink-muted">
              No market profile yet. Propose one below so prices can be tracked and forecast.
            </p>
          )}
          {can(PERMISSIONS.FOODS.COMMODITY_MANAGE) ? (
            <FoodCommodityForm
              key={profile?.proposedAt ?? food.id}
              food={food}
              profile={profile ?? null}
            />
          ) : null}
        </div>
      ) : null}
    </Panel>
  );
}

const gradeLines = (text: string) =>
  text
    .split('\n')
    .map(line => line.trim())
    .filter(Boolean);
const commodityFormSchema = z
  .object({
    displayUnit: z.string().min(1, 'Choose a price unit'),
    grades: z.string().max(1830),
    displayGrade: z.string().trim().max(60),
    forecastEligible: z.boolean(),
  })
  .refine(
    body => {
      const grades = gradeLines(body.grades);
      return (
        grades.length <= 30 &&
        grades.every(grade => grade.length <= 60) &&
        new Set(grades.map(grade => grade.toLowerCase())).size === grades.length
      );
    },
    {path: ['grades'], message: 'Use up to 30 different grades, each at most 60 characters'}
  )
  .refine(body => !body.displayGrade || gradeLines(body.grades).includes(body.displayGrade), {
    path: ['displayGrade'],
    message: 'Enter one of the grades above',
  });

function FoodCommodityForm({food, profile}: {food: FoodDetail; profile: CommodityProfile | null}) {
  const units = useFoodUnits();
  const save = useProposeFoodCommodity(food.id);
  const form = useForm({
    resolver: zodResolver(commodityFormSchema),
    defaultValues: {
      displayUnit: profile?.displayUnit ?? food.baseUnit,
      grades: profile?.grades.join('\n') ?? '',
      displayGrade: profile?.displayGrade ?? '',
      forecastEligible: profile?.requestedForecastEligibility ?? false,
    },
  });
  const base = units.data?.find(unit => unit.code === food.baseUnit);
  const convertible = units.data
    ?.filter(
      unit =>
        unit.code === profile?.displayUnit ||
        (unit.kind === 'STANDARD' && unit.toBase !== null && unit.dimension === base?.dimension) ||
        food.units.some(measure => measure.unit === unit.code)
    )
    .map(unit => ({value: unit.code, label: unit.name}));
  const options = convertible?.length
    ? convertible
    : [{value: food.baseUnit, label: food.baseUnit}];
  const {errors} = form.formState;
  return (
    <form
      noValidate
      className="grid gap-4 border-t border-line pt-4"
      onSubmit={form.handleSubmit(values => {
        save.mutate(
          {
            ...values,
            grades: gradeLines(values.grades),
            displayGrade: values.displayGrade || null,
          },
          {onSuccess: () => form.reset(values)}
        );
      })}
    >
      <Controller
        control={form.control}
        name="displayUnit"
        render={({field}) => (
          <Field
            label="Price unit"
            error={errors.displayUnit?.message ?? fieldError(save.error, 'displayUnit')}
          >
            <FoodSelect
              value={field.value}
              onChange={field.onChange}
              options={options}
              disabled={units.isPending}
            />
          </Field>
        )}
      />
      <Field
        label="Grades"
        optional
        hint="Enter one grade per line."
        error={errors.grades?.message ?? fieldError(save.error, 'grades')}
      >
        <Textarea rows={3} {...form.register('grades')} />
      </Field>
      <Field
        label="Display grade"
        optional
        error={errors.displayGrade?.message ?? fieldError(save.error, 'displayGrade')}
      >
        <Input maxLength={60} {...form.register('displayGrade')} />
      </Field>
      <label className="flex min-h-12 items-center gap-2">
        <input type="checkbox" className="size-5" {...form.register('forecastEligible')} />
        Use this food in price forecasts
      </label>
      {profile?.status === 'CONFIRMED' ? (
        <p className="text-body-sm text-ink-muted">
          Submitting a new proposal pauses forecast eligibility until it is approved.
        </p>
      ) : null}
      <FoodSave
        label={profile ? 'Submit revised proposal' : 'Propose profile'}
        saving={save.isPending}
        saved={save.isSuccess}
        error={save.error ?? units.error}
        dirty={form.formState.isDirty}
        onDiscard={() => {
          save.reset();
          form.reset();
        }}
      />
    </form>
  );
}
