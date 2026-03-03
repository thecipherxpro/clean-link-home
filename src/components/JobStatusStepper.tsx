import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useLanguage } from '@/i18n/LanguageContext';

const STEPS = [
  { status: 'accepted', en: 'Accepted', pt: 'Aceite' },
  { status: 'on_the_way', en: 'On the Way', pt: 'A Caminho' },
  { status: 'arrived', en: 'Arrived', pt: 'Chegou' },
  { status: 'job_started', en: 'Started', pt: 'Iniciado' },
  { status: 'completed', en: 'Completed', pt: 'Concluído' },
] as const;

const STATUS_ORDER = STEPS.map(s => s.status);

interface JobStatusStepperProps {
  currentStatus: string;
  className?: string;
}

const JobStatusStepper = ({ currentStatus, className }: JobStatusStepperProps) => {
  const { language } = useLanguage();
  const currentIdx = STATUS_ORDER.indexOf(currentStatus as any);

  return (
    <div className={cn('flex flex-col', className)}>
      {STEPS.map((step, i) => {
        const isCompleted = currentIdx > i;
        const isCurrent = currentIdx === i;
        const isLast = i === STEPS.length - 1;

        return (
          <div key={step.status} className="flex items-stretch">
            {/* Left column: dot + line */}
            <div className="flex flex-col items-center w-7 shrink-0">
              {/* Dot / check */}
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
              {/* Vertical line */}
              {!isLast && (
                <div className={cn(
                  'w-[3px] flex-1 min-h-[32px] rounded-full',
                  isCompleted ? 'bg-foreground' : 'bg-border'
                )} />
              )}
            </div>

            {/* Right column: label */}
            <div className={cn(
              'ml-3 pb-5',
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
            </div>
          </div>
        );
      })}
    </div>
  );
};

export { JobStatusStepper, STATUS_ORDER };
export default JobStatusStepper;
