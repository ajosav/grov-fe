import {type ReactNode, useState} from 'react';

import {ChevronRight} from 'lucide-react';

import type {CropCalendarGroup} from '@grov/models';
import {Tag} from '@grov/ui';

import {calendarColumns} from './calendar-row';
import {CropMonthStrip} from './crop-month-strip';

const statusTone = {proposed: 'estimate', approved: 'success', retired: 'neutral'} as const;

interface EntryGroupSectionProps {
  /** Counted and summarised by the server; the client never groups rows. */
  group: CropCalendarGroup;
  /** Draw the group's consensus strip; only meaningful when every entry is the same food. */
  strip: boolean;
  /** Open to show each entry; closed shows the food once. */
  defaultOpen: boolean;
  /** Called only once the group is open, so a closed group fetches nothing. */
  children: () => ReactNode;
}

const plural = (n: number, one: string, many: string) => n + ' ' + (n === 1 ? one : many);

/** A food (or state) shown once, with its entries fetched when it is opened. */
export function EntryGroupSection({group, strip, defaultOpen, children}: EntryGroupSectionProps) {
  const [opened, setOpened] = useState(defaultOpen);
  const count = strip
    ? plural(group.states, 'state', 'states')
    : plural(group.foods, 'food', 'foods');
  return (
    <details
      open={defaultOpen || undefined}
      onToggle={event => setOpened(event.currentTarget.open)}
      className="group border-b border-line last:border-b-0"
    >
      <summary
        className={
          'grid cursor-pointer list-none gap-3 px-4 py-3 hover:bg-surface-sunken/60 focus-visible:outline-2 focus-visible:outline-focus lg:items-center [&::-webkit-details-marker]:hidden ' +
          calendarColumns
        }
      >
        <h2 className="flex items-center gap-2 text-body font-semibold">
          <ChevronRight
            aria-hidden="true"
            className="size-4 shrink-0 text-ink-muted transition-transform group-open:rotate-90"
          />
          <span>
            {group.title}
            <span className="font-normal text-ink-muted">
              {' · '}
              {plural(group.entries, 'entry', 'entries')}
              {' · '}
              {count}
            </span>
          </span>
        </h2>
        {strip ? (
          <CropMonthStrip selection={group.consensus} months monthsClassName="lg:hidden" />
        ) : (
          <span />
        )}
        <span className="flex flex-wrap gap-2 lg:justify-end">
          {(['proposed', 'approved', 'retired'] as const).flatMap(status =>
            group.statusCounts[status] ? (
              <Tag key={status} tone={statusTone[status]}>
                {group.statusCounts[status]} {status}
              </Tag>
            ) : (
              []
            )
          )}
        </span>
      </summary>
      {opened && <div className="border-t border-line bg-surface-sunken/30">{children()}</div>}
    </details>
  );
}
