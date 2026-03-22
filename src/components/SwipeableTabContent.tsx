import { useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface SwipeableTabContentProps {
  tabKeys: readonly string[];
  activeTab: string;
  onTabChange: (key: any) => void;
  children: React.ReactNode;
  className?: string;
}

const variants = {
  enter: (dir: number) => ({
    x: dir > 0 ? '30%' : '-30%',
    opacity: 0,
  }),
  center: {
    x: 0,
    opacity: 1,
  },
  exit: (dir: number) => ({
    x: dir > 0 ? '-15%' : '15%',
    opacity: 0,
  }),
};

const SwipeableTabContent = ({
  tabKeys,
  activeTab,
  onTabChange,
  children,
  className = '',
}: SwipeableTabContentProps) => {
  const [direction, setDirection] = useState(0);
  const prevTab = useRef(activeTab);
  const startX = useRef(0);
  const startY = useRef(0);

  // Track direction when tab changes
  if (prevTab.current !== activeTab) {
    const prevIdx = tabKeys.indexOf(prevTab.current);
    const nextIdx = tabKeys.indexOf(activeTab);
    if (nextIdx > prevIdx) setDirection(1);
    else if (nextIdx < prevIdx) setDirection(-1);
    prevTab.current = activeTab;
  }

  // Touch handlers for swipe detection (works well with scrolling)
  const onTouchStart = (e: React.TouchEvent) => {
    startX.current = e.touches[0].clientX;
    startY.current = e.touches[0].clientY;
  };

  const onTouchEnd = (e: React.TouchEvent) => {
    const dx = e.changedTouches[0].clientX - startX.current;
    const dy = e.changedTouches[0].clientY - startY.current;

    // Ignore vertical-dominant or short swipes
    if (Math.abs(dy) > Math.abs(dx)) return;
    if (Math.abs(dx) < 50) return;

    // Ignore swipes on interactive elements
    const target = e.target as HTMLElement;
    if (target.closest('input, textarea, select, [data-no-swipe], .overflow-x-auto, button, a')) return;

    const idx = tabKeys.indexOf(activeTab);
    if (dx < -50 && idx < tabKeys.length - 1) {
      if (navigator.vibrate) navigator.vibrate(8);
      onTabChange(tabKeys[idx + 1]);
    } else if (dx > 50 && idx > 0) {
      if (navigator.vibrate) navigator.vibrate(8);
      onTabChange(tabKeys[idx - 1]);
    }
  };

  return (
    <div
      className={`overflow-hidden ${className}`}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      <AnimatePresence mode="popLayout" custom={direction} initial={false}>
        <motion.div
          key={activeTab}
          custom={direction}
          variants={variants}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{
            x: { type: 'spring', stiffness: 500, damping: 40, mass: 0.6 },
            opacity: { duration: 0.12 },
          }}
        >
          {children}
        </motion.div>
      </AnimatePresence>
    </div>
  );
};

export default SwipeableTabContent;
