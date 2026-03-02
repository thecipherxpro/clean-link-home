import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '@/i18n/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import PortalHeader from '@/components/PortalHeader';
import BottomNav from '@/components/BottomNav';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import {
  Clock, MapPin, Timer, Package, ArrowRight, Play,
  Home as HomeIcon, Phone, ChevronRight, Zap,
} from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { pt as ptLocale } from 'date-fns/locale';
import { cn, formatTime12h } from '@/lib/utils';
import { statusConfig, type BookingWithRelations } from '@/lib/booking-types';

const ACTIVE_STATUSES = ['accepted', 'on_the_way', 'arrived', 'job_started', 'in_progress'] as const;

const CustomerActive = () => {
  const { language } = useLanguage();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [bookings, setBookings] = useState<BookingWithRelations[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const fetchActive = async () => {
      const { data } = await supabase
        .from('bookings')
        .select('*, addresses(label, street, city, postal_code, state_province, country, property_type, num_bedrooms, has_pets, pet_type, pet_caged, instructions, contact_name, contact_phone, is_self), packages(name_en, name_pt)')
        .eq('customer_id', user.id)
        .in('status', ACTIVE_STATUSES)
        .order('scheduled_date', { ascending: true });
      setBookings((data as BookingWithRelations[]) || []);
      setLoading(false);
    };
    fetchActive();
  }, [user]);

  const statusLabel = (status: string) => {
    const map: Record<string, { en: string; pt: string }> = {
      accepted: { en: 'Accepted', pt: 'Aceite' },
      on_the_way: { en: 'On the Way', pt: 'A caminho' },
      arrived: { en: 'Arrived', pt: 'Chegou' },
      job_started: { en: 'In Progress', pt: 'Em progresso' },
      in_progress: { en: 'In Progress', pt: 'Em progresso' },
    };
    return map[status]?.[language === 'pt' ? 'pt' : 'en'] || status;
  };

  const formatDuration = (mins: number) => {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return h > 0 ? `${h}h${m > 0 ? ` ${m}m` : ''}` : `${m}m`;
  };

  const liveJob = bookings.find(b => ['on_the_way', 'arrived', 'job_started', 'in_progress'].includes(b.status));

  return (
    <div className="min-h-screen bg-background pb-24">
      <PortalHeader title={language === 'pt' ? 'Em Andamento' : 'Active'} />

      <div className="px-5 pt-3">
        {/* Live Job Hero */}
        {liveJob && (
          <button
            onClick={() => navigate(`/customer/active-job/${liveJob.id}`)}
            className="relative w-full rounded-2xl bg-primary p-5 text-left text-primary-foreground mb-5 transition-transform active:scale-[0.98] overflow-hidden"
          >
            {/* Animated pulse ring */}
            <div className="absolute top-5 right-5">
              <span className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary-foreground opacity-75" />
                <span className="relative inline-flex rounded-full h-3 w-3 bg-primary-foreground" />
              </span>
            </div>

            <div className="flex items-center gap-2 mb-2">
              <Play className="h-3.5 w-3.5 fill-primary-foreground" />
              <p className="text-xs font-bold uppercase tracking-wider opacity-80">
                {language === 'pt' ? 'Serviço ao vivo' : 'Live Service'}
              </p>
            </div>

            <p className="text-xl font-black tracking-tight pr-8">
              {liveJob.packages
                ? (language === 'pt' ? liveJob.packages.name_pt : liveJob.packages.name_en)
                : 'Booking'}
            </p>

            {liveJob.addresses && (
              <div className="flex items-center gap-1.5 mt-2 text-sm opacity-80">
                <MapPin className="h-3.5 w-3.5" />
                <span className="truncate">{liveJob.addresses.street}, {liveJob.addresses.city}</span>
              </div>
            )}

            <div className="flex items-center gap-4 mt-2 text-sm opacity-80">
              <span className="flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" />
                {formatTime12h(liveJob.scheduled_time)}
              </span>
              <span className="flex items-center gap-1">
                <Timer className="h-3.5 w-3.5" />
                {formatDuration(liveJob.total_time_minutes)}
              </span>
            </div>

            <div className="flex items-center justify-between mt-3">
              <Badge className="bg-primary-foreground/20 text-primary-foreground border-0 text-[10px] font-bold">
                {statusLabel(liveJob.status)}
              </Badge>
              <ArrowRight className="h-5 w-5 opacity-60" />
            </div>
          </button>
        )}

        {/* Count header */}
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-black text-foreground tracking-tight">
              {language === 'pt' ? 'Reservas Ativas' : 'Active Bookings'}
            </h2>
            <p className="text-xs text-muted-foreground">
              {bookings.length} {language === 'pt' ? 'serviço(s) em andamento' : 'service(s) in progress'}
            </p>
          </div>
          <div className="flex items-center justify-center h-10 w-10 rounded-2xl bg-primary/10">
            <Zap className="h-5 w-5 text-primary" />
          </div>
        </div>

        {/* Loading */}
        {loading ? (
          <div className="space-y-3">
            {[1, 2].map(i => (
              <div key={i} className="rounded-2xl border border-border bg-card p-4 space-y-3">
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-4 w-2/3" />
              </div>
            ))}
          </div>
        ) : bookings.length === 0 ? (
          <EmptyState language={language} onBook={() => navigate('/customer/book')} />
        ) : (
          <div className="space-y-3">
            {bookings
              .filter(b => b.id !== liveJob?.id) // exclude hero card from list
              .map(booking => (
                <ActiveBookingCard
                  key={booking.id}
                  booking={booking}
                  language={language}
                  statusLabel={statusLabel}
                  formatDuration={formatDuration}
                  onClick={() => navigate(`/customer/active-job/${booking.id}`)}
                />
              ))}

            {/* Show hero booking at bottom too if it's the only one */}
            {bookings.length === 1 && liveJob && (
              <p className="text-center text-xs text-muted-foreground pt-4">
                {language === 'pt' ? 'Apenas 1 serviço ativo' : 'Only 1 active service'}
              </p>
            )}
          </div>
        )}
      </div>

      <BottomNav />
    </div>
  );
};

