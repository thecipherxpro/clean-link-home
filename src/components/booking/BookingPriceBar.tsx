import { cn } from '@/lib/utils';
import { useLanguage } from '@/i18n/LanguageContext';
import { Clock, Layers } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface Props {
  totalPrice: number;
  totalTime: number;
  discount: number;
  visible: boolean;
  numCleanings?: number;
}

const formatDuration = (mins: number) => {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? `${h}h${m > 0 ? ` ${m}m` : ''}` : `${m}m`;
};

const BookingPriceBar = ({ totalPrice, totalTime, discount, visible, numCleanings = 1 }: Props) => {
  const { language } = useLanguage();
  const pt = language === 'pt';
  const discounted = discount > 0 ? totalPrice * (1 - discount / 100) : totalPrice;
  const isRecurring = numCleanings > 1;
  const seriesTotal = discounted * numCleanings;

  return (
    <AnimatePresence>
      {visible && totalPrice > 0 && (
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 20, opacity: 0 }}
        >
          <div className="rounded-2xl bg-card border border-border shadow-lg px-4 py-3 flex items-center justify-between">
            <div className="flex flex-col gap-0.5">
              <div className="flex items-center gap-2 text-muted-foreground">
                <Clock className="h-4 w-4" />
                <span className="text-sm font-semibold">{formatDuration(totalTime)}</span>
              </div>
              {isRecurring && (
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <Layers className="h-3.5 w-3.5" />
                  <span className="text-xs font-medium">×{numCleanings} {pt ? 'limpezas' : 'cleanings'}</span>
                </div>
              )}
            </div>
            <div className="flex flex-col items-end">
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
              {isRecurring && (
                <span className="text-[11px] text-muted-foreground">
                  {pt ? 'Total' : 'Total'}: <span className="font-bold text-foreground">€{seriesTotal.toFixed(2)}</span>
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
