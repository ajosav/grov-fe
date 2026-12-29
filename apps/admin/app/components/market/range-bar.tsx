import {formatNaira} from '@grov/ui';

import {rangeLayout} from '../../lib/market/prices';

interface RangeBarProps {
  p10: number;
  p50: number;
  p90: number;
  unit: string;
  /** The p10 to p90 stretch of the whole series, so horizons share one scale. */
  domain: readonly [number, number];
}

/**
 * A range, not a point: p10 to p90 as a band with the middle marked. The band fills in from the
 * left like every other figure in the console (`anim-reveal-x`). Kobo in, naira out.
 */
export function RangeBar({p10, p50, p90, unit, domain}: RangeBarProps) {
  const low = formatNaira(p10);
  const mid = formatNaira(p50);
  const high = formatNaira(p90);
  const layout = rangeLayout({p10, p50, p90}, domain);
  return (
    <div className="grid gap-2">
      <div
        role="img"
        aria-label={`Expected range ${low} to ${high} per ${unit}, middle ${mid}`}
        className="relative h-4 rounded-pill bg-surface-sunken"
      >
        <span
          className="anim-reveal-x absolute inset-y-0 rounded-pill border border-flame/50 bg-flame-tint"
          style={{left: layout.left + '%', width: layout.width + '%'}}
        />
        <span
          className="absolute -top-1 h-6 w-1 -translate-x-1/2 rounded-pill bg-night"
          style={{left: layout.middle + '%'}}
        />
      </div>
      <dl className="grid grid-cols-3 gap-2 text-body-sm tabular">
        <div>
          <dt className="text-chip text-ink-muted">Low</dt>
          <dd>{low}</dd>
        </div>
        <div className="text-center">
          <dt className="text-chip text-ink-muted">Middle</dt>
          <dd className="font-semibold">{mid}</dd>
        </div>
        <div className="text-right">
          <dt className="text-chip text-ink-muted">High</dt>
          <dd>{high}</dd>
        </div>
      </dl>
      <p className="text-chip text-ink-muted">₦ per {unit}</p>
    </div>
  );
}
