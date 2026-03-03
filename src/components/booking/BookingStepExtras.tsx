import { useLanguage } from '@/i18n/LanguageContext';
import { cn } from '@/lib/utils';
import { Clock, Plus, Minus } from 'lucide-react';
import { motion } from 'framer-motion';
import type { Tables } from '@/integrations/supabase/types';

type ExtraRow = Tables<'extras'>;

interface Props {
  extras: ExtraRow[];
  selectedExtras: string[];
  onToggle: (id: string) => void;
}

const BookingStepExtras = ({ extras, selectedExtras, onToggle }: Props) => {
  const { t, language } = useLanguage();

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      transition={{ duration: 0.25 }}
      className="space-y-3"
    >
      <div className="mb-1">
        <h2 className="text-xl font-bold text-foreground tracking-tight">{t('extras')}</h2>
        <p className="text-sm text-muted-foreground mt-0.5 flex items-center gap-1.5">
          <Clock className="h-3.5 w-3.5" />
          {t('each_extra_time')}
        </p>
      </div>

      {extras.length === 0 && (
        <div className="rounded-2xl bg-card p-6 text-center">
          <p className="text-sm text-muted-foreground">{t('no_extras_selected')}</p>
        </div>
      )}

      {extras.map((extra, i) => {
        const name = language === 'pt' ? extra.name_pt : extra.name_en;
        const checked = selectedExtras.includes(extra.id);
        return (
          <motion.button
            key={extra.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            onClick={() => onToggle(extra.id)}
            className={cn(
              'flex w-full items-center gap-3.5 rounded-2xl border-2 p-4 text-left transition-all active:scale-[0.98]',
              checked
                ? 'border-primary bg-primary/5 shadow-sm'
                : 'border-transparent bg-card'
            )}
          >
            <div className={cn(
              'flex h-9 w-9 items-center justify-center rounded-xl transition-colors',
              checked ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
            )}>
              {checked ? <Minus className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-foreground">{name}</p>
              <p className="text-sm text-muted-foreground">+{extra.time_minutes}{t('minutes')}</p>
            </div>
            <span className={cn(
              'text-sm font-bold tabular-nums',
              checked ? 'text-primary' : 'text-muted-foreground'
            )}>
              +€{Number(extra.price).toFixed(2)}
            </span>
          </motion.button>
        );
      })}
    </motion.div>
  );
};

export default BookingStepExtras;
