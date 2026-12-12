import {useEffect, useMemo, useState} from 'react';

import {Search} from 'lucide-react';
import {useSearchParams} from 'react-router';

import {type CalendarFilters} from '@grov/api';
import {
  useApproveSeededCalendar,
  useDebounce,
  useMarketCropCalendar,
  useMarketCropCalendarGroups,
  useSaveCropCalendar,
} from '@grov/hooks';
import {calendarStates, type CropCalendarEntry, PERMISSIONS} from '@grov/models';
import {errorMessage, PageHeader, usePermissions} from '@grov/shared';
import {
  Alert,
  Button,
  ConfirmDialog,
  Dialog,
  EmptyState,
  Input,
  LoadMore,
  Segmented,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Skeleton,
  toast,
} from '@grov/ui';

import {lagosMonth} from '../../lib/dashboard/season';
import {PageFrame} from '../common/page-frame';
import {CalendarEditor} from './calendar-editor';
import {calendarColumns, CalendarRow} from './calendar-row';
import {CropCalendarTabs} from './crop-calendar-tabs';
import {CropMonthHeader, PhaseLegend} from './crop-month-strip';
import {EntryGroupSection} from './entry-group';
import {SeasonGuide} from './season-guide';
import {StanceLegend} from './season-ribbon';

const statuses = ['PROPOSED', 'APPROVED', 'RETIRED'] as const;
const ALL = 'ALL';
const statusOptions: {value: (typeof statuses)[number] | typeof ALL; label: string}[] = [
  ...statuses.map(value => ({value, label: value.charAt(0) + value.slice(1).toLowerCase()})),
  {value: ALL, label: 'All'},
];
const groupings = ['food', 'state', 'none'] as const;
const seasons = ['MAIN', 'SECOND'] as const;
const confidences = ['LOW', 'MEDIUM', 'HIGH'] as const;
const ANY = 'any';
const label = (value: string) => value.charAt(0) + value.slice(1).toLowerCase();

