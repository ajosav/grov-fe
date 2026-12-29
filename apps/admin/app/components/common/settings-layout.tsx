import {type ReactNode, useEffect, useState} from 'react';

import {cn} from '@pikazz/ui';

export interface SettingsIndexItem {
  /** The DOM id of the section's wrapper. */
  id: string;
  label: string;
  /** Quiet text after the label: a count, a state. */
  meta?: ReactNode;
  /** Draws attention to a section that still needs something. */
  attention?: boolean;
  danger?: boolean;
}

/** The section in view: the last one whose top has passed under the top bar. */
export function useActiveSection(ids: readonly string[]): string | undefined {
  const [active, setActive] = useState<string | undefined>(ids[0]);
  const key = ids.join(',');
  useEffect(() => {
    const list = key.split(',');
    const update = () => {
      let current = list[0];
      for (const id of list) {
        const top = document.getElementById(id)?.getBoundingClientRect().top;
        if (top !== undefined && top <= 140) current = id;
      }
      // At the bottom of the page the last sections can't reach the top; the last one wins.
      const last = list.at(-1);
      const bottom = last
        ? document.getElementById(last)?.getBoundingClientRect().bottom
        : undefined;
      if (last && bottom !== undefined && bottom <= window.innerHeight) current = last;
      setActive(current);
    };
    update();
    document.addEventListener('scroll', update, {passive: true, capture: true});
    window.addEventListener('resize', update);
    return () => {
      document.removeEventListener('scroll', update, {capture: true});
      window.removeEventListener('resize', update);
    };
  }, [key]);
  return active;
}

export function scrollToSection(id: string) {
  const element = document.getElementById(id);
  if (!element) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  element.scrollIntoView({behavior: reduce ? 'auto' : 'smooth', block: 'start'});
}

/** "On this page" for the rail: a bar marks the section in view; a click jumps to a section. */
export function SettingsIndex({items}: {items: readonly SettingsIndexItem[]}) {
  const active = useActiveSection(items.map(item => item.id));
  return (
    <nav aria-label="On this page" className="py-6 pr-6">
      <ul className="grid">
        {items.map(item => {
          const current = item.id === active;
          return (
            <li key={item.id}>
              <a
                href={`#${item.id}`}
                aria-current={current ? 'location' : undefined}
                onClick={event => {
                  event.preventDefault();
                  scrollToSection(item.id);
                }}
                className={cn(
                  'relative flex items-center gap-1.5 py-1.5 pl-6 text-body-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus',
                  item.danger
                    ? 'text-danger hover:text-danger'
                    : current
                      ? 'font-medium text-ink'
                      : 'text-ink-muted hover:text-ink'
                )}
              >
                {current ? (
                  <span
                    aria-hidden
                    className="absolute top-1/2 left-0 h-5 w-0.5 -translate-y-1/2 rounded-pill bg-ink"
                  />
                ) : null}
                <span className="truncate">{item.label}</span>
                {item.attention ? (
                  <span
                    aria-label="needs attention"
                    className="size-1.5 shrink-0 rounded-pill bg-flame"
                  />
                ) : null}
                {item.meta ? <span className="text-ink-muted tabular">{item.meta}</span> : null}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
