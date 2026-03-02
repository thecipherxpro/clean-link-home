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
import { Calendar, MapPin, Clock, Sparkles, ChevronRight, Timer, Package, ArrowRight } from 'lucide-react';
import { format, parseISO, isAfter, isBefore, isToday } from 'date-fns';
import { pt as ptLocale } from 'date-fns/locale';
import { cn, formatTime12h } from '@/lib/utils';
import { useSwipeNavigation } from '@/hooks/use-swipe-navigation';
import { statusConfig, type BookingWithRelations } from '@/lib/booking-types';

type TabFilter = 'upcoming' | 'past' | 'all';
const tabOrder: TabFilter[] = ['upcoming', 'past', 'all'];

const CustomerBookings = () => {
  const { t, language } = useLanguage();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [bookings, setBookings] = useState<BookingWithRelations[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<TabFilter>('upcoming');

  const swipeHandlers = useSwipeNavigation({
    onSwipeLeft: () => {
      const idx = tabOrder.indexOf(tab);
      if (idx < tabOrder.length - 1) setTab(tabOrder[idx + 1]);
    },
    onSwipeRight: () => {
      const idx = tabOrder.indexOf(tab);
      if (idx > 0) setTab(tabOrder[idx - 1]);
    },
  });

  useEffect(() => {
    if (!user) return;
    const fetch = async () => {
      const { data } = await supabase
        .from('bookings')
        .select('*, addresses(label, street, city, postal_code, state_province, country, property_type, num_bedrooms, has_pets, pet_type, pet_caged, instructions, contact_name, contact_phone, is_self), packages(name_en, name_pt)')
        .eq('customer_id', user.id)
        .order('scheduled_date', { ascending: false });
      setBookings((data as BookingWithRelations[]) || []);
      setLoading(false);
    };
    fetch();
  }, [user]);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // Active booking (in progress statuses)
  const activeBooking = bookings.find(b =>
    ['accepted', 'on_the_way', 'arrived', 'job_started', 'in_progress'].includes(b.status)
  );

  const filtered = bookings.filter(b => {
    const d = parseISO(b.scheduled_date);
    if (tab === 'upcoming') return isAfter(d, today) || d.getTime() === today.getTime();
    if (tab === 'past') return isBefore(d, today);
    return true;
  });

  // Group by date for Uber-style layout
  const grouped = filtered.reduce<Record<string, BookingWithRelations[]>>((acc, b) => {
    const dateKey = b.scheduled_date;
    if (!acc[dateKey]) acc[dateKey] = [];
    acc[dateKey].push(b);
    return acc;
  }, {});
  const sortedDates = Object.keys(grouped).sort((a, b) => b.localeCompare(a));

  const tabs: { key: TabFilter; label: string; count: number }[] = [
    {
      key: 'upcoming',
      label: language === 'pt' ? 'Próximas' : 'Upcoming',
      count: bookings.filter(b => { const d = parseISO(b.scheduled_date); return isAfter(d, today) || d.getTime() === today.getTime(); }).length,
    },
    {
      key: 'past',
      label: language === 'pt' ? 'Passadas' : 'Past',
      count: bookings.filter(b => isBefore(parseISO(b.scheduled_date), today)).length,
    },
    {
      key: 'all',
      label: language === 'pt' ? 'Todas' : 'All',
      count: bookings.length,
    },
  ];

  const statusLabel = (status: string) => {
    const key = `status_${status}` as any;
    return t(key) || status.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  const formatDateHeader = (dateStr: string) => {
    const d = parseISO(dateStr);
    if (isToday(d)) return language === 'pt' ? 'Hoje' : 'Today';
    return format(d, 'EEEE, MMM d', { locale: language === 'pt' ? ptLocale : undefined });
  };

  const formatDuration = (mins: number) => {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return h > 0 ? `${h}h${m > 0 ? ` ${m}m` : ''}` : `${m}m`;
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      <PortalHeader title={t('bookings')} />

      <div className="px-5 pt-3" {...swipeHandlers}>
        {/* Active Booking Hero */}
        {activeBooking && (
          <button
            onClick={() => navigate(`/customer/booking/${activeBooking.id}`)}
            className="w-full rounded-2xl bg-primary p-5 text-left text-primary-foreground mb-5 transition-transform active:scale-[0.98]"
          >
            <div className="flex items-center gap-2 mb-2">
              <div className="h-2 w-2 rounded-full bg-primary-foreground animate-pulse" />
              <p className="text-xs font-bold uppercase tracking-wider opacity-80">
                {language === 'pt' ? 'Serviço em andamento' : 'Service in progress'}
              </p>
            </div>
            <p className="text-xl font-black tracking-tight">
              {activeBooking.packages
                ? (language === 'pt' ? activeBooking.packages.name_pt : activeBooking.packages.name_en)
                : 'Booking'}
            </p>
            <div className="flex items-center gap-4 mt-2 text-sm opacity-80">
              <span className="flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" />
                {formatTime12h(activeBooking.scheduled_time)}
              </span>
              <span className="flex items-center gap-1">
                <Timer className="h-3.5 w-3.5" />
                {formatDuration(activeBooking.total_time_minutes)}
              </span>
            </div>
            <div className="flex items-center justify-between mt-3">
              <Badge className="bg-primary-foreground/20 text-primary-foreground border-0 text-[10px] font-bold">
                {statusLabel(activeBooking.status)}
              </Badge>
              <ArrowRight className="h-5 w-5 opacity-60" />
            </div>
          </button>
        )}

        {/* Quick Stats */}
        <div className="grid grid-cols-3 gap-3 mb-5">
          {tabs.map(tb => (
            <button
              key={tb.key}
              onClick={() => setTab(tb.key)}
              className={cn(
                'rounded-2xl p-3 text-center transition-all border',
                tab === tb.key
                  ? 'bg-primary/5 border-primary ring-1 ring-primary'
                  : 'bg-card border-border'
              )}
            >
              <p className={cn(
                'text-xl font-black',
                tab === tb.key ? 'text-primary' : 'text-foreground'
              )}>
                {tb.count}
              </p>
              <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mt-0.5">
                {tb.label}
              </p>
            </button>
          ))}
        </div>

        {/* Content */}
        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="space-y-2">
                <Skeleton className="h-4 w-32" />
                <div className="rounded-2xl border border-border bg-card p-4 space-y-3">
                  <Skeleton className="h-5 w-3/4" />
                  <Skeleton className="h-4 w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            language={language}
            isUpcoming={tab === 'upcoming'}
            onBook={() => navigate('/customer/book')}
            t={t}
          />
        ) : (
          <div className="space-y-6">
            {sortedDates.map(dateKey => (
              <div key={dateKey}>
                {/* Date header */}
                <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-3">
                  {formatDateHeader(dateKey)}
                </p>

                <div className="space-y-2">
                  {grouped[dateKey].map(booking => (
                    <BookingCard
                      key={booking.id}
                      booking={booking}
                      language={language}
                      statusLabel={statusLabel}
                      formatDuration={formatDuration}
                      onClick={() => navigate(`/customer/booking/${booking.id}`)}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <BottomNav />
    </div>
  );
};

/* ── Booking Card ── */
const BookingCard = ({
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
  const cfg = statusConfig[booking.status] || statusConfig.posted;
  const extras = Array.isArray(booking.extras) ? booking.extras : [];

  return (
    <button
      onClick={onClick}
      className="w-full rounded-2xl border border-border bg-card text-left transition-all active:scale-[0.98] hover:shadow-md overflow-hidden"
    >
      {/* Top accent bar for active statuses */}
      {['accepted', 'on_the_way', 'arrived', 'job_started', 'in_progress'].includes(booking.status) && (
        <div className="h-1 bg-primary w-full" />
      )}

      <div className="p-4">
        {/* Header row */}
        <div className="flex items-start justify-between mb-2">
          <div className="min-w-0 flex-1">
            <p className="text-base font-black text-foreground tracking-tight truncate">{pkgName}</p>
            <div className="flex items-center gap-1.5 mt-1">
              <Badge
                variant="secondary"
                className={cn('rounded-full text-[10px] font-bold px-2.5 py-0.5 border-0', cfg.color)}
              >
                <span className={cn('h-1.5 w-1.5 rounded-full mr-1', cfg.dot)} />
                {statusLabel(booking.status)}
              </Badge>
            </div>
          </div>
          <div className="flex flex-col items-end shrink-0 ml-3">
            <p className="text-lg font-black text-foreground">€{Number(booking.total_price).toFixed(2)}</p>
            <ChevronRight className="h-4 w-4 text-muted-foreground/40 mt-1" />
          </div>
        </div>

        <Separator className="my-3" />

        {/* Details row */}
        <div className="flex items-center gap-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-primary/60" />
            {formatTime12h(booking.scheduled_time)}
          </span>
          <span className="flex items-center gap-1.5">
            <Timer className="h-3.5 w-3.5 text-primary/60" />
            {formatDuration(booking.total_time_minutes)}
          </span>
          {addr && (
            <span className="flex items-center gap-1.5 truncate">
              <MapPin className="h-3.5 w-3.5 text-primary/60 shrink-0" />
              <span className="truncate">{addr.label}</span>
            </span>
          )}
        </div>

        {/* Extras chips */}
        {extras.length > 0 && (
          <div className="flex items-center gap-1.5 mt-2.5 flex-wrap">
            <Package className="h-3 w-3 text-primary/50" />
            <span className="text-[11px] font-semibold text-primary/70">
              +{extras.length} {language === 'pt' ? 'extras' : 'extras'}
            </span>
          </div>
        )}
      </div>
    </button>
  );
};

/* ── Empty State ── */
const EmptyState = ({
  language,
  isUpcoming,
  onBook,
  t,
}: {
  language: string;
  isUpcoming: boolean;
  onBook: () => void;
  t: (key: any) => string;
}) => (
  <div className="flex flex-col items-center justify-center py-16">
    <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-muted mb-4">
      <Calendar className="h-9 w-9 text-muted-foreground/40" />
    </div>
    <p className="text-lg font-black text-foreground mb-1 tracking-tight">
      {language === 'pt' ? 'Sem reservas' : 'No bookings yet'}
    </p>
    <p className="text-sm text-muted-foreground mb-6 text-center max-w-[260px] leading-relaxed">
      {isUpcoming
        ? (language === 'pt' ? 'Agende um serviço de limpeza e ele aparecerá aqui' : 'Schedule a cleaning service and it will appear here')
        : (language === 'pt' ? 'As suas reservas passadas aparecerão aqui' : 'Your past bookings will appear here')}
    </p>
    {isUpcoming && (
      <button
        onClick={onBook}
        className="inline-flex items-center gap-2 rounded-2xl bg-primary px-6 py-3.5 text-sm font-bold text-primary-foreground shadow-sm transition-all active:scale-95"
      >
        <Sparkles className="h-4 w-4" />
        {t('book_now')}
      </button>
    )}
  </div>
);

export default CustomerBookings;
