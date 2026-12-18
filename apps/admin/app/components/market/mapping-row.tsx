import {useState} from 'react';

import type {MarketMapping} from '@grov/models';
import {Badge, Button, Combobox, type ComboboxOption, Field, NumberInput} from '@grov/ui';

import {
  draftFromMapping,
  isValidKgPerUnit,
  type MappingDraft,
  sourceLabel,
  trimKg,
} from '../../lib/market/mappings';

interface MappingRowProps {
  row: MarketMapping;
  manage: boolean;
  options: ComboboxOption[];
  draft: MappingDraft;
  onDraft: (draft: MappingDraft) => void;
  /** The row above: its commodity and unit size, for "Same as above". */
  above: MappingDraft | null;
  /** Any save in flight: every row waits so two saves never race. */
  busy: boolean;
  /** This row is the one being saved. */
  saving: boolean;
  /** Focus just moved here after a save. */
  landed: boolean;
  onConfirm: (draft: MappingDraft) => void;
  onIgnore: () => void;
}

export function MappingRow({
  row,
  manage,
  options,
  draft,
  onDraft,
  above,
  busy,
  saving,
  landed,
  onConfirm,
  onIgnore,
}: MappingRowProps) {
  const [editing, setEditing] = useState(false);
  const controls = manage && (row.status === 'PROPOSED' || editing);
  const valid = !!draft.commodityId && isValidKgPerUnit(draft.kgPerUnit);
  const submit = () => {
    if (valid && !busy) onConfirm(draft);
  };
  return (
    <li
      data-mapping-row={row.id}
      className={
        'grid gap-3 px-4 py-3.5 focus-within:bg-surface-sunken/60 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] lg:items-start' +
        (landed ? ' admin-landed' : '')
      }
    >
      <div className="grid min-w-0 gap-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <Badge>{sourceLabel(row.sourceCode)}</Badge>
          <span className="text-body-sm text-ink-muted">
            {row.priceType.charAt(0) + row.priceType.slice(1).toLowerCase()}
          </span>
        </div>
        <p className="break-words text-body font-semibold">{row.externalCommodity}</p>
        <p className="break-words text-title-sm">
          <span className="sr-only">Unit: </span>
          {row.externalUnit}
        </p>
      </div>
      {controls ? (
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_8rem]">
          <Field label={`Commodity for ${row.externalCommodity} (${row.externalUnit})`} hideLabel>
            <Combobox
              options={options}
              value={draft.commodityId}
              onChange={commodityId => onDraft({...draft, commodityId})}
              placeholder="Choose commodity"
              searchPlaceholder="Search commodities"
            />
          </Field>
          <Field label={`kg per unit for ${row.externalCommodity} (${row.externalUnit})`} hideLabel>
            <NumberInput
              value={draft.kgPerUnit}
              onChange={kgPerUnit => onDraft({...draft, kgPerUnit})}
              decimals={3}
              maxIntegerDigits={6}
              placeholder="kg per unit"
              onKeyDown={event => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  submit();
                }
              }}
            />
          </Field>
          <div className="flex flex-wrap items-center gap-2 sm:col-span-2">
            <Button size="sm" disabled={!valid || busy} loading={saving} onClick={submit}>
              Confirm
            </Button>
            <Button size="sm" variant="outline" disabled={busy} onClick={onIgnore}>
              Ignore
            </Button>
            {above && (
              <Button size="sm" variant="ghost" disabled={busy} onClick={() => onDraft({...above})}>
                Same as above
              </Button>
            )}
            {editing && (
              <Button
                size="sm"
                variant="ghost"
                disabled={busy}
                onClick={() => {
                  onDraft(draftFromMapping(row));
                  setEditing(false);
                }}
              >
                Cancel
              </Button>
            )}
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2">
          {row.commodity ? (
            <p className="text-body">
              <span className="font-semibold">{row.commodity.name}</span>{' '}
              <span className="text-ink-muted">{row.commodity.code}</span>
              {row.kgPerUnit && (
                <span className="block text-body-sm text-ink-muted">
                  {trimKg(row.kgPerUnit)} kg (or litres) per unit
                </span>
              )}
            </p>
          ) : (
            <p className="text-body-sm text-ink-muted">
              {row.status === 'IGNORED' ? 'Ignored' : 'Not confirmed'}
            </p>
          )}
          {manage && row.status === 'CONFIRMED' && (
            <Button size="sm" variant="outline" onClick={() => setEditing(true)}>
              Edit
            </Button>
          )}
        </div>
      )}
    </li>
  );
}
