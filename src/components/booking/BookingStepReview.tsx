import { useLanguage } from '@/i18n/LanguageContext';
import { cn, formatTime12h } from '@/lib/utils';
import { MapPin, Package, Sparkles, Clock, CalendarIcon, Repeat, Tag, FileText, Layers } from 'lucide-react';
import { motion } from 'framer-motion';
import { format } from 'date-fns';
import type { Tables } from '@/integrations/supabase/types';
import type { Frequency } from './BookingStepSchedule';
import { DISCOUNT_MAP } from './BookingStepSchedule';

type Address = Tables<'addresses'>;
type PackageRow = Tables<'packages'>;
type ExtraRow = Tables<'extras'>;

interface Props {
  address: Address;
  pkg: PackageRow;
  extras: ExtraRow[];
  selectedExtras: string[];
  date: Date;
  time: string;
  notes: string;
  frequency: Frequency;
  totalPrice: number;
  totalTime: number;
  numCleanings: number;
  endDate?: Date;
}

const formatDuration = (mins: number) => {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? `${h}h${m > 0 ? ` ${m}m` : ''}` : `${m}m`;
};

const FREQ_LABELS: Record<Frequency, { en: string; pt: string }> = {
  once: { en: 'One-time', pt: 'Única vez' },
  weekly: { en: 'Weekly', pt: 'Semanal' },
  biweekly: { en: 'Bi-weekly', pt: 'Quinzenal' },
  monthly: { en: 'Monthly', pt: 'Mensal' },
};

const BookingStepReview = ({ address, pkg, extras, selectedExtras, date, time, notes, frequency, totalPrice, totalTime, numCleanings, endDate }: Props) => {
  const { t, language } = useLanguage();
  const pt = language === 'pt';
  const pkgName = pt ? pkg.name_pt : pkg.name_en;
  const discount = DISCOUNT_MAP[frequency];
  const discountedPrice = discount > 0 ? totalPrice * (1 - discount / 100) : totalPrice;
  const chosenExtras = extras.filter(e => selectedExtras.includes(e.id));
  const isRecurring = frequency !== 'once' && numCleanings > 1;
  const seriesTotalPrice = discountedPrice * numCleanings;

  const rows: { icon: React.ElementType; label: string; value: React.ReactNode }[] = [
    {
      icon: MapPin,
      label: t('address'),
      value: (
        <div>
          <p className="font-semibold text-foreground">{address.label}</p>
          <p className="text-sm text-muted-foreground">{address.street}, {address.city}</p>
        </div>
      ),
    },
    {
      icon: Package,
      label: t('package'),
      value: (
        <div>
          <p className="font-semibold text-foreground">{pkgName}</p>
          <p className="text-sm text-muted-foreground">€{Number(pkg.base_price).toFixed(2)} · {formatDuration(pkg.base_time_minutes)}</p>
        </div>
      ),
    },
  ];

  if (chosenExtras.length > 0) {
    rows.push({
      icon: Sparkles,
      label: t('extras'),
      value: (
        <div className="space-y-0.5">
          {chosenExtras.map(e => (
            <p key={e.id} className="text-sm text-foreground">
              + {pt ? e.name_pt : e.name_en}
              <span className="text-muted-foreground ml-1">€{Number(e.price).toFixed(2)}</span>
            </p>
          ))}
        </div>
      ),
    });
  }

  rows.push({
    icon: CalendarIcon,
    label: isRecurring ? (pt ? 'Período' : 'Period') : t('date_time'),
    value: isRecurring ? (
      <div>
        <p className="font-semibold text-foreground">
          {format(date, 'MMM d')} → {endDate ? format(endDate, 'MMM d, yyyy') : ''}
        </p>
        <p className="text-sm text-muted-foreground">{formatTime12h(time)}</p>
      </div>
    ) : (
      <p className="font-semibold text-foreground">
        {format(date, 'EEE, MMM d')} · {formatTime12h(time)}
      </p>
    ),
  });

  if (isRecurring) {
    rows.push({
      icon: Repeat,
      label: pt ? 'Frequência' : 'Frequency',
      value: (
        <div className="flex items-center gap-2">
          <span className="font-semibold text-foreground">{pt ? FREQ_LABELS[frequency].pt : FREQ_LABELS[frequency].en}</span>
          {discount > 0 && (
            <span className="flex items-center gap-0.5 rounded-full bg-accent-foreground px-2 py-0.5 text-[10px] font-bold text-accent">
              <Tag className="h-2.5 w-2.5" />
              -{discount}%
            </span>
          )}
        </div>
      ),
    });

    rows.push({
      icon: Layers,
      label: pt ? 'Total de Limpezas' : 'Total Cleanings',
      value: (
        <p className="font-semibold text-foreground">
          {numCleanings} {pt ? 'limpezas agendadas' : 'cleanings scheduled'}
        </p>
      ),
    });
  }

  if (notes.trim()) {
    rows.push({
      icon: FileText,
      label: t('notes'),
      value: <p className="text-sm text-foreground">{notes}</p>,
    });
  }

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      transition={{ duration: 0.25 }}
      className="space-y-4"
    >
      <div className="mb-1">
        <h2 className="text-xl font-bold text-foreground tracking-tight">{t('booking_summary')}</h2>
        <p className="text-sm text-muted-foreground mt-0.5">{pt ? 'Reveja os detalhes antes de publicar' : 'Review details before posting'}</p>
      </div>

      <div className="rounded-2xl bg-card overflow-hidden">
        {rows.map((row, i) => (
          <motion.div
            key={row.label}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            className={cn('flex items-start gap-3 px-4 py-3.5', i > 0 && 'border-t border-border')}
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted mt-0.5">
              <row.icon className="h-4 w-4 text-muted-foreground" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-0.5">{row.label}</p>
              {row.value}
            </div>
          </motion.div>
        ))}
      </div>

      {/* Price Summary */}
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.2 }}
        className="rounded-2xl bg-primary p-4"
      >
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-primary-foreground/70 uppercase tracking-wider">{t('total_time')}</p>
            <p className="text-sm font-bold text-primary-foreground flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              {formatDuration(totalTime)}{isRecurring ? ` × ${numCleanings}` : ''}
            </p>
          </div>
          <div className="text-right">
            {isRecurring ? (
              <>
                <p className="text-xs text-primary-foreground/70 uppercase tracking-wider">
                  {pt ? 'Por visita' : 'Per visit'}
                </p>
                <div className="flex items-center gap-2">
                  {discount > 0 && (
                    <span className="text-sm text-primary-foreground/50 line-through">€{totalPrice.toFixed(2)}</span>
                  )}
                  <span className="text-lg font-bold text-primary-foreground">€{discountedPrice.toFixed(2)}</span>
                </div>
                <p className="text-xs text-primary-foreground/70 mt-0.5">
                  {pt ? 'Série total' : 'Series total'}: <span className="font-bold text-primary-foreground">€{seriesTotalPrice.toFixed(2)}</span>
                </p>
              </>
            ) : (
              <>
                <p className="text-xs text-primary-foreground/70 uppercase tracking-wider">{t('total_price')}</p>
                <span className="text-2xl font-bold text-primary-foreground">€{discountedPrice.toFixed(2)}</span>
              </>
            )}
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};

export default BookingStepReview;
