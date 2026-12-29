import {cn} from '@grov/ui';

import {MONTH_LABELS, MONTH_NAMES} from '../../lib/dashboard/season';
import {
  type CropAdvice,
  type Stance,
  stanceLabel,
  stanceRuns,
  stanceWindows,
} from '../../lib/market/season-guide';

/** What a month asks of the buyer. Every run carries its word, so colour never works alone. */
export const stanceFill: Record<Stance, string> = {
  STOCK_BEST: 'bg-flame text-on-bright',
  STOCK: 'bg-flame-tint text-flame-strong',
  HOLD: 'bg-sky-tint text-sky-strong',
  SELL: 'bg-palm-tint text-palm-strong',
};
const word: Record<Stance, string> = {
  STOCK_BEST: '★ Best',
  STOCK: 'Stock',
  HOLD: 'Hold',
  SELL: 'Sell',
};
const legendWord: Record<Stance, string> = {
  STOCK_BEST: 'Best time to stock',
  STOCK: 'Stock window',
  HOLD: 'Hold',
  SELL: 'Sell from stock',
};

export function StanceLegend({className}: {className?: string}) {
  return (
    <ul
      aria-label="Season guide key"
      className={cn('flex flex-wrap gap-x-4 gap-y-1 text-body-sm text-ink-muted', className)}
    >
      {(['STOCK_BEST', 'STOCK', 'HOLD', 'SELL'] as const).map(stance => (
        <li key={stance} className="inline-flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className={cn('inline-block h-4 w-6 rounded-sm', stanceFill[stance])}
          />
          {legendWord[stance]}
        </li>
      ))}
      <li className="inline-flex items-center gap-1.5">
        <span aria-hidden="true" className="inline-block h-0.5 w-6 rounded-full bg-ink" />
        This month
      </li>
    </ul>
  );
}

interface SeasonRibbonProps {
  advice: CropAdvice;
  /** The month to ring, 1 to 12 (Lagos). */
  now: number;
  className?: string;
}

/** Twelve months as runs of stock, hold and sell, with this month underlined. */
export function SeasonRibbon({advice, now, className}: SeasonRibbonProps) {
  const runs = stanceRuns(advice.stances);
  const windows = stanceWindows(advice.stances);
  const split = advice.agree
    .flatMap((agrees, index) => (agrees ? [] : [MONTH_LABELS[index]]))
    .join(', ');
  return (
    <figure aria-label="Stock, hold and sell calendar" className={cn('grid gap-1', className)}>
      <div className="relative pb-1.5">
        <div aria-hidden="true" className="grid h-9 grid-cols-12 gap-px">
          {runs.map(({stance, start, length}) => (
            <div
              key={start}
              style={{gridColumn: `${start} / span ${length}`}}
              className={cn(
                'grid min-w-0 place-items-center overflow-hidden rounded-sm text-chip font-bold',
                stance ? stanceFill[stance] : 'bg-surface-sunken/60'
              )}
            >
              {stance && (
                <span className={cn('truncate px-0.5', length < 2 && 'hidden sm:inline')}>
                  {word[stance]}
                </span>
              )}
            </div>
          ))}
        </div>
        <span
          aria-hidden="true"
          style={{left: `${((now - 1) * 100) / 12}%`, width: `${100 / 12}%`}}
          className="pointer-events-none absolute bottom-0 flex justify-center"
        >
          <span className="h-0.5 w-3/4 rounded-full bg-ink" />
        </span>
      </div>
      <figcaption className="sr-only">
        {windows.stock ? `${stanceLabel.STOCK}: ${windows.stock}. ` : ''}
        {windows.best ? `${stanceLabel.STOCK_BEST}: ${windows.best}. ` : ''}
        {windows.hold ? `${stanceLabel.HOLD}: ${windows.hold}. ` : ''}
        {windows.sell ? `${stanceLabel.SELL}: ${windows.sell}. ` : ''}
        This month is {MONTH_NAMES[now - 1]}.{split ? ` States differ in ${split}.` : ''}
      </figcaption>
    </figure>
  );
}
