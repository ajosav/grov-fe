import {cn} from '@grov/ui';

import {lagosMonth} from '../../lib/dashboard/season';
import {
  calendarBar,
  calendarCells,
  type CalendarSelection,
  phases,
} from '../../lib/market/calendar';

/**
 * Phase colours, shared by the list, the legend and the editor. Colour never carries the meaning
 * alone: each run starts with its letter mark, lean is hatched, and every row has the months in
 * words for screen readers.
 */
export const phaseFill = {
  peakHarvestMonths: 'bg-flame text-on-bright',
  harvestMonths: 'bg-flame-tint text-flame-strong',
  plantingMonths: 'bg-sky-tint text-sky-strong',
  leanMonths:
    'bg-[repeating-linear-gradient(135deg,var(--line-strong)_0_2px,transparent_2px_6px)] text-ink',
} as const;

const markOf = Object.fromEntries(phases.map(({field, mark}) => [field, mark]));
const LETTERS = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];

/** Month letters above a bar. The current month is the one to read the season from. */
export function CropMonthHeader({className}: {className?: string}) {
  const now = lagosMonth(new Date()) - 1;
  return (
    <div
      aria-hidden="true"
      className={cn('grid grid-cols-12 gap-px text-center text-chip text-ink-muted', className)}
    >
      {LETTERS.map((letter, index) => (
        <span key={index} className={cn(index === now && 'font-bold text-flame-strong')}>
          {letter}
        </span>
      ))}
    </div>
  );
}

export function PhaseLegend({className}: {className?: string}) {
  return (
    <ul
      aria-label="Calendar key"
      className={cn('flex flex-wrap gap-x-4 gap-y-1 text-body-sm text-ink-muted', className)}
    >
      {phases.map(({field, label, mark}) => (
        <li key={field} className="inline-flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className={cn(
              'inline-grid size-5 place-items-center rounded-sm text-chip font-bold',
              phaseFill[field]
            )}
          >
            {mark}
          </span>
          {field === 'leanMonths' ? 'Lean (food is scarce)' : label}
        </li>
      ))}
    </ul>
  );
}

interface CropMonthStripProps {
  selection: CalendarSelection;
  /** Month letters above the bar; use them where no shared header sits above the list. */
  months?: boolean;
  /** Classes for that header, e.g. `lg:hidden` where a wider layout has its own. */
  monthsClassName?: string;
  className?: string;
}

export function CropMonthStrip({
  selection,
  months,
  monthsClassName,
  className,
}: CropMonthStripProps) {
  const bar = calendarBar(selection);
  const cells = calendarCells(selection);
  return (
    <figure aria-label="Crop calendar" className={cn('grid gap-1', className)}>
      {months && <CropMonthHeader className={monthsClassName} />}
      <div aria-hidden="true" className="grid grid-cols-12 gap-px">
        {bar.map(({month, lead, first, last}) => (
          <div
            key={month}
            className={cn(
              'grid h-8 place-items-center text-chip font-bold',
              lead ? phaseFill[lead] : 'bg-surface-sunken/60',
              first && 'rounded-l-sm',
              last && 'rounded-r-sm'
            )}
          >
            {first && lead ? markOf[lead] : null}
          </div>
        ))}
      </div>
      <figcaption className="sr-only">
        {phases.map(({field, label}) => (
          <span key={field}>
            {label}:{' '}
            {cells
              .filter(({active}) => active.some(phase => phase.field === field))
              .map(({month}) => month)
              .join(', ') || 'No months specified'}
            .{' '}
          </span>
        ))}
      </figcaption>
    </figure>
  );
}
