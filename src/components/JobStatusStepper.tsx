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
    <div className={cn('flex items-center justify-between gap-1', className)}>
      {STEPS.map((step, i) => {
        const isCompleted = currentIdx > i;
        const isCurrent = currentIdx === i;
        return (
          <div key={step.status} className="flex flex-col items-center flex-1 min-w-0">
            <div className="flex items-center w-full">
              {i > 0 && (
                <div className={cn(
                  'flex-1 h-0.5 rounded-full transition-colors',
                  isCompleted ? 'bg-primary' : 'bg-border'
                )} />
              )}
              <div className={cn(
                'flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-all',
                isCompleted ? 'bg-primary text-primary-foreground' :
                isCurrent ? 'bg-primary text-primary-foreground ring-4 ring-primary/20' :
                'bg-muted text-muted-foreground'
              )}>
                {isCompleted ? <Check className="h-3.5 w-3.5" /> : i + 1}
              </div>
              {i < STEPS.length - 1 && (
                <div className={cn(
                  'flex-1 h-0.5 rounded-full transition-colors',
                  isCompleted ? 'bg-primary' : 'bg-border'
                )} />
              )}
            </div>
            <span className={cn(
              'text-[9px] font-medium mt-1 text-center leading-tight truncate w-full',
              isCurrent ? 'text-primary font-bold' :
              isCompleted ? 'text-primary/70' : 'text-muted-foreground'
            )}>
              {language === 'pt' ? step.pt : step.en}
            </span>
          </div>
        );
      })}
    </div>
  );
};

export { JobStatusStepper, STATUS_ORDER };
export default JobStatusStepper;
