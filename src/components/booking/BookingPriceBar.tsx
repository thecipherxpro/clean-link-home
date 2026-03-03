import { cn } from '@/lib/utils';
import { useLanguage } from '@/i18n/LanguageContext';
import { Clock } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface Props {
  totalPrice: number;
  totalTime: number;
  discount: number;
  visible: boolean;
}

const formatDuration = (mins: number) => {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? `${h}h${m > 0 ? ` ${m}m` : ''}` : `${m}m`;
};

const BookingPriceBar = ({ totalPrice, totalTime, discount, visible }: Props) => {
  const { t } = useLanguage();
  const discounted = discount > 0 ? totalPrice * (1 - discount / 100) : totalPrice;

  return (
    <AnimatePresence>
      {visible && totalPrice > 0 && (
        <motion.div
          initial={{ y: 80, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 80, opacity: 0 }}
          className="fixed bottom-[72px] left-0 right-0 z-30 px-4 pb-2"
        >
          <div className="rounded-2xl bg-card border border-border shadow-lg px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2 text-muted-foreground">
              <Clock className="h-4 w-4" />
              <span className="text-sm font-semibold">{formatDuration(totalTime)}</span>
            </div>
            <div className="flex items-center gap-2">
              {discount > 0 && (
                <span className="text-sm text-muted-foreground line-through">€{totalPrice.toFixed(2)}</span>
              )}
              <span className="text-lg font-bold text-primary">€{discounted.toFixed(2)}</span>
              {discount > 0 && (
                <span className="text-[10px] font-bold bg-accent-foreground text-accent rounded-full px-1.5 py-0.5">
                  -{discount}%
                </span>
              )}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default BookingPriceBar;
