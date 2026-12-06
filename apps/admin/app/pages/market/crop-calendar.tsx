import {useState} from 'react';

import {useSearchParams} from 'react-router';

import {useMarketCropCalendar, useSaveCropCalendar} from '@grov/hooks';
import {appConfig, type CropCalendarEntry, PERMISSIONS} from '@grov/models';
import {errorMessage, PageHeader, usePermissions} from '@grov/shared';
import {
  Alert,
  Badge,
  Button,
  ConfirmDialog,
  Dialog,
  EmptyState,
  LoadMore,
  Panel,
  Skeleton,
  toast,
} from '@grov/ui';

import {CalendarEditor} from '../../components/market/calendar-editor';
import {CropMonthStrip} from '../../components/market/crop-month-strip';

export const handle = {requires: {allOf: [PERMISSIONS.MARKET.DATA_VIEW]}};
export const meta = () => [{title: 'Crop calendar · ' + appConfig.brandName + ' admin'}];
const statuses = ['PROPOSED', 'APPROVED', 'RETIRED'] as const;
export default function CropCalendar() {
  const [params, setParams] = useSearchParams();
  const status = statuses.find(s => s === params.get('status')) ?? 'PROPOSED';
  const selectStatus = (value: CropCalendarEntry['status']) =>
    setParams(prev => {
      const next = new URLSearchParams(prev);
      next.set('status', value);
      return next;
    });
  const list = useMarketCropCalendar({status});
  const save = useSaveCropCalendar();
  const {can} = usePermissions();
  const manage = can(PERMISSIONS.MARKET.DATA_MANAGE);
  const review = can(PERMISSIONS.MARKET.CALENDAR_APPROVE);
  const [editor, setEditor] = useState<CropCalendarEntry | 'new' | null>(null);
  const [retire, setRetire] = useState<CropCalendarEntry | null>(null);
  const rows = list.data?.pages.flatMap(page => page.data) ?? [];
  const saved = (row: CropCalendarEntry) => {
    setEditor(null);
    setRetire(null);
    selectStatus(row.status);
    toast.success('Calendar entry is ' + row.status.toLowerCase() + '.');
  };
  return (
    <>
      <PageHeader
        title="Crop calendar"
        description="Only approved entries feed the supply model. Editing returns an entry to Proposed. Supply assessments update on the next model run."
        actions={manage && <Button onClick={() => setEditor('new')}>Propose entry</Button>}
      />
      <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Calendar status">
        {statuses.map(s => (
          <Button
            variant={status === s ? 'primary' : 'outline'}
            key={s}
            aria-pressed={status === s}
            onClick={() => selectStatus(s)}
          >
            {s[0] + s.slice(1).toLowerCase()}
          </Button>
        ))}
      </div>
      {list.isPending ? (
        <div role="status" aria-label="Loading calendar entries">
          <Skeleton className="h-24" />
        </div>
      ) : list.isError ? (
        <Alert>{errorMessage(list.error)}</Alert>
      ) : !rows.length ? (
        <EmptyState title={'No ' + status.toLowerCase() + ' calendar entries'} />
      ) : (
        <div className="grid gap-3">
          {rows.map(row => (
            <Panel
              key={row.id}
              title={row.commodity.name + ' · ' + row.state}
              description={
                'Updated ' +
                row.updatedAt.slice(0, 10) +
                ' · ' +
                row.confidence.toLowerCase() +
                ' confidence'
              }
              actions={<Badge>{row.status}</Badge>}
            >
              <CropMonthStrip selection={row} />
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {manage && (
                  <Button variant="outline" onClick={() => setEditor(row)}>
                    Edit
                  </Button>
                )}
                {review && row.status === 'PROPOSED' && (
                  <>
                    <Button
                      disabled={!row.harvestMonths.length || save.isPending}
                      onClick={() =>
                        save.mutate({action: 'approve', id: row.id}, {onSuccess: saved})
                      }
                    >
                      Approve
                    </Button>
                    {!row.harvestMonths.length && <span>Add harvest months before approval.</span>}
                  </>
                )}
                {review && row.status !== 'RETIRED' && (
                  <Button
                    variant="outline"
                    onClick={() => {
                      save.reset();
                      setRetire(row);
                    }}
                  >
                    Retire
                  </Button>
                )}
              </div>
            </Panel>
          ))}
          <LoadMore
            hasMore={list.hasNextPage}
            loading={list.isFetchingNextPage}
            onLoadMore={() => void list.fetchNextPage()}
          />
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
    </>
  );
}
