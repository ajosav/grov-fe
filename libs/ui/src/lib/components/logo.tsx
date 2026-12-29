import {appConfig} from '@pikazz/models';

import {cn} from '../utils/cn';

export interface LogoProps {
  className?: string;
  /** Hide the name and keep the mark (e.g. a collapsed sidebar). */
  markOnly?: boolean;
}

/**
 * Brand mark + the configured product name. The name is configuration (D65),
 * so this never ships the wordmark as a fixed image.
 */
export function Logo({className, markOnly}: LogoProps) {
  return (
    <span className={cn('inline-flex items-center gap-2 text-ink', className)}>
      <svg aria-hidden viewBox="0 0 32 32" className="size-8 shrink-0">
        <rect width="32" height="32" rx="9" className="fill-night" />
        {/* A pika with a leaf: the animal that stocks up while food is plentiful. */}
        <circle cx="8" cy="13" r="4" className="fill-flame" />
        <circle cx="24" cy="13" r="4" className="fill-flame" />
        <ellipse cx="16" cy="17" rx="9.5" ry="9" className="fill-flame" />
        <circle cx="12.4" cy="15.4" r="1.2" className="fill-night" />
        <circle cx="19.6" cy="15.4" r="1.2" className="fill-night" />
        <path d="M16 20.6c2.4-2.4 8.6-2.6 11.6 0-2.6 3.8-9 4-11.6 0Z" className="fill-leaf" />
      </svg>
      {markOnly ? (
        <span className="sr-only">{appConfig.brandName}</span>
      ) : (
        <span className="text-title-md lowercase tracking-tight">{appConfig.brandName}</span>
      )}
    </span>
  );
}
