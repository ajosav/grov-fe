import {calendarCells, type CalendarSelection, phases} from '../../lib/market/calendar';

export function CropMonthStrip({selection}: {selection: CalendarSelection}) {
  const cells = calendarCells(selection);
  return (
    <figure aria-label="Crop calendar">
      <div aria-hidden="true" className="grid grid-cols-12 gap-px text-center text-xs">
        {cells.map(({month, active}) => (
          <div key={month} className="rounded bg-surface-sunken py-1">
            <span className="block text-ink-muted">{month[0]}</span>
            {active.map(({field, mark}) => (
              <span key={field} className="block">
                {mark}
              </span>
            ))}
          </div>
        ))}
      </div>
      <figcaption className="mt-1 flex flex-wrap gap-x-2 text-xs text-ink-muted">
        {phases.map(({field, label, mark}) => (
          <span key={field}>
            <span aria-hidden="true">{mark} </span>
            {label}
            <span className="sr-only">
              :{' '}
              {cells
                .filter(({active}) => active.some(phase => phase.field === field))
                .map(({month}) => month)
                .join(', ') || 'No months specified'}
            </span>
          </span>
        ))}
      </figcaption>
    </figure>
  );
}
