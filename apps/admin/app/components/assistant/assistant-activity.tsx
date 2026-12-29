import {useEffect, useId, useState} from 'react';

import {BarChart3, BookOpen, ChevronRight, ExternalLink, Search} from 'lucide-react';

import {cn} from '@pikazz/ui';

import {
  type AssistantActivity as Activity,
  type ActivityIcon,
  currentLabel,
  doneLabel,
  formatDuration,
  groupActivity,
  summariseSteps,
} from '../../lib/assistant/activity';

const ICONS: Record<ActivityIcon, typeof Search> = {
  search: Search,
  lookup: BookOpen,
  compare: BarChart3,
  open: ExternalLink,
};

interface AssistantActivityProps {
  activity: Activity;
  running: boolean;
}

/** Re-renders once a second while the reply runs, for the elapsed time. */
function useNow(running: boolean): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!running) return;
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [running]);
  return now;
}

/**
 * One quiet line above the reply: what the assistant is doing while it works,
 * then "Completed N steps in Xs". Opens into a timeline of its reasoning and
 * the steps it took, in plain words.
 */
export function AssistantActivity({activity, running}: AssistantActivityProps) {
  const [open, setOpen] = useState(false);
  const listId = useId();
  const now = useNow(running);
  const groups = groupActivity(activity, now);
  const expandable = groups.length > 0;

  const label = running ? `${currentLabel(activity)}…` : doneLabel(activity, now);
  const elapsed = running ? formatDuration(now - activity.startedAt) : undefined;

  const line = (
    <>
      {running ? <span aria-hidden className="size-1.5 shrink-0 rounded-pill bg-flame" /> : null}
      <span className="min-w-0 truncate">{label}</span>
      {elapsed ? (
        <span className="shrink-0 tabular-nums" aria-hidden>
          · {elapsed}
        </span>
      ) : null}
    </>
  );

  return (
    <div className="w-full min-w-0" aria-busy={running || undefined}>
      {expandable ? (
        <button
          type="button"
          aria-expanded={open}
          aria-controls={listId}
          onClick={() => setOpen(value => !value)}
          className="-mx-1 inline-flex min-h-8 max-w-full items-center gap-1.5 rounded-sm px-1 text-body-sm text-ink-muted transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus motion-reduce:transition-none"
        >
          {line}
          <ChevronRight
            aria-hidden
            className={cn(
              'size-4 shrink-0 transition-transform motion-reduce:transition-none',
              open && 'rotate-90'
            )}
          />
        </button>
      ) : (
        <p className="inline-flex min-h-8 max-w-full items-center gap-1.5 text-body-sm text-ink-muted">
          {line}
        </p>
      )}

      {expandable && open ? (
        <ol
          id={listId}
          aria-label="Reply activity"
          className="mt-1 ml-[3px] grid gap-3 border-l border-line pb-1 pl-4"
        >
          {groups.map(group =>
            group.kind === 'thought' ? (
              <li key={group.entry.id} className="relative min-w-0">
                <span
                  aria-hidden
                  className="absolute top-[7px] -left-[20.5px] size-2 rounded-pill bg-line-strong"
                />
                <p className="text-body-sm font-semibold text-ink">
                  {group.entry.title}
                  <span className="font-normal text-ink-muted"> · {formatDuration(group.ms)}</span>
                </p>
                {group.entry.text ? (
                  <p className="mt-0.5 text-body-sm text-ink-muted">{group.entry.text}</p>
                ) : null}
              </li>
            ) : (
              <li key={group.id} className="relative min-w-0">
                <span
                  aria-hidden
                  className="absolute top-[7px] -left-[20.5px] size-2 rounded-pill bg-line-strong"
                />
                {group.entries.length > 1 ? (
                  <p className="mb-1.5 text-body-sm font-semibold text-ink">
                    {summariseSteps(group.entries)}
                  </p>
                ) : null}
                <ul className="grid gap-1.5">
                  {group.entries.map(step => {
                    const Icon = ICONS[step.icon];
                    return (
                      <li
                        key={step.id}
                        className="flex min-w-0 items-center gap-2 text-body-sm text-ink-muted"
                      >
                        <Icon aria-hidden className="size-3.5 shrink-0" />
                        <span className="truncate">{step.text}</span>
                        {step.chip ? (
                          <span className="max-w-[45%] shrink-0 truncate rounded-sm bg-surface-sunken px-1.5 py-0.5 text-chip text-ink">
                            {step.chip}
                          </span>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
              </li>
            )
          )}
        </ol>
      ) : null}
    </div>
  );
}
