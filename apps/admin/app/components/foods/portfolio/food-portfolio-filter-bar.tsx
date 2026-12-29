import {Columns3, Search, SlidersHorizontal, X} from 'lucide-react';

import type {AdminStoreOption, FoodGroup} from '@pikazz/models';
import {
  Badge,
  Button,
  Checkbox,
  Field,
  Input,
  Label,
  PeriodPicker,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@pikazz/ui';

import {FOOD_GROUP_LABEL, FOOD_STATUS} from '../../../lib/foods/food-labels';
import {
  activeFilterCount,
  FOOD_COLUMNS,
  FOOD_LENS_LABEL,
  FOOD_LENSES,
  type FoodColumnKey,
  type FoodLens,
  type FoodPortfolioState,
} from '../../../lib/foods/food-portfolio-view';
import {StoreFilter} from '../../common/store-filter';

const ANY = 'any';

interface FilterSelectProps<T extends string> {
  label: string;
  value: T | undefined;
  options: {value: T; label: string}[];
  onChange: (value: T | undefined) => void;
  anyLabel?: string;
}

function FilterSelect<T extends string>({
  label,
  value,
  options,
  onChange,
  anyLabel = 'Any',
}: FilterSelectProps<T>) {
  return (
    <Field label={label}>
      <Select value={value ?? ANY} onValueChange={v => onChange(v === ANY ? undefined : (v as T))}>
        <SelectTrigger className="h-10">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ANY}>{anyLabel}</SelectItem>
          {options.map(option => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  );
}

export interface FoodPortfolioFilterBarProps {
  /** The search box text; the page debounces it into the URL. */
  text: string;
  onTextChange: (text: string) => void;
  state: FoodPortfolioState;
  onChange: (patch: Partial<FoodPortfolioState>) => void;
  stores: readonly AdminStoreOption[] | undefined;
  hidden: FoodColumnKey[];
  onHidden: (hidden: FoodColumnKey[]) => void;
}

/** Search, filters, location and period. The page keeps all of it in the URL. */
export function FoodPortfolioFilterBar({
  text,
  onTextChange,
  state,
  onChange,
  stores,
  hidden,
  onHidden,
}: FoodPortfolioFilterBarProps) {
  const active = activeFilterCount(state) + (state.lens === 'all' ? 0 : 1);
  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-line p-3">
      <div className="relative w-full sm:w-64">
        <Search
          aria-hidden
          className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-muted"
        />
        <Input
          type="search"
          aria-label="Search foods"
          placeholder="Search in any language"
          autoComplete="off"
          maxLength={120}
          className="h-9 pl-9"
          value={text}
          onChange={event => onTextChange(event.target.value)}
        />
      </div>

      <Popover>
        <PopoverTrigger asChild>
          <Button variant="outline" size="sm">
            <SlidersHorizontal aria-hidden /> Filters
            {active ? <Badge tone="flame">{active}</Badge> : null}
          </Button>
        </PopoverTrigger>
        <PopoverContent align="start" className="grid w-80 gap-3 p-4">
          <FilterSelect<FoodLens>
            label="View"
            value={state.lens === 'all' ? undefined : state.lens}
            onChange={lens => onChange({lens: lens ?? 'all'})}
            anyLabel="All foods"
            options={FOOD_LENSES.filter(lens => lens !== 'all').map(value => ({
              value,
              label: FOOD_LENS_LABEL[value],
            }))}
          />
          <FilterSelect<FoodGroup>
            label="Food group"
            value={state.foodGroup}
            onChange={foodGroup => onChange({foodGroup})}
            anyLabel="Every group"
            options={(Object.keys(FOOD_GROUP_LABEL) as FoodGroup[]).map(value => ({
              value,
              label: FOOD_GROUP_LABEL[value],
            }))}
          />
          <FilterSelect
            label="Status"
            value={state.status}
            onChange={status => onChange({status})}
            anyLabel="Active and candidate"
            options={(['ACTIVE', 'CANDIDATE', 'RETIRED'] as const).map(value => ({
              value,
              label: FOOD_STATUS[value].label,
            }))}
          />
          <FilterSelect
            label="Season"
            value={state.seasonStatus}
            onChange={seasonStatus => onChange({seasonStatus})}
            options={[
              {value: 'ALL_YEAR', label: 'All year'},
              {value: 'TAGGED', label: 'Seasonal (months set)'},
              {value: 'FROM_SOURCE', label: 'Follows a source'},
              {value: 'UNSET', label: 'Not set'},
            ]}
          />
          <FilterSelect
            label="Made from"
            value={state.derived ? 'derived' : undefined}
            onChange={value => onChange({derived: value ? true : undefined})}
            anyLabel="Any food"
            options={[{value: 'derived', label: 'Made from another food'}]}
          />
          <FilterSelect
            label="Market profile"
            value={state.commodity}
            onChange={commodity => onChange({commodity})}
            options={[
              {value: 'confirmed', label: 'Approved'},
              {value: 'proposed', label: 'Awaiting approval'},
              {value: 'none', label: 'None yet'},
            ]}
          />
          {active ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={() =>
                onChange({
                  lens: 'all',
                  foodGroup: undefined,
                  status: undefined,
                  seasonStatus: undefined,
                  derived: undefined,
                  commodity: undefined,
                })
              }
            >
              <X aria-hidden /> Clear filters
            </Button>
          ) : null}
        </PopoverContent>
      </Popover>

      <StoreFilter
        value={state.storeId}
        stores={stores}
        onChange={storeId => onChange({storeId})}
      />
      <PeriodPicker value={state.period} onChange={period => onChange({period})} />

      <div className="ml-auto flex items-center gap-2">
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline" size="sm">
              <Columns3 aria-hidden /> Columns
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="grid w-56 gap-2 p-3">
            {FOOD_COLUMNS.map(column => {
              const id = `food-col-${column.key}`;
              const shown = !hidden.includes(column.key);
              return (
                <div key={column.key} className="flex items-center gap-2">
                  <Checkbox
                    id={id}
                    checked={shown}
                    onCheckedChange={checked =>
                      onHidden(
                        checked ? hidden.filter(k => k !== column.key) : [...hidden, column.key]
                      )
                    }
                  />
                  <Label htmlFor={id} className="text-body-sm">
                    {column.label}
                  </Label>
                </div>
              );
            })}
          </PopoverContent>
        </Popover>
      </div>
    </div>
  );
}
