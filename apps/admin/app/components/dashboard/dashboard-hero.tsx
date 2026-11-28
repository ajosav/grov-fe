import {type ReactNode, useState} from 'react';

import {greetingFor, todayLabel} from '../../lib/dashboard/greeting';

export interface DashboardHeroProps {
  firstName?: string;
  /** Which stores the admin covers, in words: "All stores", "2 stores". */
  scope?: string;
  /** Location and period controls, on the right from tablet width. */
  actions?: ReactNode;
}

/** The greeting, today's date on Lagos time, and the controls every figure below follows. */
export function DashboardHero({firstName, scope, actions}: DashboardHeroProps) {
  // Read once: the greeting should not change under someone's eyes mid-visit.
  const [now] = useState(() => new Date());
  return (
    <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div className="grid gap-1">
        <p className="text-body-sm text-ink-muted">
          {todayLabel(now)}
          {scope ? ` · ${scope}` : ''}
        </p>
        <h1 className="text-title-lg">
          {greetingFor(now)}
          {firstName ? `, ${firstName}` : ''}
        </h1>
        <p className="text-body text-ink-muted">Here’s what needs your attention today.</p>
      </div>
      {actions ? <div className="shrink-0">{actions}</div> : null}
    </header>
  );
}
