import { useMemo } from 'react';
import { useLanguage } from '@/i18n/LanguageContext';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { CalendarIcon, Clock, Repeat, Tag, Zap, CalendarRange, List, Sparkles, CalendarDays, CalendarClock, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { format, addDays, addWeeks, addMonths, isBefore, isEqual } from 'date-fns';

type Frequency = 'once' | 'weekly' | 'biweekly' | 'monthly';

const DISCOUNT_MAP: Record<Frequency, number> = {
  once: 0,
  weekly: 10,
  biweekly: 5,
  monthly: 0,
};

interface FrequencyOption {
  key: Frequency;
  label_en: string;
  label_pt: string;
  desc_en: string;
  desc_pt: string;
  icon: typeof Sparkles;
}

const FREQUENCY_OPTIONS: FrequencyOption[] = [
  { key: 'once', label_en: 'One-time', label_pt: 'Única vez', desc_en: 'Single cleaning session', desc_pt: 'Sessão única de limpeza', icon: Sparkles },
  { key: 'weekly', label_en: 'Weekly', label_pt: 'Semanal', desc_en: 'Every week, best value', desc_pt: 'Toda semana, melhor valor', icon: CalendarDays },
  { key: 'biweekly', label_en: 'Bi-weekly', label_pt: 'Quinzenal', desc_en: 'Every two weeks', desc_pt: 'A cada duas semanas', icon: CalendarRange },
  { key: 'monthly', label_en: 'Monthly', label_pt: 'Mensal', desc_en: 'Once a month', desc_pt: 'Uma vez por mês', icon: CalendarClock },
];

/** Generate all cleaning dates between start and end based on frequency */
const generateCleaningDates = (start: Date, end: Date, freq: Frequency): Date[] => {
  const dates: Date[] = [];
  let current = new Date(start);
  const maxDates = 52; // Safety cap

  while ((isBefore(current, end) || isEqual(current, end)) && dates.length < maxDates) {
    dates.push(new Date(current));
    if (freq === 'weekly') current = addWeeks(current, 1);
    else if (freq === 'biweekly') current = addWeeks(current, 2);
    else if (freq === 'monthly') current = addMonths(current, 1);
    else break;
  }
  return dates;
};

interface Props {
  selectedDate?: Date;
  onSelectDate: (date: Date | undefined) => void;
  selectedTime: string;
  onSelectTime: (time: string) => void;
  notes: string;
  onChangeNotes: (notes: string) => void;
  frequency: Frequency;
  onChangeFrequency: (f: Frequency) => void;
  basePrice: number;
  endDate?: Date;
  onSelectEndDate: (date: Date | undefined) => void;
}

const BookingStepSchedule = ({
  selectedDate, onSelectDate,
  selectedTime, onSelectTime,
  notes, onChangeNotes,
  frequency, onChangeFrequency,
  basePrice,
  endDate, onSelectEndDate,
}: Props) => {
  const { t, language } = useLanguage();
  const pt = language === 'pt';
  const discount = DISCOUNT_MAP[frequency];
  const isRecurring = frequency !== 'once';

  const cleaningDates = useMemo(() => {
    if (!isRecurring || !selectedDate || !endDate) return [];
    return generateCleaningDates(selectedDate, endDate, frequency);
  }, [selectedDate, endDate, frequency, isRecurring]);

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      transition={{ duration: 0.25 }}
      className="space-y-5"
    >
      {/* Frequency Selector */}
      <div>
        <h2 className="text-lg font-black text-foreground tracking-tight mb-0.5">
          {pt ? 'Com que frequência?' : 'How Often?'}
        </h2>
        <p className="text-sm text-muted-foreground mb-4">
          {pt ? 'Economize com limpezas recorrentes' : 'Save with recurring cleanings'}
        </p>

        <div className="grid grid-cols-2 gap-3">
          {FREQUENCY_OPTIONS.map((opt) => {
            const active = frequency === opt.key;
            const disc = DISCOUNT_MAP[opt.key];
            const Icon = opt.icon;
            const discountColor = disc >= 10
              ? 'hsl(160 84% 39%)' // emerald for best deal
              : disc >= 5
                ? 'hsl(160 84% 39%)'
                : disc > 0
                  ? 'hsl(160 84% 39%)'
                  : undefined;

            return (
              <button
                key={opt.key}
                onClick={() => onChangeFrequency(opt.key)}
                className={cn(
                  'relative flex flex-col items-start rounded-2xl border-2 p-4 pb-5 text-left transition-all active:scale-[0.97] min-h-[130px]',
                  active
                    ? 'bg-foreground border-foreground'
                    : 'bg-card border-border'
                )}
                style={disc > 0 && !active ? { borderColor: discountColor } : undefined}
              >
                {/* Icon */}
                <div className={cn(
                  'flex h-10 w-10 items-center justify-center rounded-xl mb-auto',
                  active ? 'bg-muted/20' : 'bg-muted/60'
                )}>
                  <Icon className={cn('h-5 w-5', active ? 'text-background' : 'text-foreground')} />
                </div>

                {/* Checkmark for selected */}
                {active && (
                  <div className="absolute top-3.5 right-3.5 flex h-7 w-7 items-center justify-center rounded-full bg-primary">
                    <Check className="h-4 w-4 text-primary-foreground" strokeWidth={3} />
                  </div>
                )}

                {/* Discount badge */}
                {disc > 0 && !active && (
                  <span
                    className="absolute top-3.5 right-3.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                    style={{ backgroundColor: `${discountColor}18`, color: discountColor, border: `1.5px solid ${discountColor}40` }}
                  >
                    {disc}% off
                  </span>
                )}
                {disc > 0 && active && (
                  <span className="absolute top-3.5 right-12 rounded-full bg-primary/20 px-2.5 py-0.5 text-[11px] font-bold text-primary-foreground">
                    {disc}% off
                  </span>
                )}

                {/* Labels */}
                <span className={cn('text-[15px] font-black mt-3', active ? 'text-background' : 'text-foreground')}>
                  {pt ? opt.label_pt : opt.label_en}
                </span>
                <span className={cn('text-[12px] mt-0.5 leading-tight', active ? 'text-background/60' : 'text-muted-foreground')}>
                  {pt ? opt.desc_pt : opt.desc_en}
                </span>
              </button>
            );
          })}
        </div>

        {discount > 0 && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            className="mt-3 flex items-center gap-2 rounded-xl bg-accent px-3 py-2.5"
          >
            <Zap className="h-4 w-4 text-accent-foreground" />
            <span className="text-xs font-semibold text-accent-foreground">
              {pt ? `Poupa ${discount}% — €${(basePrice * discount / 100).toFixed(2)} por visita` : `Save ${discount}% — €${(basePrice * discount / 100).toFixed(2)} per visit`}
            </span>
          </motion.div>
        )}
      </div>

      {/* First Cleaning Date */}
      <div>
        <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">
          {isRecurring
            ? (pt ? 'Primeira Limpeza' : 'First Cleaning Date')
            : t('scheduled_date')
          }
        </label>
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              className={cn(
                'w-full justify-start text-left font-normal rounded-xl h-12 border-2',
                !selectedDate && 'text-muted-foreground',
                selectedDate && 'border-primary/30'
              )}
            >
              <CalendarIcon className="mr-2 h-4 w-4" />
              {selectedDate ? format(selectedDate, 'EEEE, MMM d, yyyy') : (pt ? 'Selecionar data' : 'Select date')}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar
              mode="single"
              selected={selectedDate}
              onSelect={onSelectDate}
              disabled={date => date < new Date()}
              initialFocus
              className="p-3 pointer-events-auto"
            />
          </PopoverContent>
        </Popover>
      </div>

      {/* Last Cleaning Date - only for recurring */}
      <AnimatePresence>
        {isRecurring && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
          >
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">
              <CalendarRange className="inline h-3 w-3 mr-1 -mt-0.5" />
              {pt ? 'Última Limpeza' : 'Last Cleaning Date'}
            </label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    'w-full justify-start text-left font-normal rounded-xl h-12 border-2',
                    !endDate && 'text-muted-foreground',
                    endDate && 'border-primary/30'
                  )}
                >
                  <CalendarRange className="mr-2 h-4 w-4" />
                  {endDate ? format(endDate, 'EEEE, MMM d, yyyy') : (pt ? 'Selecionar data final' : 'Select end date')}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={endDate}
                  onSelect={onSelectEndDate}
                  disabled={date => date < (selectedDate ? addDays(selectedDate, 1) : new Date())}
                  initialFocus
                  className="p-3 pointer-events-auto"
                />
              </PopoverContent>
            </Popover>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Cleaning Dates List */}
      <AnimatePresence>
        {isRecurring && cleaningDates.length > 0 && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25 }}
          >
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 flex items-center gap-1">
              <List className="h-3 w-3" />
              {pt ? `${cleaningDates.length} Limpezas Agendadas` : `${cleaningDates.length} Scheduled Cleanings`}
            </label>
            <div className="rounded-2xl bg-card overflow-hidden max-h-48 overflow-y-auto">
              {cleaningDates.map((d, i) => (
                <motion.div
                  key={d.toISOString()}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.03 }}
                  className={cn(
                    'flex items-center gap-3 px-4 py-2.5',
                    i > 0 && 'border-t border-border'
                  )}
                >
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                    <span className="text-xs font-bold text-primary">{i + 1}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground">
                      {format(d, 'EEEE, MMM d, yyyy')}
                    </p>
                  </div>
                  {i === 0 && (
                    <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary">
                      {pt ? '1ª' : '1st'}
                    </span>
                  )}
                  {i === cleaningDates.length - 1 && i !== 0 && (
                    <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-bold text-muted-foreground">
                      {pt ? 'Última' : 'Last'}
                    </span>
                  )}
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Time Input */}
      <div>
        <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">
          {t('scheduled_time')}
        </label>
        <div className="relative">
          <Clock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
          <Input
            type="time"
            value={selectedTime}
            onChange={e => onSelectTime(e.target.value)}
            className={cn('rounded-xl pl-10 h-12 border-2', selectedTime && 'border-primary/30')}
            min="08:00"
            max="18:00"
          />
        </div>
      </div>

      {/* Notes */}
      <div>
        <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">
          {t('notes')} <span className="text-muted-foreground/60 normal-case font-normal">({t('optional')})</span>
        </label>
        <Textarea
          value={notes}
          onChange={e => onChangeNotes(e.target.value)}
          placeholder={t('notes_placeholder')}
          maxLength={500}
          rows={3}
          className="rounded-xl border-2"
        />
      </div>
    </motion.div>
  );
};

export default BookingStepSchedule;
export { DISCOUNT_MAP, generateCleaningDates };
export type { Frequency };
