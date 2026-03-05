import { ReactNode } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Loader2, ArrowDown } from 'lucide-react';
import { usePullToRefresh } from '@/hooks/use-pull-to-refresh';
import { cn } from '@/lib/utils';

interface PullToRefreshProps {
  onRefresh: () => Promise<void> | void;
  children: ReactNode;
  className?: string;
  disabled?: boolean;
}

const PullToRefresh = ({ onRefresh, children, className, disabled }: PullToRefreshProps) => {
  const { pulling, refreshing, pullDistance, progress, containerRef } = usePullToRefresh({
    onRefresh,
    disabled,
  });

  const isVisible = pulling || refreshing;
  const ready = progress >= 1;

  return (
    <div ref={containerRef} className={cn('relative', className)}>
      {/* Indicator */}
      <AnimatePresence>
        {isVisible && (
          <motion.div
            className="absolute left-0 right-0 z-40 flex items-center justify-center pointer-events-none"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, height: pullDistance }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
          >
            <motion.div
              className={cn(
                'flex h-9 w-9 items-center justify-center rounded-full shadow-lg border',
                ready || refreshing
                  ? 'bg-primary text-primary-foreground border-primary/20'
                  : 'bg-card text-muted-foreground border-border'
              )}
              animate={{
                scale: refreshing ? 1 : ready ? 1.1 : 0.7 + progress * 0.3,
                rotate: refreshing ? 360 : ready ? 180 : progress * 180,
              }}
              transition={
                refreshing
                  ? { rotate: { repeat: Infinity, duration: 0.8, ease: 'linear' } }
                  : { type: 'spring', stiffness: 300, damping: 20 }
              }
            >
              {refreshing ? (
                <Loader2 className="h-4.5 w-4.5 animate-spin" />
              ) : (
                <ArrowDown className="h-4.5 w-4.5" />
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Content pushed down */}
      <motion.div
        animate={{ y: isVisible ? pullDistance : 0 }}
        transition={
          pulling
            ? { type: 'tween', duration: 0 }
            : { type: 'spring', stiffness: 300, damping: 30 }
        }
      >
        {children}
      </motion.div>
    </div>
  );
};

export default PullToRefresh;
