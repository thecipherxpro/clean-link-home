import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Clock, Timer, Calendar, ChevronRight, Repeat } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { pt as ptLocale } from 'date-fns/locale';
import { cn, formatTime12h } from '@/lib/utils';
import { statusConfig, type BookingWithRelations } from '@/lib/booking-types';

const ACTIVE_STATUSES = ['accepted', 'on_the_way', 'arrived', 'job_started', 'in_progress'];

const ActiveBookingCard = ({
  booking, language, statusLabel, formatDuration, onClick,
}: {
  booking: BookingWithRelations; language: string; statusLabel: (s: string) => string;
  formatDuration: (m: number) => string; onClick: () => void;
}) => {
  const pt = language === 'pt';
  const pkgName = booking.packages ? (pt ? booking.packages.name_pt : booking.packages.name_en) : 'Booking';
  const cfg = statusConfig[booking.status] || statusConfig.accepted;
  const stepIndex = ACTIVE_STATUSES.indexOf(booking.status);

  return (
    <button onClick={onClick} className="w-full rounded-2xl border border-border bg-card text-left transition-all active:scale-[0.98] overflow-hidden">
      <div className="h-1 bg-muted w-full">
        <div className="h-full bg-primary transition-all duration-500" style={{ width: `${Math.max(10, ((stepIndex + 1) / ACTIVE_STATUSES.length) * 100)}%` }} />
      </div>
      <div className="p-4">
        <div className="flex items-start justify-between mb-2">
          <div className="min-w-0 flex-1">
            <p className="text-base font-black text-foreground tracking-tight truncate">{pkgName}</p>
            <Badge variant="secondary" className={cn('rounded-full text-[10px] font-bold px-2.5 py-0.5 border-0 mt-1', cfg.color)}>
              <span className={cn('h-1.5 w-1.5 rounded-full mr-1', cfg.dot)} />
              {statusLabel(booking.status)}
            </Badge>
            {booking.schedule_id && (
              <Badge variant="secondary" className="rounded-full text-[9px] font-bold px-2 py-0.5 border-0 ml-1 bg-primary/10 text-primary">
                <Repeat className="h-2.5 w-2.5 mr-0.5" />
                {pt ? 'Recorrente' : 'Recurring'}
              </Badge>
            )}
          </div>
          <div className="flex flex-col items-end shrink-0 ml-3">
            <p className="text-lg font-black text-foreground">€{Number(booking.total_price).toFixed(2)}</p>
            <ChevronRight className="h-4 w-4 text-muted-foreground/40 mt-1" />
          </div>
        </div>
        <Separator className="my-3" />
        <div className="flex items-center gap-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5"><Clock className="h-3.5 w-3.5 text-primary/60" />{formatTime12h(booking.scheduled_time)}</span>
          <span className="flex items-center gap-1.5"><Timer className="h-3.5 w-3.5 text-primary/60" />{formatDuration(booking.total_time_minutes)}</span>
          <span className="flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 text-primary/60" />
            {format(parseISO(booking.scheduled_date), 'MMM d', { locale: pt ? ptLocale : undefined })}
          </span>
        </div>
      </div>
    </button>
  );
};

export default ActiveBookingCard;
