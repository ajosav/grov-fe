import {useState} from 'react';

import {isApiError} from '@grov/api';
import {useMarketCommodities, useMarketCropCalendar, useSaveCropCalendar} from '@grov/hooks';
import {calendarStates, type CropCalendarEntry, type ProposeCropCalendarBody} from '@grov/models';
import {errorMessage} from '@grov/shared';
import {Alert, Button, DialogContent, DialogTitle, Field, LoadMore, Textarea} from '@grov/ui';

import {MONTH_NAMES} from '../../lib/dashboard/season';
import {calendarFieldErrors, phases} from '../../lib/market/calendar';
import {FoodSelect} from '../foods/food-fields';

interface EditorProps {
  row?: CropCalendarEntry;
  onSaved: (row: CropCalendarEntry) => void;
  onEdit: (row: CropCalendarEntry) => void;
}
export function CalendarEditor({row, onSaved, onEdit}: EditorProps) {
  const commodities = useMarketCommodities(!row);
  const [commodityId, setCommodity] = useState(row?.commodity.id ?? '');
  const [state, setState] = useState<ProposeCropCalendarBody['state'] | ''>('');
  const [confidence, setConfidence] = useState<CropCalendarEntry['confidence']>(
    row?.confidence ?? 'LOW'
  );
  const [sources, setSources] = useState(row?.sources ?? '');
  const [basis, setBasis] = useState(row?.basis ?? '');
  const [months, setMonths] = useState({
    plantingMonths: row?.plantingMonths ?? [],
    harvestMonths: row?.harvestMonths ?? [],
    peakHarvestMonths: row?.peakHarvestMonths ?? [],
    leanMonths: row?.leanMonths ?? [],
  });
  const save = useSaveCropCalendar();
  const error = isApiError(save.error) ? save.error : undefined;
  const choices = commodities.data?.pages.flatMap(page => page.data) ?? [];
  const duplicate = error?.code === 'MARKET_CALENDAR_ENTRY_EXISTS';
  const code = choices.find(item => item.id === commodityId)?.code;
  const existing = useMarketCropCalendar({commodityCode: code}, duplicate && !!code);
  const match = existing.data?.pages.flatMap(page => page.data).find(item => item.state === state);
  const errors = calendarFieldErrors(months);
  return (
    <DialogContent layout="sheet">
      <DialogTitle>{row ? 'Edit calendar entry' : 'Propose a calendar entry'}</DialogTitle>
      <form
        className="grid gap-4"
        onSubmit={event => {
          event.preventDefault();
          if (Object.keys(errors).length || save.isPending) return;
          if (row) {
            save.mutate(
              {
                action: 'update',
                id: row.id,
                data: {
                  ...months,
                  confidence,
                  sources: sources.trim() || null,
                  basis: basis.trim() || null,
                },
              },
              {onSuccess: onSaved}
            );
          } else if (state && commodityId) {
            save.mutate(
              {
                action: 'propose',
                data: {
                  commodityId,
                  state,
                  ...months,
                  confidence,
                  sources: sources.trim() || undefined,
                  basis: basis.trim() || undefined,
                },
              },
              {onSuccess: onSaved}
            );
          }
        }}
      >
        {row ? (
          <p>
            {row.commodity.name} ({row.commodity.code}) · {row.state}
          </p>
        ) : (
          <>
            <Field label="Commodity" error={error?.fieldError('commodityId')}>
              <FoodSelect
                value={commodityId}
                onChange={setCommodity}
                options={choices.map(c => ({value: c.id, label: c.name + ' (' + c.code + ')'}))}
              />
            </Field>
            {commodities.isError && <Alert>{errorMessage(commodities.error)}</Alert>}
            <LoadMore
              hasMore={commodities.hasNextPage}
              loading={commodities.isFetchingNextPage}
              onLoadMore={() => void commodities.fetchNextPage()}
              label="Load more commodities"
            />
            <Field label="State" error={error?.fieldError('state')}>
              <FoodSelect
                value={state}
                onChange={setState}
                options={calendarStates.map(value => ({label: value, value}))}
              />
            </Field>
          </>
        )}
        {phases.map(({field, label}) => (
          <fieldset key={field}>
            <legend>{label} months</legend>
            <div className="grid grid-cols-4 gap-1 sm:grid-cols-6">
              {MONTH_NAMES.map((name, i) => {
                const month = i + 1;
                const pressed = months[field].includes(month);
                return (
                  <Button
                    key={name}
                    type="button"
                    variant={pressed ? 'primary' : 'outline'}
                    aria-label={name}
                    aria-pressed={pressed}
                    onClick={() =>
                      setMonths({
                        ...months,
                        [field]: pressed
                          ? months[field].filter(m => m !== month)
                          : [...months[field], month].sort((a, b) => a - b),
                      })
                    }
                  >
                    {name.slice(0, 3)}
                  </Button>
                );
              })}
            </div>
            {(errors[field] || error?.fieldError(field)) && (
              <p role="alert">{errors[field] ?? error?.fieldError(field)}</p>
            )}
          </fieldset>
        ))}
        <Field label="Confidence" error={error?.fieldError('confidence')}>
          <FoodSelect
            value={confidence}
            onChange={setConfidence}
            options={(['LOW', 'MEDIUM', 'HIGH'] as const).map(value => ({value, label: value}))}
          />
        </Field>
        <Field label="Sources" optional error={error?.fieldError('sources')}>
          <Textarea value={sources} maxLength={2000} onChange={e => setSources(e.target.value)} />
        </Field>
        <Field label="Basis" optional error={error?.fieldError('basis')}>
          <Textarea value={basis} maxLength={2000} onChange={e => setBasis(e.target.value)} />
        </Field>
        {row && row.status !== 'PROPOSED' && (
          <Alert>Saving returns this entry to Proposed. It will need approval again.</Alert>
        )}
        {save.isError && <Alert>{errorMessage(save.error)}</Alert>}
        {duplicate && (
          <>
            {existing.isError && <Alert>{errorMessage(existing.error)}</Alert>}
            {match ? (
              <Button type="button" onClick={() => onEdit(match)}>
                Edit existing entry
              </Button>
            ) : (
              <LoadMore
                hasMore={existing.hasNextPage}
                loading={existing.isFetchingNextPage}
                onLoadMore={() => void existing.fetchNextPage()}
                label="Find existing entry"
              />
            )}
          </>
        )}
        <Button
          type="submit"
          loading={save.isPending}
          disabled={!!Object.keys(errors).length || (!row && (!state || !commodityId))}
        >
          Save proposal
        </Button>
      </form>
    </DialogContent>
  );
}
