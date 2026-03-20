import { ReactNode } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check } from 'lucide-react';
import { usePullToRefresh } from '@/hooks/use-pull-to-refresh';
import { useQueryClient } from '@tanstack/react-query';
import { cn } from '@/lib/utils';

interface PullToRefreshProps {
  onRefresh?: () => Promise<void> | void;
  children: ReactNode;
  className?: string;
  disabled?: boolean;
}

const PullToRefresh = ({ onRefresh, children, className, disabled }: PullToRefreshProps) => {
  const queryClient = useQueryClient();

  const handleRefresh = async () => {
    if (onRefresh) {
      await onRefresh();
    } else {
      await queryClient.invalidateQueries();
    }
  };

  const { phase, pullDistance, progress } = usePullToRefresh({
    onRefresh: handleRefresh,
    disabled,
  });

  const isVisible = phase !== 'idle';
  const isRefreshing = phase === 'refreshing';
  const isSuccess = phase === 'success';

  return (
    <div className={cn('relative', className)}>
      {/* iOS-style indicator — revealed behind content */}
      <AnimatePresence>
        {isVisible && (
          <motion.div
            className="absolute top-0 left-0 right-0 z-[60] flex items-center justify-center pointer-events-none"
            style={{ height: pullDistance }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            {isSuccess ? (
              <motion.div
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0, opacity: 0 }}
                transition={{ type: 'spring', stiffness: 400, damping: 20 }}
              >
                <Check className="h-5 w-5 text-muted-foreground" strokeWidth={2.5} />
              </motion.div>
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
          </motion.div>
        )}
      </AnimatePresence>

      {/* Content — slides down naturally like iOS overscroll */}
      <motion.div
        animate={{ y: isVisible ? pullDistance : 0 }}
        transition={
          phase === 'pulling' || phase === 'ready'
            ? { type: 'tween', duration: 0 }
            : { type: 'spring', stiffness: 400, damping: 30 }
        }
      >
        {children}
      </motion.div>
    </div>
  );
};

export default PullToRefresh;
