import { Check, ThumbsUp, Navigation, MapPinCheck, Play, Flag } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useLanguage } from '@/i18n/LanguageContext';

const STEPS = [
  { status: 'accepted', en: 'Accepted', pt: 'Aceite', Icon: ThumbsUp },
  { status: 'on_the_way', en: 'On the Way', pt: 'A Caminho', Icon: Navigation },
  { status: 'arrived', en: 'Arrived', pt: 'Chegou', Icon: MapPinCheck },
  { status: 'job_started', en: 'Started', pt: 'Iniciado', Icon: Play },
  { status: 'completed', en: 'Completed', pt: 'Concluído', Icon: Flag },
] as const;

const STATUS_ORDER = STEPS.map(s => s.status);

const formatTs = (iso: string) => {
  const d = new Date(iso);
  const h = d.getHours();
  const m = d.getMinutes();
  const ampm = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 || 12;
  return `${h12}:${String(m).padStart(2, '0')} ${ampm}`;
};

interface JobStatusStepperProps {
  currentStatus: string;
  className?: string;
  /** Map of status -> ISO timestamp when that status was reached */
  timestamps?: Record<string, string>;
}

const JobStatusStepper = ({ currentStatus, className, timestamps = {} }: JobStatusStepperProps) => {
  const { language } = useLanguage();
  const currentIdx = STATUS_ORDER.indexOf(currentStatus as any);

  return (
    <div className={cn('flex flex-col', className)}>
      {STEPS.map((step, i) => {
        const isCompleted = currentIdx > i;
        const isCurrent = currentIdx === i;
        const isLast = i === STEPS.length - 1;
        const StepIcon = step.Icon;
        const ts = timestamps[step.status];

        return (
          <div key={step.status} className="flex items-stretch">
            {/* Left column: icon dot + line */}
            <div className="flex flex-col items-center w-8 shrink-0">
              <div className={cn(
                'flex items-center justify-center rounded-full shrink-0 transition-all',
                isCompleted
                  ? 'h-7 w-7 bg-foreground'
                  : isCurrent
                    ? 'h-7 w-7 bg-foreground ring-4 ring-foreground/15'
                    : 'h-7 w-7 border-[2.5px] border-muted-foreground/30 bg-background'
              )}>
                {isCompleted ? (
                  <Check className="h-3.5 w-3.5 text-background" strokeWidth={3.5} />
                ) : (
                  <StepIcon className={cn(
                    'h-3.5 w-3.5',
                    isCurrent ? 'text-background' : 'text-muted-foreground/40'
                  )} strokeWidth={2.5} />
                )}
              </div>
              {!isLast && (
                <div className={cn(
                  'w-[3px] flex-1 min-h-[28px] rounded-full',
                  isCompleted ? 'bg-foreground' : 'bg-border'
                )} />
              )}
            </div>

            {/* Right column: label + timestamp */}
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
              {ts && (
                <span className={cn(
                  'text-xs tabular-nums ml-3',
                  isCompleted || isCurrent
                    ? 'font-bold text-foreground'
                    : 'text-muted-foreground'
                )}>
                  {formatTs(ts)}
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
