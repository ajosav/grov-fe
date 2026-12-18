import {type ReactNode, useCallback, useEffect, useRef, useState} from 'react';

import {ArrowDown} from 'lucide-react';

import {Button, Spinner} from '@grov/ui';

const threshold = 80;

export function HomeRefresh({
  children,
  onRefresh,
}: {
  children: ReactNode;
  onRefresh: () => Promise<unknown>;
}) {
  const container = useRef<HTMLDivElement>(null);
  const [distance, setDistance] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const refresh = useCallback(() => {
    if (refreshing) return;
    setRefreshing(true);
    void onRefresh().finally(() => setRefreshing(false));
  }, [refreshing, onRefresh]);

  useEffect(() => {
    const node = container.current;
    if (!node || refreshing) return;

    let start: {clientX: number; clientY: number} | undefined;
    let pull = 0;

    function reset() {
      start = undefined;
      pull = 0;
      setDistance(0);
    }

    function move(point: Touch | MouseEvent, event: Event) {
      if (!start) return;
      const dy = point.clientY - start.clientY;
      if (
        window.scrollY > 0 ||
        dy <= 0 ||
        (!pull && Math.abs(point.clientX - start.clientX) >= dy)
      ) {
        reset();
        return;
      }
      event.preventDefault();
      pull = dy;
      setDistance(Math.min(dy, threshold));
    }

    function finish() {
      const ready = pull >= threshold && window.scrollY <= 0;
      reset();
      if (ready) refresh();
    }

    function touchStart(event: TouchEvent) {
      reset();
      if (window.scrollY <= 0 && event.touches.length === 1) start = event.touches[0];
    }

    function touchMove(event: TouchEvent) {
      const point = event.touches[0];
      if (!point || event.touches.length !== 1 || !event.cancelable) return reset();
      move(point, event);
    }

    function mouseDown(event: MouseEvent) {
      if (event.button !== 0 || window.scrollY > 0) return;
      if (event.target instanceof Element && event.target.closest('a, button, summary')) return;
      start = event;
    }

    function mouseMove(event: MouseEvent) {
      if (event.buttons === 1) move(event, event);
    }

    // React delegates passive touch events. Only cancel native scrolling for a downward pull.
    node.addEventListener('touchstart', touchStart);
    node.addEventListener('touchmove', touchMove, {passive: false});
    node.addEventListener('touchend', finish);
    node.addEventListener('touchcancel', reset);
    node.addEventListener('mousedown', mouseDown);
    window.addEventListener('mousemove', mouseMove);
    window.addEventListener('mouseup', finish);
    window.addEventListener('blur', reset);
    return () => {
      node.removeEventListener('touchstart', touchStart);
      node.removeEventListener('touchmove', touchMove);
      node.removeEventListener('touchend', finish);
      node.removeEventListener('touchcancel', reset);
      node.removeEventListener('mousedown', mouseDown);
      window.removeEventListener('mousemove', mouseMove);
      window.removeEventListener('mouseup', finish);
      window.removeEventListener('blur', reset);
    };
  }, [refresh, refreshing]);

  return (
    <div ref={container}>
      <div className="sr-only focus-within:not-sr-only">
        <Button onClick={refresh} aria-disabled={refreshing}>
          Refresh home
        </Button>
      </div>
      {(distance > 0 || refreshing) && (
        <div
          className="pointer-events-none fixed inset-x-0 top-20 z-20 flex justify-center"
          role="status"
        >
          <span
            className="flex items-center gap-2 rounded-full border border-line bg-surface px-4 py-3 text-label text-ink shadow-sm"
            style={{transform: `translateY(${refreshing ? 0 : (distance - threshold) / 4}px)`}}
          >
            {refreshing ? (
              <Spinner label="" />
            ) : (
              <ArrowDown
                aria-hidden
                className={distance >= threshold ? 'size-5 rotate-180' : 'size-5'}
              />
            )}
            {refreshing
              ? 'Refreshing…'
              : distance >= threshold
                ? 'Release to refresh'
                : 'Pull to refresh'}
          </span>
        </div>
      )}
      {children}
    </div>
  );
}
