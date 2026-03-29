import { ReactNode, useRef, useEffect } from 'react';
import { Check } from 'lucide-react';
import { usePullToRefresh } from '@/hooks/use-pull-to-refresh';
import { useRefreshContext } from '@/contexts/RefreshContext';
import { cn } from '@/lib/utils';
import gsap from 'gsap';

interface PullToRefreshProps {
  onRefresh?: () => Promise<void> | void;
  children: ReactNode;
  className?: string;
  disabled?: boolean;
}

const PullToRefresh = ({ onRefresh, children, className, disabled }: PullToRefreshProps) => {
  const ctx = useRefreshContext();
  const contentRef = useRef<HTMLDivElement>(null);
  const indicatorRef = useRef<HTMLDivElement>(null);

  const handleRefresh = async () => {
    if (onRefresh) {
      await onRefresh();
    } else if (ctx) {
      await ctx.triggerRefresh();
    }
  };

  const { phase, pullDistance, progress } = usePullToRefresh({
    onRefresh: handleRefresh,
    disabled,
  });

  const isVisible = phase !== 'idle';
  const isRefreshing = phase === 'refreshing';
  const isSuccess = phase === 'success';

  // Animate content slide using GSAP
  useEffect(() => {
    if (!contentRef.current) return;
    if (phase === 'pulling' || phase === 'ready') {
      // Instant follow during pull
      gsap.set(contentRef.current, { y: pullDistance });
    } else if (isVisible) {
      gsap.to(contentRef.current, { y: pullDistance, duration: 0.3, ease: 'power2.out' });
    } else {
      gsap.to(contentRef.current, { y: 0, duration: 0.4, ease: 'back.out(1.2)' });
    }
  }, [phase, pullDistance, isVisible]);

  // Animate success checkmark
  useEffect(() => {
    if (!indicatorRef.current) return;
    if (isSuccess) {
      gsap.fromTo(
        indicatorRef.current.querySelector('.success-check'),
        { scale: 0, opacity: 0 },
        { scale: 1, opacity: 1, duration: 0.3, ease: 'back.out(2)' }
      );
    }
  }, [isSuccess]);

  return (
    <div className={cn('relative', className)}>
      {/* iOS-style indicator — revealed behind content */}
      {isVisible && (
        <div
          ref={indicatorRef}
          className="absolute top-0 left-0 right-0 z-[60] flex items-center justify-center pointer-events-none"
          style={{ height: pullDistance }}
        >
          {isSuccess ? (
            <div className="success-check">
              <Check className="h-5 w-5 text-muted-foreground" strokeWidth={2.5} />
            </div>
          ) : isRefreshing ? (
            <div className="h-5 w-5 border-2 border-muted-foreground/30 border-t-muted-foreground rounded-full animate-spin" />
          ) : (
            /* Pulling — thin arc that fills as progress increases */
            <svg className="h-6 w-6" viewBox="0 0 24 24">
              <circle
                cx="12" cy="12" r="10"
                fill="none"
                className="stroke-muted-foreground/20"
                strokeWidth="2"
              />
              <circle
                cx="12" cy="12" r="10"
                fill="none"
                className="stroke-muted-foreground"
                strokeWidth="2"
                strokeLinecap="round"
                strokeDasharray={`${progress * 62.8} 62.8`}
                style={{
                  transform: 'rotate(-90deg)',
                  transformOrigin: 'center',
                  transition: 'none',
                }}
              />
            </svg>
          )}
        </div>
      )}

      {/* Content — slides down naturally like iOS overscroll */}
      <div ref={contentRef}>
        {children}
      </div>
    </div>
  );
};

export default PullToRefresh;
