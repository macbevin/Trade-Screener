import React, { useRef, useMemo } from 'react';

/**
 * React hook returning `onTouchStart` and `onTouchEnd` handlers that detect
 * a clean mobile double-tap and invoke `onDoubleTap(clientX, clientY, e)`.
 */
export function useDoubleTap<T = HTMLElement>(
  onDoubleTap: (clientX: number, clientY: number, e: React.TouchEvent<T>) => void
) {
  const cbRef = useRef(onDoubleTap);
  cbRef.current = onDoubleTap;

  const stateRef = useRef({
    startX: 0,
    startY: 0,
    startTime: 0,
    lastTapX: 0,
    lastTapY: 0,
    lastTapTime: 0,
  });

  return useMemo(
    () => ({
      onTouchStart: (e: React.TouchEvent<T>) => {
        if (e.touches.length !== 1) return;
        const s = stateRef.current;
        s.startX = e.touches[0].clientX;
        s.startY = e.touches[0].clientY;
        s.startTime = Date.now();
      },
      onTouchEnd: (e: React.TouchEvent<T>) => {
        if (e.changedTouches.length !== 1) return;
        const t = e.changedTouches[0];
        const now = Date.now();
        const s = stateRef.current;
        const moved = Math.hypot(t.clientX - s.startX, t.clientY - s.startY);
        if (moved > 14 || now - s.startTime > 280) return;

        const distFromLast = Math.hypot(t.clientX - s.lastTapX, t.clientY - s.lastTapY);
        if (now - s.lastTapTime < 350 && distFromLast < 32) {
          s.lastTapTime = 0;
          cbRef.current(t.clientX, t.clientY, e);
        } else {
          s.lastTapX = t.clientX;
          s.lastTapY = t.clientY;
          s.lastTapTime = now;
        }
      },
    }),
    []
  );
}
