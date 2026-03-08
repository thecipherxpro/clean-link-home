import { useRef, useState, useCallback, useEffect } from 'react';

type PullPhase = 'idle' | 'pulling' | 'ready' | 'refreshing' | 'success';

interface UsePullToRefreshOptions {
  onRefresh: () => Promise<void> | void;
  threshold?: number;
  maxPull?: number;
  disabled?: boolean;
  successDuration?: number;
}

export function usePullToRefresh({
  onRefresh,
  threshold = 64,
  maxPull = 110,
  disabled = false,
  successDuration = 600,
}: UsePullToRefreshOptions) {
  const [phase, setPhase] = useState<PullPhase>('idle');
  const [pullDistance, setPullDistance] = useState(0);

  const startY = useRef(0);
  const pulling = useRef(false);
  const busy = useRef(false);
  const hapticFired = useRef(false);
  const rafId = useRef(0);

  const progress = Math.min(pullDistance / threshold, 1);

  const handleTouchStart = useCallback(
    (e: TouchEvent) => {
      if (disabled || busy.current) return;
      if (window.scrollY > 0) return;
      const target = e.target as HTMLElement;
      if (target.closest('input, textarea, select, [data-no-pull]')) return;

      startY.current = e.touches[0].clientY;
      pulling.current = true;
      hapticFired.current = false;
    },
    [disabled]
  );

  const handleTouchMove = useCallback(
    (e: TouchEvent) => {
      if (!pulling.current || busy.current || disabled) return;

      const dy = e.touches[0].clientY - startY.current;

      if (dy < 0) {
        pulling.current = false;
        hapticFired.current = false;
        cancelAnimationFrame(rafId.current);
        setPhase('idle');
        setPullDistance(0);
        return;
      }

      if (window.scrollY > 0) {
        pulling.current = false;
        return;
      }

      // Rubber-band with diminishing returns
      const raw = dy * 0.42;
      const distance = raw <= threshold
        ? raw
        : threshold + (raw - threshold) * 0.25;
      const clamped = Math.min(distance, maxPull);
      const p = Math.min(clamped / threshold, 1);

      // Haptic at threshold
      if (p >= 1 && !hapticFired.current) {
        hapticFired.current = true;
        if (navigator.vibrate) navigator.vibrate(15);
      } else if (p < 1) {
        hapticFired.current = false;
      }

      cancelAnimationFrame(rafId.current);
      rafId.current = requestAnimationFrame(() => {
        setPhase(p >= 1 ? 'ready' : 'pulling');
        setPullDistance(clamped);
      });
    },
    [disabled, threshold, maxPull]
  );

  const handleTouchEnd = useCallback(async () => {
    if (!pulling.current || disabled) return;
    pulling.current = false;
    cancelAnimationFrame(rafId.current);

    if (phase === 'ready' && !busy.current) {
      busy.current = true;
      setPhase('refreshing');
      setPullDistance(threshold * 0.5);

      try {
        await onRefresh();
      } finally {
        setPhase('success');
        if (navigator.vibrate) navigator.vibrate([8, 50, 8]);

        await new Promise((r) => setTimeout(r, successDuration));
        busy.current = false;
        setPhase('idle');
        setPullDistance(0);
      }
    } else {
      setPhase('idle');
      setPullDistance(0);
    }
  }, [disabled, phase, threshold, onRefresh, successDuration]);

  useEffect(() => {
    document.addEventListener('touchstart', handleTouchStart, { passive: true });
    document.addEventListener('touchmove', handleTouchMove, { passive: true });
    document.addEventListener('touchend', handleTouchEnd, { passive: true });

    return () => {
      document.removeEventListener('touchstart', handleTouchStart);
      document.removeEventListener('touchmove', handleTouchMove);
      document.removeEventListener('touchend', handleTouchEnd);
      cancelAnimationFrame(rafId.current);
    };
  }, [handleTouchStart, handleTouchMove, handleTouchEnd]);

  return { phase, pullDistance, progress };
}
