import { useLanguage } from '@/i18n/LanguageContext';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { CalendarIcon, Clock, Repeat, Tag, Zap } from 'lucide-react';
import { motion } from 'framer-motion';
import { format } from 'date-fns';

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
}

const FREQUENCY_OPTIONS: FrequencyOption[] = [
  { key: 'once', label_en: 'One-time', label_pt: 'Única vez', desc_en: 'Single booking', desc_pt: 'Reserva única' },
  { key: 'weekly', label_en: 'Weekly', label_pt: 'Semanal', desc_en: 'Every week', desc_pt: 'Toda semana' },
  { key: 'biweekly', label_en: 'Bi-weekly', label_pt: 'Quinzenal', desc_en: 'Every 2 weeks', desc_pt: 'A cada 2 semanas' },
  { key: 'monthly', label_en: 'Monthly', label_pt: 'Mensal', desc_en: 'Once a month', desc_pt: 'Uma vez por mês' },
];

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
}

const BookingStepSchedule = ({
  selectedDate, onSelectDate,
  selectedTime, onSelectTime,
  notes, onChangeNotes,
  frequency, onChangeFrequency,
  basePrice,
}: Props) => {
  const { t, language } = useLanguage();
  const pt = language === 'pt';
  const discount = DISCOUNT_MAP[frequency];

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
        <h2 className="text-xl font-bold text-foreground tracking-tight mb-1">
          {pt ? 'Agendar Limpeza' : 'Schedule Cleaning'}
        </h2>
        <p className="text-sm text-muted-foreground mb-3 flex items-center gap-1.5">
          <Repeat className="h-3.5 w-3.5" />
          {pt ? 'Economize com planos recorrentes' : 'Save with recurring plans'}
        </p>

        <div className="grid grid-cols-2 gap-2">
          {FREQUENCY_OPTIONS.map((opt) => {
            const active = frequency === opt.key;
            const disc = DISCOUNT_MAP[opt.key];
            return (
              <button
                key={opt.key}
                onClick={() => onChangeFrequency(opt.key)}
                className={cn(
                  'relative flex flex-col items-start rounded-2xl border-2 p-3.5 text-left transition-all active:scale-[0.97]',
                  active
                    ? 'border-primary bg-primary/5 shadow-sm'
                    : 'border-transparent bg-card'
                )}
              >
                {disc > 0 && (
                  <span className="absolute -top-2 right-2 flex items-center gap-0.5 rounded-full bg-accent-foreground px-2 py-0.5 text-[10px] font-bold text-accent">
                    <Tag className="h-2.5 w-2.5" />
                    -{disc}%
                  </span>
                )}
                <span className={cn('text-sm font-bold', active ? 'text-primary' : 'text-foreground')}>
                  {pt ? opt.label_pt : opt.label_en}
                </span>
                <span className="text-xs text-muted-foreground mt-0.5">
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
            className="mt-2 flex items-center gap-2 rounded-xl bg-accent px-3 py-2"
          >
            <Zap className="h-4 w-4 text-accent-foreground" />
            <span className="text-xs font-semibold text-accent-foreground">
              {pt ? `Poupa ${discount}% — €${(basePrice * discount / 100).toFixed(2)} por visita` : `Save ${discount}% — €${(basePrice * discount / 100).toFixed(2)} per visit`}
            </span>
          </motion.div>
        )}
      </div>

      {/* Date Picker */}
      <div>
        <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">
          {t('scheduled_date')}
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
export { DISCOUNT_MAP };
export type { Frequency };
