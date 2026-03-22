import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import UserAvatar from '@/components/UserAvatar';
import { Clock, Timer, MapPin, ChevronRight, Package, Repeat, CheckCircle2, Star, RotateCcw } from 'lucide-react';
import { formatTime12h } from '@/lib/utils';
import { cn } from '@/lib/utils';
import { statusConfig, type BookingWithRelations, type ProviderInfo } from '@/lib/booking-types';
import { useNavigate } from 'react-router-dom';

interface SmartBookingCardProps {
  booking: BookingWithRelations;
  language: string;
  statusLabel: (s: string) => string;
  formatDuration: (m: number) => string;
  onClick: () => void;
  providerInfo?: ProviderInfo | null;
  isReviewed?: boolean;
}

const SmartBookingCard = ({
  booking, language, statusLabel, formatDuration, onClick,
  providerInfo, isReviewed,
}: SmartBookingCardProps) => {
  const navigate = useNavigate();
  const pt = language === 'pt';
  const pkgName = booking.packages ? (pt ? booking.packages.name_pt : booking.packages.name_en) : 'Booking';
  const addr = booking.addresses;
  const cfg = statusConfig[booking.status] || statusConfig.posted;
  const extras = Array.isArray(booking.extras) ? booking.extras : [];
  const isCompleted = booking.status === 'completed';

  const handleBookAgain = (e: React.MouseEvent) => {
    e.stopPropagation();
    const params = new URLSearchParams();
    params.set('addressId', booking.address_id);
    params.set('packageId', booking.package_id);
    if (extras.length > 0) {
      const extraIds = extras.map((ex: any) => ex.id).filter(Boolean);
      if (extraIds.length > 0) params.set('extras', extraIds.join(','));
    }
    navigate(`/customer/book?${params.toString()}`);
  };

  return (
    <button onClick={onClick} className="w-full rounded-2xl border border-border bg-card text-left transition-all active:scale-[0.98] overflow-hidden">
      <div className="p-4">
        <div className="flex items-start justify-between mb-2">
          <div className="min-w-0 flex-1">
            <p className="text-base font-black text-foreground tracking-tight truncate">{pkgName}</p>
            <div className="flex items-center gap-1.5 mt-1 flex-wrap">
              <Badge variant="secondary" className={cn('rounded-full text-[10px] font-bold px-2.5 py-0.5 border-0', cfg.color)}>
                <span className={cn('h-1.5 w-1.5 rounded-full mr-1', cfg.dot)} />
                {statusLabel(booking.status)}
              </Badge>
              {booking.schedule_id && (
                <Badge variant="secondary" className="rounded-full text-[9px] font-bold px-2 py-0.5 border-0 bg-primary/10 text-primary">
                  <Repeat className="h-2.5 w-2.5 mr-0.5" />
                  {pt ? 'Recorrente' : 'Recurring'}
                </Badge>
              )}
              {isCompleted && isReviewed && (
                <Badge variant="secondary" className="rounded-full text-[9px] font-bold px-2 py-0.5 border-0 bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">
                  <CheckCircle2 className="h-2.5 w-2.5 mr-0.5" />
                  {pt ? 'Avaliado' : 'Reviewed'}
                </Badge>
              )}
              {isCompleted && isReviewed === false && (
                <Badge variant="secondary" className="rounded-full text-[9px] font-bold px-2 py-0.5 border-0 bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300">
                  <Star className="h-2.5 w-2.5 mr-0.5" />
                  {pt ? 'Avaliar' : 'Rate'}
                </Badge>
              )}
            </div>
          </div>
          <div className="flex flex-col items-end shrink-0 ml-3">
            <p className="text-lg font-black text-foreground">€{Number(booking.total_price).toFixed(2)}</p>
            <ChevronRight className="h-4 w-4 text-muted-foreground/40 mt-1" />
          </div>
        </div>

        {/* Provider info */}
        {providerInfo && (
          <div className="flex items-center gap-2 mb-2">
            <UserAvatar
              firstName={providerInfo.first_name}
              lastName={providerInfo.last_name}
              avatarUrl={providerInfo.avatar_url}
              size="sm"
            />
            <span className="text-xs font-semibold text-foreground">
              {providerInfo.first_name} {providerInfo.last_name}
            </span>
          </div>
        )}

        <Separator className="my-3" />
        <div className="flex items-center gap-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5"><Clock className="h-3.5 w-3.5 text-primary/60" />{formatTime12h(booking.scheduled_time)}</span>
          <span className="flex items-center gap-1.5"><Timer className="h-3.5 w-3.5 text-primary/60" />{formatDuration(booking.total_time_minutes)}</span>
          {addr && (
            <span className="flex items-center gap-1.5 truncate">
              <MapPin className="h-3.5 w-3.5 text-primary/60 shrink-0" />
              <span className="truncate">{addr.label}</span>
            </span>
          )}
        </div>
        {extras.length > 0 && (
          <div className="flex items-center gap-1.5 mt-2.5">
            <Package className="h-3 w-3 text-primary/50" />
            <span className="text-[11px] font-semibold text-primary/70">+{extras.length} extras</span>
          </div>
        )}

        {/* Book Again button for completed */}
        {isCompleted && (
          <button
            onClick={handleBookAgain}
            className="mt-3 w-full flex items-center justify-center gap-2 rounded-xl bg-primary/5 border border-primary/20 py-2 text-xs font-bold text-primary transition-all active:scale-[0.98]"
          >
            <RotateCcw className="h-3 w-3" />
            {pt ? 'Reservar novamente' : 'Book Again'}
          </button>
        )}
      </div>
    </button>
  );
};

export default SmartBookingCard;