/* ── Active Booking Card ── */
const ActiveBookingCard = ({
  booking,
  language,
  statusLabel,
  formatDuration,
  onClick,
}: {
  booking: BookingWithRelations;
  language: string;
  statusLabel: (s: string) => string;
  formatDuration: (m: number) => string;
  onClick: () => void;
}) => {
  const pkgName = booking.packages
    ? (language === 'pt' ? booking.packages.name_pt : booking.packages.name_en)
    : 'Booking';
  const addr = booking.addresses;
  const cfg = statusConfig[booking.status] || statusConfig.accepted;
  const extras = Array.isArray(booking.extras) ? booking.extras : [];

  const stepIndex = (['accepted', 'on_the_way', 'arrived', 'job_started', 'in_progress'] as string[]).indexOf(booking.status);

  return (
    <button
      onClick={onClick}
      className="w-full rounded-2xl border border-border bg-card text-left transition-all active:scale-[0.98] hover:shadow-md overflow-hidden"
    >
      {/* Status progress bar */}
      <div className="h-1 bg-muted w-full">
        <div
          className="h-full bg-primary transition-all duration-500"
          style={{ width: `${Math.max(10, ((stepIndex + 1) / ACTIVE_STATUSES.length) * 100)}%` }}
        />
      </div>

      <div className="p-4">
        {/* Header row */}
        <div className="flex items-start justify-between mb-2">
          <div className="min-w-0 flex-1">
            <p className="text-base font-black text-foreground tracking-tight truncate">{pkgName}</p>
            <Badge
              variant="secondary"
              className={cn('rounded-full text-[10px] font-bold px-2.5 py-0.5 border-0 mt-1', cfg.color)}
            >
              <span className={cn('h-1.5 w-1.5 rounded-full mr-1', cfg.dot)} />
              {statusLabel(booking.status)}
            </Badge>
          </div>
          <div className="flex flex-col items-end shrink-0 ml-3">
            <p className="text-lg font-black text-foreground">€{Number(booking.total_price).toFixed(2)}</p>
            <ChevronRight className="h-4 w-4 text-muted-foreground/40 mt-1" />
          </div>
        </div>

        <Separator className="my-3" />

        {/* Address */}
        {addr && (
          <div className="flex items-start gap-2.5 mb-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary/10">
              <HomeIcon className="h-4 w-4 text-primary" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-foreground truncate">{addr.label}</p>
              <p className="text-xs text-muted-foreground truncate">{addr.street}, {addr.city}</p>
            </div>
          </div>
        )}

        {/* Meta row */}
        <div className="flex items-center gap-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-primary/60" />
            {formatTime12h(booking.scheduled_time)}
          </span>
          <span className="flex items-center gap-1.5">
            <Timer className="h-3.5 w-3.5 text-primary/60" />
            {formatDuration(booking.total_time_minutes)}
          </span>
          <span className="flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-primary/60" />
            {format(parseISO(booking.scheduled_date), 'MMM d', { locale: language === 'pt' ? ptLocale : undefined })}
          </span>
        </div>

        {/* Extras */}
        {extras.length > 0 && (
          <div className="flex items-center gap-1.5 mt-2.5">
            <Package className="h-3 w-3 text-primary/50" />
            <span className="text-[11px] font-semibold text-primary/70">
              +{extras.length} extras
            </span>
          </div>
        )}
      </div>
    </button>
  );
};

/* ── Empty State ── */
const EmptyState = ({ language, onBook }: { language: string; onBook: () => void }) => (
  <div className="flex flex-col items-center justify-center py-20">
    <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-muted mb-4">
      <Zap className="h-9 w-9 text-muted-foreground/40" />
    </div>
    <p className="text-lg font-black text-foreground mb-1 tracking-tight">
      {language === 'pt' ? 'Tudo calmo!' : 'All clear!'}
    </p>
    <p className="text-sm text-muted-foreground mb-6 text-center max-w-[260px] leading-relaxed">
      {language === 'pt'
        ? 'Não tem serviços ativos de momento. Agende um novo!'
        : 'No active services right now. Book a new one!'}
    </p>
    <button
      onClick={onBook}
      className="inline-flex items-center gap-2 rounded-2xl bg-primary px-6 py-3.5 text-sm font-bold text-primary-foreground shadow-sm transition-all active:scale-95"
    >
      <Zap className="h-4 w-4" />
      {language === 'pt' ? 'Agendar serviço' : 'Book a Service'}
    </button>
  </div>
);

export default CustomerActive;
