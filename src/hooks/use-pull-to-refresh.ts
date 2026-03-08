import { useRef, useState, useCallback, useEffect } from 'react';

type PullPhase = 'idle' | 'pulling' | 'ready' | 'refreshing' | 'success';

interface UsePullToRefreshOptions {
  onRefresh: () => Promise<void> | void;
  threshold?: number;
  maxPull?: number;
  disabled?: boolean;
  successDuration?: number;
}

interface PullToRefreshState {
  phase: PullPhase;
  pullDistance: number;
  progress: number; // 0-1
}

export function usePullToRefresh({
  onRefresh,
  threshold = 72,
  maxPull = 120,
  disabled = false,
  successDuration = 800,
}: UsePullToRefreshOptions) {
  const [state, setState] = useState<PullToRefreshState>({
    phase: 'idle',
    pullDistance: 0,
    progress: 0,
  });

  const startY = useRef(0);
  const currentY = useRef(0);
  const pulling = useRef(false);
  const busy = useRef(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const hapticFired = useRef(false);

  const isAtTop = useCallback(() => {
    if (!containerRef.current) return window.scrollY <= 0;
    let el: HTMLElement | null = containerRef.current;
    while (el) {
      if (el.scrollTop > 0) return false;
      el = el.parentElement;
    }
    return window.scrollY <= 0;
  }, []);

  const handleTouchStart = useCallback(
    (e: TouchEvent) => {
      if (disabled || busy.current) return;
      if (!isAtTop()) return;
      const target = e.target as HTMLElement;
      if (target.closest('input, textarea, select, [data-no-pull]')) return;

      startY.current = e.touches[0].clientY;
      pulling.current = true;
      hapticFired.current = false;
    },
    [disabled, isAtTop]
  );

  const handleTouchMove = useCallback(
    (e: TouchEvent) => {
      if (!pulling.current || busy.current || disabled) return;

      currentY.current = e.touches[0].clientY;
      const dy = currentY.current - startY.current;

      if (dy < 0) {
        pulling.current = false;
        hapticFired.current = false;
        setState({ phase: 'idle', pullDistance: 0, progress: 0 });
        return;
      }

      if (!isAtTop()) {
        pulling.current = false;
        return;
      }

      // Rubber-band: diminishing returns past threshold
      const raw = dy * 0.45;
      const distance = raw <= threshold
        ? raw
        : threshold + (raw - threshold) * 0.3;
      const clamped = Math.min(distance, maxPull);
      const progress = Math.min(clamped / threshold, 1);

      // Haptic at threshold
      if (progress >= 1 && !hapticFired.current) {
        hapticFired.current = true;
        if (navigator.vibrate) navigator.vibrate(12);
      } else if (progress < 1) {
        hapticFired.current = false;
      }

      const phase: PullPhase = progress >= 1 ? 'ready' : 'pulling';
      setState({ phase, pullDistance: clamped, progress });
    },
    [disabled, threshold, maxPull, isAtTop]
  );

  const handleTouchEnd = useCallback(async () => {
    if (!pulling.current || disabled) return;
    pulling.current = false;

    const dy = currentY.current - startY.current;
    const effectiveDistance = dy * 0.45;

    if (effectiveDistance >= threshold && !busy.current) {
      busy.current = true;
      setState({ phase: 'refreshing', pullDistance: threshold * 0.55, progress: 1 });

      try {
        await onRefresh();
      } finally {
        // Show success briefly
        setState({ phase: 'success', pullDistance: threshold * 0.55, progress: 1 });
        if (navigator.vibrate) navigator.vibrate([8, 50, 8]);

        await new Promise((r) => setTimeout(r, successDuration));
        busy.current = false;
        setState({ phase: 'idle', pullDistance: 0, progress: 0 });
      }
    } else {
      setState({ phase: 'idle', pullDistance: 0, progress: 0 });
    }
  }, [disabled, threshold, onRefresh, successDuration]);

  useEffect(() => {
    const el = containerRef.current || document;
    el.addEventListener('touchstart', handleTouchStart as any, { passive: true });
    el.addEventListener('touchmove', handleTouchMove as any, { passive: true });
    el.addEventListener('touchend', handleTouchEnd as any, { passive: true });

    return () => {
      el.removeEventListener('touchstart', handleTouchStart as any);
      el.removeEventListener('touchmove', handleTouchMove as any);
      el.removeEventListener('touchend', handleTouchEnd as any);
    };
  }, [handleTouchStart, handleTouchMove, handleTouchEnd]);

  return { ...state, containerRef };
}
