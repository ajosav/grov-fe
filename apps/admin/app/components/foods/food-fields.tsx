import type {ComponentProps, ReactNode} from 'react';

import {isApiError} from '@pikazz/api';
import type {Food, FoodGroup, FoodSeasonStatus, FoodStatus, Unit} from '@pikazz/models';
import {errorMessage} from '@pikazz/shared';
import {
  Alert,
  Button,
  Field,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@pikazz/ui';

import {MONTH_LABELS, MONTH_NAMES} from '../../lib/dashboard/season';
import {seasonText} from '../../lib/foods/food-labels';

export const FOOD_GROUPS = [
  'GRAIN',
  'TUBER_ROOT',
  'LEGUME',
  'VEGETABLE',
  'LEAFY_GREEN',
  'FRUIT',
  'MEAT',
  'FISH_SEAFOOD',
  'EGG',
  'DAIRY',
  'OIL_FAT',
  'SEED_NUT',
  'SPICE_SEASONING',
  'SUGAR_SWEET',
  'BEVERAGE',
  'OTHER',
] as const satisfies readonly FoodGroup[];
export const FOOD_STATUSES = [
  'CANDIDATE',
  'ACTIVE',
  'RETIRED',
] as const satisfies readonly FoodStatus[];
export const SEASON_STATUSES = [
  'UNSET',
  'ALL_YEAR',
  'TAGGED',
] as const satisfies readonly FoodSeasonStatus[];
export const SEASON_LABEL: Record<FoodSeasonStatus, string> = {
  UNSET: 'Not set',
  ALL_YEAR: 'All year',
  TAGGED: 'Selected months',
  FROM_SOURCE: 'Follows its source',
};
export function foodLabel(value: string) {
  const label = value.toLowerCase().replaceAll('_', ' ');
  return label.charAt(0).toUpperCase() + label.slice(1);
}

/** Pending approval draws attention (flame); confirmed is status green. */
export function commodityTone(status: string) {
  return status === 'CONFIRMED' ? 'leaf' : 'flame';
}

export function foodSeasonLabel(
  food: Pick<
    Food,
    | 'seasonStatus'
    | 'seasonMonths'
    | 'effectiveSeasonStatus'
    | 'effectiveSeasonMonths'
    | 'sourceFood'
  >
) {
  if (food.seasonStatus === 'FROM_SOURCE') {
    const months = seasonText(food.effectiveSeasonStatus, food.effectiveSeasonMonths);
    return `Follows ${food.sourceFood?.name ?? 'its source'}: ${months}`;
  }
  return food.seasonStatus === 'TAGGED'
    ? food.seasonMonths?.map(month => MONTH_LABELS[month - 1]).join(', ')
    : SEASON_LABEL[food.seasonStatus];
}

export function foodOptions<T extends string>(values: readonly T[]) {
  return values.map(value => ({value, label: foodLabel(value)}));
}

export function baseUnitOptions(units: Unit[], current?: string) {
  return units
    .filter(
      unit =>
        unit.code === current ||
        (unit.active && unit.kind === 'STANDARD' && Number(unit.toBase) === 1)
    )
    .map(unit => ({value: unit.code, label: unit.name}));
}

interface FoodSelectProps<T extends string> extends Pick<
  ComponentProps<typeof SelectTrigger>,
  'id' | 'aria-describedby' | 'aria-invalid'
> {
  value: T;
  onChange: (value: T) => void;
  options: readonly {value: T; label: string}[];
  placeholder?: string;
  disabled?: boolean;
}

export function FoodSelect<T extends string>({
  value,
  onChange,
  options,
  placeholder = 'Choose an option',
  disabled,
  ...trigger
}: FoodSelectProps<T>) {
  return (
    <Select
      value={value}
      onValueChange={next => {
        const option = options.find(item => item.value === next);
        if (option) onChange(option.value);
      }}
      disabled={disabled}
    >
      <SelectTrigger {...trigger}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {options.map(option => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export interface FoodSeasonSelection {
  seasonStatus: FoodSeasonStatus;
  seasonMonths: number[];
}

interface FoodSeasonFieldsProps {
  value: FoodSeasonSelection;
  onChange: (value: FoodSeasonSelection) => void;
  error?: string;
  /** Name of the food this one is made from; adds the "Follows …" choice. */
  followSource?: string;
}

export function FoodSeasonFields({value, onChange, error, followSource}: FoodSeasonFieldsProps) {
  const modes: FoodSeasonStatus[] = [
    ...(followSource ? ['FROM_SOURCE' as const] : []),
    ...SEASON_STATUSES,
  ];
  return (
    <div className="grid gap-3">
      <Field label="Season" error={value.seasonStatus === 'TAGGED' ? undefined : error}>
        <FoodSelect
          value={value.seasonStatus}
          onChange={seasonStatus => onChange({...value, seasonStatus})}
          options={modes.map(status => ({
            value: status,
            label: status === 'FROM_SOURCE' ? `Follows ${followSource}` : SEASON_LABEL[status],
          }))}
        />
      </Field>
      {value.seasonStatus === 'TAGGED' ? (
        <fieldset className="grid gap-2">
          <legend className="mb-2 text-label">Months in season</legend>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
            {MONTH_NAMES.map((month, index) => {
              const monthNumber = index + 1;
              const selected = value.seasonMonths.includes(monthNumber);
              return (
                <Button
                  key={month}
                  type="button"
                  variant={selected ? 'primary' : 'outline'}
                  aria-label={month}
                  aria-pressed={selected}
                  onClick={() =>
                    onChange({
                      ...value,
                      seasonMonths: selected
                        ? value.seasonMonths.filter(item => item !== monthNumber)
                        : [...value.seasonMonths, monthNumber].sort((a, b) => a - b),
                    })
                  }
                >
                  {month.slice(0, 3)}
                </Button>
              );
            })}
          </div>
          {error ? (
            <span role="alert" className="text-body-sm text-danger">
              {error}
            </span>
          ) : null}
        </fieldset>
      ) : null}
    </div>
  );
}

export function saveSeason(value: FoodSeasonSelection) {
  return {
    seasonStatus: value.seasonStatus,
    seasonMonths: value.seasonStatus === 'TAGGED' ? value.seasonMonths : null,
  };
}

export function fieldError(error: unknown, key: string) {
  return isApiError(error) ? (error.fieldError(key) ?? undefined) : undefined;
}

export function FoodFormError({error}: {error: unknown}) {
  if (!error) return null;
  const fields = isApiError(error) ? Object.values(error.fieldErrors).flat() : [];
  return (
    <Alert tone="danger">
      {errorMessage(error)}
      {fields.length ? (
        <ul className="list-disc pl-5">
          {[...new Set(fields)].map(text => (
            <li key={text}>{text}</li>
          ))}
        </ul>
      ) : null}
    </Alert>
  );
}

interface FoodSaveProps {
  label: ReactNode;
  saving: boolean;
  saved: boolean;
  error: unknown;
  /** Pass with `onDiscard` for the shared "Unsaved changes" bar (same as SaveBar). */
  dirty?: boolean;
  onDiscard?: () => void;
}

export function FoodSave({label, saving, saved, error, dirty, onDiscard}: FoodSaveProps) {
  const tracked = dirty !== undefined && onDiscard !== undefined;
  return (
    <>
      <FoodFormError error={error} />
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" loading={saving} disabled={tracked && !dirty}>
          {label}
        </Button>
        {tracked ? (
          <>
            <Button type="button" variant="ghost" disabled={!dirty || saving} onClick={onDiscard}>
              Discard changes
            </Button>
            <span role="status" className="text-body-sm">
              {dirty ? (
                <span className="admin-settle inline-flex items-center gap-2 font-semibold text-ink">
                  <span
                    aria-hidden
                    className="admin-ping size-2 rounded-pill bg-flame [--ping:var(--flame)]"
                  />
                  Unsaved changes
                </span>
              ) : saved ? (
                <span className="text-ink-muted">Saved</span>
              ) : (
                <span className="text-ink-muted">Nothing to save.</span>
              )}
            </span>
          </>
        ) : saved ? (
          <span role="status" className="text-body-sm text-ink-muted">
            Saved
          </span>
        ) : null}
      </div>
    </>
  );
}
