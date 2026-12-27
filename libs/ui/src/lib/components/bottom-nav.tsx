import {type ComponentType, type ReactNode} from 'react';

import {cn} from '../utils/cn';

export interface BottomNavItem {
  key: string;
  label: string;
  icon: ReactNode;
  href: string;
}

export type BottomNavLink = ComponentType<{
  to: string;
  className?: string;
  children: ReactNode;
  'aria-current'?: 'page';
}>;

export interface BottomNavProps {
  items: BottomNavItem[];
  active: string;
  link: BottomNavLink;
  className?: string;
}

/** Floating tab bar: dark pill; the active tab is a white capsule with its label. */
export function BottomNav({items, active, link: Link, className}: BottomNavProps) {
  return (
    <nav
      aria-label="Main"
      className={cn(
        'fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 mx-auto w-fit max-w-full rounded-pill bg-night p-1.5 text-on-night shadow-float',
        className
      )}
    >
      <ul className="flex items-center gap-1">
        {items.map(item => {
          const isActive = item.key === active;
          return (
            <li key={item.key}>
              <Link
                to={item.href}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'flex h-11 items-center justify-center rounded-pill transition-colors focus-visible:outline-on-night [&_svg]:size-6',
                  isActive
                    ? 'gap-1.5 bg-on-night pl-3 pr-4 text-body-sm font-medium text-on-bright'
                    : 'w-12 text-on-night-muted hover:text-on-night'
                )}
              >
                {item.icon}
                <span className={cn(!isActive && 'sr-only')}>{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
