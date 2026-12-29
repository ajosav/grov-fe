import type {CropCalendarEntry} from '@grov/models';
import {Button, Tag} from '@grov/ui';

import {CropMonthStrip} from './crop-month-strip';

/** Shared by the column header and every row, so the twelve months line up down the page. */
export const calendarColumns = 'lg:grid-cols-[14rem_minmax(0,1fr)_16rem]';

/** DD/MM/YYYY, read from the text so no time zone can move the day. */
const updatedOn = (instant: string) => instant.slice(0, 10).split('-').reverse().join('/');

const confidenceTone = {LOW: 'estimate', MEDIUM: 'info', HIGH: 'success'} as const;

interface CalendarRowProps {
  row: CropCalendarEntry;
  /** Replaces "Food · State" where a group heading already says one of them. */
  heading?: string;
  manage: boolean;
  review: boolean;
  saving: boolean;
  onEdit: () => void;
  onApprove: () => void;
  onRetire: () => void;
}

export function CalendarRow({
  row,
  heading,
  manage,
  review,
  saving,
  onEdit,
  onApprove,
  onRetire,
}: CalendarRowProps) {
  const noHarvest = !row.harvestMonths.length;
  return (
    <li
      className={
        'admin-row-in grid gap-3 px-4 py-4 focus-within:bg-surface-sunken/60 lg:items-center ' +
        calendarColumns
      }
    >
      <div className="grid content-start gap-1.5">
        <h3 className="text-body font-semibold">
          {heading ?? row.commodity.name + ' · ' + row.state}
        </h3>
        <div className="flex flex-wrap items-center gap-2">
          <Tag tone={confidenceTone[row.confidence]}>
            {row.confidence.charAt(0) + row.confidence.slice(1).toLowerCase()} confidence
          </Tag>
          <span className="text-body-sm text-ink-muted">
            {row.season === 'SECOND' ? 'Second season' : 'Main season'} · Updated{' '}
            {updatedOn(row.updatedAt)}
          </span>
        </div>
      </div>
      <CropMonthStrip selection={row} months monthsClassName="lg:hidden" />
      <div className="flex flex-wrap items-center gap-2 lg:justify-end">
        {review && row.status === 'PROPOSED' && (
          <Button size="sm" disabled={noHarvest || saving} onClick={onApprove}>
            Approve
          </Button>
        )}
        {manage && (
          <Button size="sm" variant="outline" onClick={onEdit}>
            Edit
          </Button>
        )}
        {review && row.status !== 'RETIRED' && (
          <Button size="sm" variant="ghost" onClick={onRetire}>
            Retire
          </Button>
        )}
        {review && row.status === 'PROPOSED' && noHarvest && (
          <p className="w-full text-body-sm text-ink-muted lg:text-right">
            Add harvest months before approval.
          </p>
        )}
      </div>
      {(row.sources || row.basis) && (
        <details className="lg:col-span-3">
          <summary className="cursor-pointer text-body-sm underline underline-offset-4">
            Sources and basis
          </summary>
          <dl className="mt-2 grid gap-2 text-body-sm sm:grid-cols-[6rem_1fr]">
            {row.sources && (
              <>
                <dt className="text-ink-muted">Sources</dt>
                <dd className="max-w-prose whitespace-pre-line">{row.sources}</dd>
              </>
            )}
            {row.basis && (
              <>
                <dt className="text-ink-muted">Basis</dt>
                <dd className="max-w-prose whitespace-pre-line">{row.basis}</dd>
              </>
            )}
          </dl>
        </details>
      )}
    </li>
  );
}