interface FilterSelectProps {
  name: string;
  value: string | undefined;
  options: readonly {value: string; label: string}[];
  onChange: (value: string | undefined) => void;
}
function FilterSelect({name, value, options, onChange}: FilterSelectProps) {
  return (
    <Select value={value ?? ANY} onValueChange={v => onChange(v === ANY ? undefined : v)}>
      <SelectTrigger aria-label={name} className="h-9 w-40">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={ANY}>{'Any ' + name.toLowerCase()}</SelectItem>
        {options.map(option => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

interface EntryRowsProps {
  rows: CropCalendarEntry[];
  /** Lead each row with the food (rows grouped by state); otherwise the state leads. */
  heading: boolean;
  manage: boolean;
  review: boolean;
  saving: boolean;
  onEdit: (row: CropCalendarEntry) => void;
  onApprove: (row: CropCalendarEntry) => void;
  onRetire: (row: CropCalendarEntry) => void;
}

function EntryRows({
  rows,
  heading,
  manage,
  review,
  saving,
  onEdit,
  onApprove,
  onRetire,
}: EntryRowsProps) {
  return (
    <ul className="divide-y divide-line">
      {rows.map(row => (
        <CalendarRow
          key={row.id}
          row={row}
          heading={heading ? row.commodity.name : undefined}
          manage={manage}
          review={review}
          saving={saving}
          onEdit={() => onEdit(row)}
          onApprove={() => onApprove(row)}
          onRetire={() => onRetire(row)}
        />
      ))}
    </ul>
  );
}

/** The entries of one opened group, fetched on demand. */
function GroupEntries({
  filters,
  ...rest
}: Omit<EntryRowsProps, 'rows'> & {filters: CalendarFilters}) {
  const list = useMarketCropCalendar(filters);
  const rows = list.data?.pages.flatMap(page => page.data) ?? [];
  if (list.isPending)
    return (
      <div role="status" aria-label="Loading entries" className="p-3">
        <Skeleton className="h-16" />
      </div>
    );
  if (list.isError) return <Alert className="m-3">{errorMessage(list.error)}</Alert>;
  return (
    <>
      <EntryRows rows={rows} {...rest} />
      <LoadMore
        className="border-t border-line p-3"
        hasMore={list.hasNextPage}
        loading={list.isFetchingNextPage}
        onLoadMore={() => void list.fetchNextPage()}
      />
    </>
  );
}

export function CropCalendarPage({view}: {view: 'guide' | 'review'}) {
  const [params, setParams] = useSearchParams();
  const group = groupings.find(g => g === params.get('group')) ?? 'food';
  const rawStatus = params.get('status');
  const status =
    rawStatus === ALL ? undefined : (statuses.find(s => s === rawStatus) ?? 'PROPOSED');
  const state = calendarStates.find(s => s === params.get('state'));
  const season = seasons.find(s => s === params.get('season'));
  const confidence = confidences.find(c => c === params.get('confidence'));
  const urlQuery = params.get('q') ?? '';
  const patchParams = (patch: Record<string, string | undefined>) =>
    setParams(
      prev => {
        const next = new URLSearchParams(prev);
        for (const [key, value] of Object.entries(patch)) {
          if (value) next.set(key, value);
          else next.delete(key);
        }
        return next;
      },
      {replace: true, preventScrollReset: true}
    );
  const selectStatus = (value: CropCalendarEntry['status'] | typeof ALL) =>
    patchParams({status: value});
  // Typing updates the box at once and the URL (and so the request) after a pause.
  const [text, setText] = useState(urlQuery);
  const q = useDebounce(text.trim(), 300);
  useEffect(() => {
    if (q !== urlQuery.trim()) patchParams({q: q || undefined});
    // eslint-disable-next-line react-hooks/exhaustive-deps -- patchParams only wraps setParams
  }, [q, urlQuery]);
  const filtered = !!(state || q || (view === 'review' && (season || confidence)));
  const filters = {status, state, season, confidence, q: q || undefined};
  const flat = view === 'review' && group === 'none';
  const list = useMarketCropCalendar(filters, flat);
  const groupList = useMarketCropCalendarGroups(
    {...filters, groupBy: group === 'state' ? 'state' : 'food'},
    view === 'review' && !flat
  );
  const groups = groupList.data?.pages.flatMap(page => page.data) ?? [];
  const reviewList = flat ? list : groupList;
  // The guide reads every entry for a crop, so it loads all pages (a few hundred rows at most).
  const guideList = useMarketCropCalendar({state, q: q || undefined}, view === 'guide');
  const {hasNextPage, isFetchingNextPage, fetchNextPage} = guideList;
  useEffect(() => {
    if (view === 'guide' && hasNextPage && !isFetchingNextPage) void fetchNextPage();
  }, [view, hasNextPage, isFetchingNextPage, fetchNextPage]);
  const guideRows = guideList.data?.pages.flatMap(page => page.data) ?? [];
  const guideLoading = guideList.isPending || !!hasNextPage;
  const toReview = guideRows.filter(row => row.status === 'PROPOSED').length;
  const month = useMemo(() => lagosMonth(new Date()), []);
  const save = useSaveCropCalendar();
  const approveSeeded = useApproveSeededCalendar();
  const [confirmSeeded, setConfirmSeeded] = useState(false);
  const {can} = usePermissions();
  const manage = can(PERMISSIONS.MARKET.DATA_MANAGE);
  const review = can(PERMISSIONS.MARKET.CALENDAR_APPROVE);
  const [editor, setEditor] = useState<CropCalendarEntry | 'new' | null>(null);
  const [retire, setRetire] = useState<CropCalendarEntry | null>(null);
  const rows = list.data?.pages.flatMap(page => page.data) ?? [];
  const itemCount = flat ? rows.length : groups.length;
  const saved = (row: CropCalendarEntry) => {
    setEditor(null);
    setRetire(null);
    if (view === 'review' && status && status !== row.status) selectStatus(row.status);
    toast.success('Calendar entry is ' + row.status.toLowerCase() + '.');
  };
  const toolbar = (
    <div className="flex flex-wrap items-center gap-2">
      <div className="relative w-full sm:w-64">
        <Search
          aria-hidden
          className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-muted"
        />
        <Input
          type="search"
          aria-label="Search calendar"
          placeholder="Search food or state"
          autoComplete="off"
          maxLength={60}
          className="h-9 pl-9"
          value={text}
          onChange={event => setText(event.target.value)}
        />
      </div>
      <FilterSelect
        name="State"
        value={state}
        options={calendarStates.map(value => ({value, label: value}))}
        onChange={value => patchParams({state: value})}
      />
      {view === 'review' && (
        <>
          <FilterSelect
            name="Season"
            value={season}
            options={seasons.map(value => ({value, label: label(value) + ' season'}))}
            onChange={value => patchParams({season: value})}
          />
          <FilterSelect
            name="Confidence"
            value={confidence}
            options={confidences.map(value => ({value, label: label(value)}))}
            onChange={value => patchParams({confidence: value})}
          />
        </>
      )}
      {filtered && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            setText('');
            patchParams({q: undefined, state: undefined, season: undefined, confidence: undefined});
          }}
        >
          Clear filters
        </Button>
      )}
    </div>
  );
  return (
    <PageFrame
      header={
        <PageHeader
          title="Crop calendar"
          description={
            view === 'guide'
              ? 'When to stock, hold and sell each food, read from the planting and harvest calendar.'
              : 'Only approved entries feed the supply model. Editing returns an entry to Proposed. Supply assessments update on the next model run.'
          }
          actions={
            <>
              {review && (
                <Button variant="outline" onClick={() => setConfirmSeeded(true)}>
                  Approve seeded entries
                </Button>
              )}
              {manage && <Button onClick={() => setEditor('new')}>Propose entry</Button>}
            </>
          }
        />
      }
      tabs={<CropCalendarTabs reviewCount={!filtered ? toReview : 0} />}
    >
      {view === 'guide' ? (
        guideList.isError ? (
          <Alert>{errorMessage(guideList.error)}</Alert>
        ) : guideLoading ? (
          <div role="status" aria-label="Loading crop calendars">
            <Skeleton className="h-24" />
          </div>
        ) : (
          <SeasonGuide
            entries={guideRows}
            filtered={filtered}
            month={month}
            toolbar={toolbar}
            legend={<StanceLegend />}
            onPropose={manage ? () => setEditor('new') : undefined}
          />
        )
      ) : (
        <div className="grid gap-3">
          {toolbar}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <Segmented
                label="Calendar status"
                size="sm"
                value={status ?? ALL}
                options={statusOptions}
                onChange={selectStatus}
              />
              <Segmented
                label="Group by"
                size="sm"
                value={group}
                options={[
                  {value: 'food', label: 'By food'},
                  {value: 'state', label: 'By state'},
                  {value: 'none', label: 'No grouping'},
                ]}
                onChange={value => patchParams({group: value === 'food' ? undefined : value})}
              />
            </div>
            <PhaseLegend />
          </div>
          {reviewList.isPending ? (
            <div role="status" aria-label="Loading calendar entries">
              <Skeleton className="h-24" />
            </div>
          ) : reviewList.isError ? (
            <Alert>{errorMessage(reviewList.error)}</Alert>
          ) : !itemCount ? (
            <EmptyState
              title={
                filtered
                  ? 'No calendar entries match these filters'
                  : 'No ' + (status ? status.toLowerCase() + ' ' : '') + 'calendar entries'
              }
            />
          ) : (
            <div className="overflow-hidden rounded-md border border-line bg-surface">
              <div
                aria-hidden="true"
                className={
                  'hidden border-b border-line px-4 py-2 text-chip text-ink-muted lg:grid ' +
                  calendarColumns
                }
              >
                <span>Food and state</span>
                <CropMonthHeader />
                <span />
              </div>
              {flat ? (
                <EntryRows
                  rows={rows}
                  heading={false}
                  manage={manage}
                  review={review}
                  saving={save.isPending}
                  onEdit={setEditor}
                  onApprove={row =>
                    save.mutate({action: 'approve', id: row.id}, {onSuccess: saved})
                  }
                  onRetire={row => {
                    save.reset();
                    setRetire(row);
                  }}
                />
              ) : (
                groups.map(entryGroup => (
                  <EntryGroupSection
                    key={entryGroup.title}
                    group={entryGroup}
                    strip={group === 'food'}
                    defaultOpen={groups.length === 1 || !!q}
                  >
                    {() => (
                      <GroupEntries
                        // The same filters as the group, so what opens always matches its counts.
                        filters={{
                          ...filters,
                          ...(group === 'state'
                            ? {state: entryGroup.title as CropCalendarEntry['state']}
                            : {food: entryGroup.title}),
                        }}
                        heading={group === 'state'}
                        manage={manage}
                        review={review}
                        saving={save.isPending}
                        onEdit={setEditor}
                        onApprove={row =>
                          save.mutate({action: 'approve', id: row.id}, {onSuccess: saved})
                        }
                        onRetire={row => {
                          save.reset();
                          setRetire(row);
                        }}
                      />
                    )}
                  </EntryGroupSection>
                ))
              )}
              <LoadMore
                className="border-t border-line p-3"
                hasMore={reviewList.hasNextPage}
                loading={reviewList.isFetchingNextPage}
                onLoadMore={() => void reviewList.fetchNextPage()}
              />
            </div>
          )}
        </div>
      )}
      {save.isError && !retire && <Alert>{errorMessage(save.error)}</Alert>}
      <Dialog
        open={!!editor && manage}
        onOpenChange={open => {
          if (!open) setEditor(null);
        }}
      >
        {editor && manage && (
          <CalendarEditor
            key={editor === 'new' ? 'new' : editor.id}
            row={editor === 'new' ? undefined : editor}
            onEdit={setEditor}
            onSaved={saved}
          />
        )}
      </Dialog>
      <ConfirmDialog
        open={confirmSeeded && review}
        title="Approve all seeded entries?"
        description="These entries come from public sources and most are low confidence. Approving them lets the supply model read them now. Entries someone has edited are skipped, and you can edit or retire any entry afterwards."
        confirmLabel="Approve seeded entries"
        loading={approveSeeded.isPending}
        onOpenChange={open => {
          if (!open) {
            setConfirmSeeded(false);
            approveSeeded.reset();
          }
        }}
        onConfirm={() =>
          approveSeeded.mutate(undefined, {
            onSuccess: result => {
              setConfirmSeeded(false);
              patchParams({view: 'review', status: 'APPROVED'});
              toast.success(
                'Approved ' +
                  result.approved +
                  (result.approved === 1 ? ' entry' : ' entries') +
                  (result.skipped.length ? '. ' + result.skipped.length + ' skipped.' : '.')
              );
            },
          })
        }
      >
        {approveSeeded.isError && <Alert>{errorMessage(approveSeeded.error)}</Alert>}
      </ConfirmDialog>
      <ConfirmDialog
        open={!!retire && review}
        title="Retire this calendar entry?"
        description="The supply model will stop reading this entry."
        confirmLabel="Retire entry"
        loading={save.isPending}
        onOpenChange={open => {
          if (!open) setRetire(null);
        }}
        onConfirm={() => {
          if (retire) save.mutate({action: 'retire', id: retire.id}, {onSuccess: saved});
        }}
      >
        {save.isError && <Alert>{errorMessage(save.error)}</Alert>}
      </ConfirmDialog>
    </PageFrame>
  );
}
