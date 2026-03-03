import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useLanguage } from '@/i18n/LanguageContext';

const STEPS = [
  { status: 'accepted', en: 'Accepted', pt: 'Aceite', offsetPct: 0 },
  { status: 'on_the_way', en: 'On the Way', pt: 'A Caminho', offsetPct: 0.05 },
  { status: 'arrived', en: 'Arrived', pt: 'Chegou', offsetPct: 0.15 },
  { status: 'job_started', en: 'Started', pt: 'Iniciado', offsetPct: 0.2 },
  { status: 'completed', en: 'Completed', pt: 'Concluído', offsetPct: 1 },
] as const;

const STATUS_ORDER = STEPS.map(s => s.status);

const formatTime12h = (h: number, m: number) => {
  const ampm = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 || 12;
  return `${h12}:${String(m).padStart(2, '0')} ${ampm}`;
};

interface JobStatusStepperProps {
  currentStatus: string;
  className?: string;
  /** e.g. "14:00" */
  scheduledTime?: string;
  /** Total job duration in minutes */
  totalTimeMinutes?: number;
}

const JobStatusStepper = ({ currentStatus, className, scheduledTime, totalTimeMinutes }: JobStatusStepperProps) => {
  const { language } = useLanguage();
  const currentIdx = STATUS_ORDER.indexOf(currentStatus as any);

  // Compute ETA for each step
  const getEta = (offsetPct: number): string | null => {
    if (!scheduledTime || !totalTimeMinutes) return null;
    const [h, m] = scheduledTime.split(':').map(Number);
    const baseMinutes = h * 60 + m;
    const etaMinutes = baseMinutes + Math.round(totalTimeMinutes * offsetPct);
    return formatTime12h(Math.floor(etaMinutes / 60) % 24, etaMinutes % 60);
  };

  return (
    <div className={cn('flex flex-col', className)}>
      {STEPS.map((step, i) => {
        const isCompleted = currentIdx > i;
        const isCurrent = currentIdx === i;
        const isLast = i === STEPS.length - 1;
        const eta = getEta(step.offsetPct);

        return (
          <div key={step.status} className="flex items-stretch">
            {/* Left column: dot + line */}
            <div className="flex flex-col items-center w-7 shrink-0">
              <div className={cn(
                'flex items-center justify-center rounded-full shrink-0 transition-all',
                isCompleted
                  ? 'h-6 w-6 bg-foreground'
                  : isCurrent
                    ? 'h-6 w-6 bg-foreground ring-4 ring-foreground/15'
                    : 'h-3.5 w-3.5 mt-[5px] border-[2.5px] border-muted-foreground/30 bg-background'
              )}>
                {isCompleted && <Check className="h-3.5 w-3.5 text-background" strokeWidth={3.5} />}
                {isCurrent && <div className="h-2 w-2 rounded-full bg-background" />}
              </div>
              {!isLast && (
                <div className={cn(
                  'w-[3px] flex-1 min-h-[32px] rounded-full',
                  isCompleted ? 'bg-foreground' : 'bg-border'
                )} />
              )}
            </div>

            {/* Right column: label + ETA */}
            <div className={cn(
              'ml-3 pb-5 flex items-baseline justify-between flex-1',
              isLast && 'pb-0'
            )}>
              <p className={cn(
                'text-sm leading-tight',
                isCompleted || isCurrent
                  ? 'font-bold text-foreground'
                  : 'font-medium text-muted-foreground'
              )}>
                {language === 'pt' ? step.pt : step.en}
              </p>
              {eta && (
                <span className={cn(
                  'text-xs tabular-nums ml-3',
                  isCompleted || isCurrent
                    ? 'font-bold text-foreground'
                    : 'text-muted-foreground'
                )}>
                  {eta}
                </span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export { JobStatusStepper, STATUS_ORDER };
export default JobStatusStepper;
