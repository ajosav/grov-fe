import {type KeyboardEvent, useRef, useState} from 'react';

import {Button, cn} from '@grov/ui';

import {MONTH_NAMES} from '../../lib/dashboard/season';
import {monthRange, monthsSummary, phases} from '../../lib/market/calendar';
import {phaseFill} from './crop-month-strip';

type Phase = (typeof phases)[number];

interface PhasePainterProps {
  phase: Phase;
  selected: readonly number[];
  onChange: (months: number[]) => void;
  error?: string;
}

/**
 * One phase as a row of twelve months, picked as a run: choose the first month, then the last.
 * The run goes forward from the first and wraps past December (Nov then Feb is Nov to Feb), and
 * the months in between are previewed on hover and focus before the second pick commits them.
 * Picking the only chosen month again clears it. One Tab stop per row; arrows, Home and End move
 * between months, Space or Enter picks, Escape cancels a half-made pick.
 */
export function PhasePainter({phase, selected, onChange, error}: PhasePainterProps) {
  const cells = useRef<(HTMLButtonElement | null)[]>([]);
  const [anchor, setAnchor] = useState<number | null>(null);
  const [preview, setPreview] = useState<number | null>(null);
  const stop = selected.length ? Math.min(...selected) - 1 : 0;
  const ahead = anchor !== null && preview !== null ? monthRange(anchor, preview) : [];

  const pick = (month: number) => {
    if (anchor === null) {
      if (selected.length === 1 && selected[0] === month) {
        onChange([]);
      } else {
        onChange([month]);
        setAnchor(month);
      }
      return;
    }
    onChange(monthRange(anchor, month));
    setAnchor(null);
    setPreview(null);
  };
  const move = (event: KeyboardEvent, index: number) => {
    if (event.key === 'Escape' && anchor !== null) {
      event.stopPropagation();
      setAnchor(null);
      setPreview(null);
      return;
    }
    const target =
      event.key === 'ArrowRight' || event.key === 'ArrowDown'
        ? (index + 1) % 12
        : event.key === 'ArrowLeft' || event.key === 'ArrowUp'
          ? (index + 11) % 12
          : event.key === 'Home'
            ? 0
            : event.key === 'End'
              ? 11
              : null;
    if (target === null) return;
    event.preventDefault();
    cells.current[target]?.focus();
  };

  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-2 text-body font-semibold">
          <span
            aria-hidden="true"
            className={cn(
              'inline-grid size-5 place-items-center rounded-sm text-chip font-bold',
              phaseFill[phase.field]
            )}
          >
            {phase.mark}
          </span>
          {phase.label}
        </span>
        <span className="flex items-center gap-2">
          <span aria-live="polite" className="text-body-sm text-ink-muted">
            {anchor !== null
              ? `${MONTH_NAMES[anchor - 1]} chosen. Now pick the last month.`
              : monthsSummary(selected)}
          </span>
          {selected.length > 0 && (
            <Button
              size="sm"
              variant="ghost"
              aria-label={`Clear ${phase.label.toLowerCase()} months`}
              onClick={() => {
                onChange([]);
                setAnchor(null);
                setPreview(null);
              }}
            >
              Clear
            </Button>
          )}
        </span>
      </div>
      <div
        role="group"
        aria-label={`${phase.label} months`}
        className="grid grid-cols-6 gap-1 sm:grid-cols-12"
        onBlur={event => {
          if (!event.currentTarget.contains(event.relatedTarget)) setPreview(null);
        }}
      >
        {MONTH_NAMES.map((name, index) => {
          const month = index + 1;
          const on = selected.includes(month);
          const between = !on && ahead.includes(month);
          return (
            <button
              key={name}
              ref={node => {
                cells.current[index] = node;
              }}
              type="button"
              aria-label={name}
              aria-pressed={on}
              tabIndex={index === stop ? 0 : -1}
              onClick={() => pick(month)}
              onKeyDown={event => move(event, index)}
              onPointerEnter={() => setPreview(month)}
              onPointerLeave={() => setPreview(null)}
              onFocus={() => setPreview(month)}
              className={cn(
                'h-10 rounded-sm text-body-sm font-semibold transition-colors pointer-coarse:h-11',
                'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus',
                on
                  ? phaseFill[phase.field]
                  : between
                    ? 'border border-dashed border-ink-muted bg-surface-sunken text-ink'
                    : 'border border-line text-ink-muted hover:bg-surface-sunken'
              )}
            >
              {name.slice(0, 3)}
            </button>
          );
        })}
      </div>
      {error && (
        <p role="alert" className="text-body-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
