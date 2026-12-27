import {type ReactNode} from 'react';

import {cn} from '../utils/cn';

/** Pastel tiles from the design system; the icon stays ink. */
const TONE = {
  flame: 'bg-tile-peach text-ink',
  sky: 'bg-tile-sky text-ink',
  palm: 'bg-tile-butter text-ink',
  leaf: 'bg-tile-mint text-ink',
  lilac: 'bg-tile-lilac text-ink',
  pink: 'bg-tile-pink text-ink',
  night: 'bg-action text-on-action',
} as const;

export interface IconTileProps {
  icon: ReactNode;
  tone?: keyof typeof TONE;
  size?: number;
  className?: string;
}

export function IconTile({icon, tone = 'flame', size = 48, className}: IconTileProps) {
  return (
    <span
      aria-hidden
      style={{width: size, height: size}}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-md [&_svg]:size-1/2',
        TONE[tone],
        className
      )}
    >
      {icon}
    </span>
  );
}
