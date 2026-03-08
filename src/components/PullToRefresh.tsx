import { ReactNode } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Loader2, ArrowDown, Check } from 'lucide-react';
import { usePullToRefresh } from '@/hooks/use-pull-to-refresh';
import { useRefreshContext } from '@/contexts/RefreshContext';
import { cn } from '@/lib/utils';

interface PullToRefreshProps {
  onRefresh?: () => Promise<void> | void;
  children: ReactNode;
  className?: string;
  disabled?: boolean;
}

const PullToRefresh = ({ onRefresh, children, className, disabled }: PullToRefreshProps) => {
  const ctx = useRefreshContext();

  const handleRefresh = async () => {
    if (onRefresh) {
      await onRefresh();
    } else if (ctx) {
      await ctx.triggerRefresh();
    }
  };

  const { phase, pullDistance, progress, containerRef } = usePullToRefresh({
    onRefresh: handleRefresh,
    disabled,
  });

  const isVisible = phase !== 'idle';
  const isReady = phase === 'ready';
  const isRefreshing = phase === 'refreshing';
  const isSuccess = phase === 'success';

  return (
    <div ref={containerRef} className={cn('relative', className)}>
      {/* Pull indicator */}
      <AnimatePresence>
        {isVisible && (
          <motion.div
            className="absolute left-0 right-0 z-[60] flex items-center justify-center pointer-events-none"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, height: pullDistance }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
          >
            <motion.div
              className={cn(
                'flex h-10 w-10 items-center justify-center rounded-full shadow-md',
                isSuccess
                  ? 'bg-emerald-500 text-white'
                  : isRefreshing || isReady
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-card text-muted-foreground border border-border'
              )}
              initial={{ scale: 0.5 }}
              animate={{
                scale: isSuccess ? [1, 1.15, 1] : isRefreshing ? 1 : isReady ? 1.05 : 0.65 + progress * 0.35,
                rotate: isSuccess || isRefreshing ? 0 : progress * 180,
              }}
              exit={{ scale: 0, opacity: 0 }}
              transition={
                isSuccess
                  ? { scale: { duration: 0.35, ease: 'easeOut' } }
                  : { type: 'spring', stiffness: 300, damping: 22 }
              }
            >
              {isSuccess ? (
                <motion.div
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: 'spring', stiffness: 400, damping: 15 }}
                >
                  <Check className="h-5 w-5" strokeWidth={3} />
                </motion.div>
              ) : isRefreshing ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <ArrowDown className="h-5 w-5" />
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Content pushed down */}
      <motion.div
        animate={{ y: isVisible ? pullDistance : 0 }}
        transition={
          phase === 'pulling' || phase === 'ready'
            ? { type: 'tween', duration: 0 }
            : { type: 'spring', stiffness: 320, damping: 28 }
        }
      >
        {children}
      </motion.div>
    </div>
  );
};

export default PullToRefresh;
