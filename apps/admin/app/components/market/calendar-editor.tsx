import {useEffect, useState} from 'react';

import {isApiError} from '@grov/api';
import {useMarketCommodities, useMarketCropCalendar, useSaveCropCalendar} from '@grov/hooks';
import {calendarStates, type CropCalendarEntry, type ProposeCropCalendarBody} from '@grov/models';
import {errorMessage} from '@grov/shared';
import {Alert, Button, Combobox, DialogContent, DialogTitle, Field, Textarea} from '@grov/ui';

import {calendarFieldErrors, phases} from '../../lib/market/calendar';
import {FoodSelect} from '../foods/food-fields';
import {PhasePainter} from './phase-painter';

interface EditorProps {
  row?: CropCalendarEntry;
  onSaved: (row: CropCalendarEntry) => void;
  onEdit: (row: CropCalendarEntry) => void;
}
export function CalendarEditor({row, onSaved, onEdit}: EditorProps) {
  const commodities = useMarketCommodities(!row);
  const [commodityId, setCommodity] = useState(row?.commodity.id ?? '');
  const [state, setState] = useState<ProposeCropCalendarBody['state'] | ''>('');
  const [season, setSeason] = useState<CropCalendarEntry['season']>(row?.season ?? 'MAIN');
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
  const match = existing.data?.pages
    .flatMap(page => page.data)
    .find(item => item.state === state && item.season === season);
  const errors = calendarFieldErrors(months);
  // The pickers search what is loaded, so every page is loaded up front (a few dozen commodities).
  const {hasNextPage, isFetchingNextPage, fetchNextPage} = commodities;
  useEffect(() => {
    if (!row && hasNextPage && !isFetchingNextPage) void fetchNextPage();
  }, [row, hasNextPage, isFetchingNextPage, fetchNextPage]);
  const lookingNext = existing.hasNextPage && !existing.isFetchingNextPage && !match;
  const findNext = existing.fetchNextPage;
  useEffect(() => {
    if (duplicate && lookingNext) void findNext();
  }, [duplicate, lookingNext, findNext]);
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
                  season,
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
            {row.commodity.name} ({row.commodity.code}) · {row.state} ·{' '}
            {row.season === 'SECOND' ? 'Second season' : 'Main season'}
          </p>
        ) : (
          <>
            <Field label="Commodity" error={error?.fieldError('commodityId')}>
              <Combobox
                value={commodityId || null}
                onChange={value => setCommodity(value ?? '')}
                options={choices
                  .map(c => ({
                    value: c.id,
                    label: c.name + ' (' + c.code + ')',
                    keywords: [c.code],
                  }))
                  .sort((x, y) => x.label.localeCompare(y.label))}
                loading={commodities.isFetching}
                placeholder="Choose a commodity"
                searchPlaceholder="Search commodities"
              />
            </Field>
            {commodities.isError && <Alert>{errorMessage(commodities.error)}</Alert>}
            <Field label="State" error={error?.fieldError('state')}>
              <Combobox
                value={state || null}
                onChange={value => setState(calendarStates.find(s => s === value) ?? '')}
                options={calendarStates.map(value => ({label: value, value}))}
                placeholder="Choose a state"
                searchPlaceholder="Search states"
              />
            </Field>
          </>
        )}
        {!row && (
          <Field
            label="Season"
            hint="Use the second season for a crop planted twice a year in this state."
            error={error?.fieldError('season')}
          >
            <FoodSelect
              value={season}
              onChange={setSeason}
              options={[
                {value: 'MAIN', label: 'Main season'},
                {value: 'SECOND', label: 'Second season'},
              ]}
            />
          </Field>
        )}
        {season === 'SECOND' && (
          <Alert>
            The supply model reads the main season only for now. A second season is kept, reviewed
            and approved here so the data is ready when the model can use it.
          </Alert>
        )}
        <div className="grid gap-4 rounded-md border border-line p-4">
          <p className="text-body-sm text-ink-muted">
            Pick the first month, then the last. The run goes forward from the first, so Nov then
            Feb is Nov to Feb.
          </p>
          {phases.map(phase => (
            <PhasePainter
              key={phase.field}
              phase={phase}
              selected={months[phase.field]}
              onChange={next => setMonths({...months, [phase.field]: next})}
              error={errors[phase.field] ?? error?.fieldError(phase.field)}
            />
          ))}
        </div>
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
              <p role="status" className="text-body-sm text-ink-muted">
                {existing.isFetching
                  ? 'Looking for the existing entry…'
                  : 'No existing entry found.'}
              </p>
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
