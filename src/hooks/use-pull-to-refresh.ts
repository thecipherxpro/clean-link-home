import { useRef, useState, useCallback, useEffect } from 'react';

interface UsePullToRefreshOptions {
  onRefresh: () => Promise<void> | void;
  threshold?: number;
  maxPull?: number;
  disabled?: boolean;
}

interface PullToRefreshState {
  pulling: boolean;
  refreshing: boolean;
  pullDistance: number;
  progress: number; // 0-1
}

export function usePullToRefresh({
  onRefresh,
  threshold = 80,
  maxPull = 130,
  disabled = false,
}: UsePullToRefreshOptions) {
  const [state, setState] = useState<PullToRefreshState>({
    pulling: false,
    refreshing: false,
    pullDistance: 0,
    progress: 0,
  });

  const startY = useRef(0);
  const currentY = useRef(0);
  const pulling = useRef(false);
  const refreshing = useRef(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const isAtTop = useCallback(() => {
    if (!containerRef.current) return window.scrollY <= 0;
    // Walk up to find scroll parent
    let el: HTMLElement | null = containerRef.current;
    while (el) {
      if (el.scrollTop > 0) return false;
      el = el.parentElement;
    }
    return window.scrollY <= 0;
  }, []);

  const handleTouchStart = useCallback(
    (e: TouchEvent) => {
      if (disabled || refreshing.current) return;
      if (!isAtTop()) return;

      // Don't interfere with interactive elements
      const target = e.target as HTMLElement;
      if (target.closest('input, textarea, select, [data-no-pull]')) return;

      startY.current = e.touches[0].clientY;
      pulling.current = true;
    },
    [disabled, isAtTop]
  );

  const hapticFired = useRef(false);

  const vibrate = useCallback((pattern: number | number[] = 10) => {
    if (navigator.vibrate) navigator.vibrate(pattern);
  }, []);

  const handleTouchMove = useCallback(
    (e: TouchEvent) => {
      if (!pulling.current || refreshing.current || disabled) return;

      currentY.current = e.touches[0].clientY;
      const dy = currentY.current - startY.current;

      if (dy < 0) {
        pulling.current = false;
        hapticFired.current = false;
        setState((s) => ({ ...s, pulling: false, pullDistance: 0, progress: 0 }));
        return;
      }

      if (!isAtTop()) {
        pulling.current = false;
        return;
      }

      // Rubber-band effect: diminishing returns
      const distance = Math.min(dy * 0.5, maxPull);
      const progress = Math.min(distance / threshold, 1);

      // Haptic feedback when threshold is reached
      if (progress >= 1 && !hapticFired.current) {
        hapticFired.current = true;
        vibrate(15);
      } else if (progress < 1) {
        hapticFired.current = false;
      }

      setState((s) => ({ ...s, pulling: true, pullDistance: distance, progress }));
    },
    [disabled, threshold, maxPull, isAtTop, vibrate]
  );

  const handleTouchEnd = useCallback(async () => {
    if (!pulling.current || disabled) return;
    pulling.current = false;

    const distance = currentY.current - startY.current;
    const effectiveDistance = distance * 0.5;

    if (effectiveDistance >= threshold && !refreshing.current) {
      refreshing.current = true;
      setState((s) => ({ ...s, pulling: false, refreshing: true, pullDistance: threshold * 0.6, progress: 1 }));

      try {
        await onRefresh();
      } finally {
        refreshing.current = false;
        setState({ pulling: false, refreshing: false, pullDistance: 0, progress: 0 });
      }
    } else {
      setState({ pulling: false, refreshing: false, pullDistance: 0, progress: 0 });
    }
  }, [disabled, threshold, onRefresh]);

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
