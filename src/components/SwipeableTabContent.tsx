import { useRef, useCallback, useState } from 'react';
import { motion, AnimatePresence, type PanInfo } from 'framer-motion';

interface SwipeableTabContentProps {
  tabKeys: string[];
  activeTab: string;
  onTabChange: (key: string) => void;
  children: React.ReactNode;
  direction?: number;
  className?: string;
  /** Minimum horizontal swipe distance in px (default 50) */
  threshold?: number;
}

const variants = {
  enter: (dir: number) => ({
    x: dir > 0 ? '40%' : '-40%',
    opacity: 0,
  }),
  center: {
    x: 0,
    opacity: 1,
  },
  exit: (dir: number) => ({
    x: dir > 0 ? '-40%' : '40%',
    opacity: 0,
  }),
};

const SwipeableTabContent = ({
  tabKeys,
  activeTab,
  onTabChange,
  children,
  className = '',
  threshold = 50,
}: SwipeableTabContentProps) => {
  const [direction, setDirection] = useState(0);
  const startX = useRef(0);
  const startY = useRef(0);
  const swiping = useRef(false);

  const handleDragEnd = useCallback(
    (_: any, info: PanInfo) => {
      const { offset, velocity } = info;
      // Ignore vertical-dominant swipes
      if (Math.abs(offset.y) > Math.abs(offset.x)) return;

      const idx = tabKeys.indexOf(activeTab);
      const swipeThreshold = threshold;
      const velocityThreshold = 300;

      if ((offset.x < -swipeThreshold || velocity.x < -velocityThreshold) && idx < tabKeys.length - 1) {
        setDirection(1);
        onTabChange(tabKeys[idx + 1]);
      } else if ((offset.x > swipeThreshold || velocity.x > velocityThreshold) && idx > 0) {
        setDirection(-1);
        onTabChange(tabKeys[idx - 1]);
      }
    },
    [activeTab, tabKeys, onTabChange, threshold]
  );

  // Track direction when tab changes externally (tap)
  const prevTab = useRef(activeTab);
  if (prevTab.current !== activeTab) {
    const prevIdx = tabKeys.indexOf(prevTab.current);
    const nextIdx = tabKeys.indexOf(activeTab);
    if (nextIdx > prevIdx) setDirection(1);
    else if (nextIdx < prevIdx) setDirection(-1);
    prevTab.current = activeTab;
  }

  return (
    <div className={`overflow-hidden ${className}`}>
      <AnimatePresence mode="popLayout" custom={direction} initial={false}>
        <motion.div
          key={activeTab}
          custom={direction}
          variants={variants}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{
            x: { type: 'spring', stiffness: 400, damping: 35, mass: 0.8 },
            opacity: { duration: 0.15 },
          }}
          drag="x"
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.12}
          onDragEnd={handleDragEnd}
          style={{ touchAction: 'pan-y' }}
        >
          {children}
        </motion.div>
      </AnimatePresence>
    </div>
  );
};

export default SwipeableTabContent;
