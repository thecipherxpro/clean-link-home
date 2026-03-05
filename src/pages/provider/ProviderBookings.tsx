import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '@/i18n/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useRegisterRefresh } from '@/contexts/RefreshContext';
import PortalHeader from '@/components/PortalHeader';
import BottomNav from '@/components/BottomNav';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import {
  Calendar, MapPin, Clock, ChevronRight, Play, Timer,
  Package, ArrowRight, CheckCircle, DollarSign, Briefcase, Zap,
} from 'lucide-react';
import { format, parseISO, isToday } from 'date-fns';
import { pt as ptLocale } from 'date-fns/locale';
import { cn, formatTime12h } from '@/lib/utils';
import { useSwipeNavigation } from '@/hooks/use-swipe-navigation';
import { statusConfig, type BookingWithRelations } from '@/lib/booking-types';
import { calcProviderEarnings } from '@/lib/earnings';

type TabFilter = 'active' | 'completed' | 'all';
const tabOrder: TabFilter[] = ['active', 'completed', 'all'];

const isActiveStatus = (s: string) =>
  ['accepted', 'on_the_way', 'arrived', 'job_started', 'in_progress'].includes(s);

const ProviderBookings = () => {
  const { t, language } = useLanguage();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [bookings, setBookings] = useState<BookingWithRelations[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<TabFilter>('active');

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

  const fetchBookings = useCallback(async () => {
    if (!user) return;
    const { data } = await supabase
      .from('bookings')
      .select('*, addresses(label, street, city, postal_code, state_province, country, property_type, num_bedrooms, has_pets, pet_type, pet_caged, instructions, contact_name, contact_phone, is_self), packages(name_en, name_pt)')
      .eq('provider_id', user.id)
      .order('scheduled_date', { ascending: false });
    setBookings((data as BookingWithRelations[]) || []);
    setLoading(false);
  }, [user]);

  useEffect(() => { fetchBookings(); }, [fetchBookings]);
  useRegisterRefresh(fetchBookings);

  // Active job (currently working)
  const activeJob = bookings.find(b => ['on_the_way', 'arrived', 'job_started'].includes(b.status));

  const filtered = bookings.filter(b => {
    if (tab === 'active') return isActiveStatus(b.status);
    if (tab === 'completed') return ['completed', 'cancelled'].includes(b.status);
    return true;
  });

  // Group by date
  const grouped = filtered.reduce<Record<string, BookingWithRelations[]>>((acc, b) => {
    const dateKey = b.scheduled_date;
    if (!acc[dateKey]) acc[dateKey] = [];
    acc[dateKey].push(b);
    return acc;
  }, {});
  const sortedDates = Object.keys(grouped).sort((a, b) => b.localeCompare(a));

  // Stats
  const activeCount = bookings.filter(b => isActiveStatus(b.status)).length;
  const completedCount = bookings.filter(b => b.status === 'completed').length;
  const totalEarned = bookings
    .filter(b => b.status === 'completed')
    .reduce((sum, b) => sum + calcProviderEarnings(Number(b.total_price)), 0);

  const tabs: { key: TabFilter; label: string; count: number; icon: React.ReactNode }[] = [
    { key: 'active', label: language === 'pt' ? 'Ativos' : 'Active', count: activeCount, icon: <Zap className="h-4 w-4" /> },
    { key: 'completed', label: language === 'pt' ? 'Concluídos' : 'Completed', count: completedCount, icon: <CheckCircle className="h-4 w-4" /> },
    { key: 'all', label: language === 'pt' ? 'Todos' : 'All', count: bookings.length, icon: <Briefcase className="h-4 w-4" /> },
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
    <div className="min-h-[100dvh] bg-background pb-28 overflow-x-hidden">
      <PortalHeader title={t('bookings')} showBack />

      <div className="px-5 pt-3" {...swipeHandlers}>
        {/* Active Job Hero */}
        {activeJob && (
          <button
            onClick={() => navigate(`/provider/active-job/${activeJob.id}`)}
            className="w-full rounded-2xl bg-primary p-5 text-left text-primary-foreground mb-5 transition-transform active:scale-[0.98]"
          >
            <div className="flex items-center gap-2 mb-2">
              <Play className="h-3.5 w-3.5 fill-primary-foreground" />
              <p className="text-xs font-bold uppercase tracking-wider opacity-80">
                {language === 'pt' ? 'Trabalho em curso' : 'Active job'}
              </p>
            </div>
            <p className="text-xl font-black tracking-tight">
              {activeJob.packages
                ? (language === 'pt' ? activeJob.packages.name_pt : activeJob.packages.name_en)
                : 'Booking'}
            </p>
            <div className="flex items-center gap-4 mt-2 text-sm opacity-80">
              <span className="flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" />
                {formatTime12h(activeJob.scheduled_time)}
              </span>
              {activeJob.addresses && (
                <span className="flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" />
                  {activeJob.addresses.city}
                </span>
              )}
            </div>
            <div className="flex items-center justify-between mt-3">
              <Badge className="bg-primary-foreground/20 text-primary-foreground border-0 text-[10px] font-bold">
                {statusLabel(activeJob.status)}
              </Badge>
              <ArrowRight className="h-5 w-5 opacity-60" />
            </div>
          </button>
        )}

        {/* Earnings Summary */}
        <div className="grid grid-cols-3 gap-3 mb-5">
          <div className="rounded-2xl border border-border bg-card p-3 text-center">
            <Briefcase className="h-4 w-4 text-primary mx-auto mb-1" />
            <p className="text-lg font-black text-foreground">{activeCount}</p>
            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
              {language === 'pt' ? 'Ativos' : 'Active'}
            </p>
          </div>
          <div className="rounded-2xl border border-border bg-card p-3 text-center">
            <CheckCircle className="h-4 w-4 text-primary mx-auto mb-1" />
            <p className="text-lg font-black text-foreground">{completedCount}</p>
            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
              {language === 'pt' ? 'Feitos' : 'Done'}
            </p>
          </div>
          <div className="rounded-2xl border border-border bg-card p-3 text-center">
            <DollarSign className="h-4 w-4 text-primary mx-auto mb-1" />
            <p className="text-lg font-black text-foreground">€{totalEarned.toFixed(0)}</p>
            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
              {language === 'pt' ? 'Ganhos' : 'Earned'}
            </p>
          </div>
        </div>

        {/* Tab Pills — scrollable, matching customer style */}
        <div className="flex gap-2 overflow-x-auto scrollbar-none pb-1 mb-5">
          {tabs.map(tb => (
            <button
              key={tb.key}
              onClick={() => setTab(tb.key)}
              className={cn(
                'flex items-center gap-1.5 shrink-0 rounded-full px-4 py-2 text-xs font-bold transition-all',
                tab === tb.key
                  ? 'bg-foreground text-background'
                  : 'bg-muted text-muted-foreground'
              )}
            >
              {tb.icon}
              {tb.label}
              {tb.count > 0 && (
                <span className={cn(
                  'ml-0.5 rounded-full px-1.5 py-0.5 text-[9px] font-black min-w-[18px] text-center',
                  tab === tb.key ? 'bg-background text-foreground' : 'bg-foreground/10 text-foreground/60'
                )}>
                  {tb.count}
                </span>
              )}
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
          <EmptyState language={language} tab={tab} onJobs={() => navigate('/provider/jobs')} t={t} />
        ) : (
          <div className="space-y-6">
            {sortedDates.map(dateKey => (
              <div key={dateKey}>
                <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-3">
                  {formatDateHeader(dateKey)}
                </p>
                <div className="space-y-2">
                  {grouped[dateKey].map(booking => (
                    <ProviderBookingCard
                      key={booking.id}
                      booking={booking}
                      language={language}
                      statusLabel={statusLabel}
                      formatDuration={formatDuration}
                      onClick={() => {
                        if (isActiveStatus(booking.status)) {
                          navigate(`/provider/active-job/${booking.id}`);
                        } else {
                          navigate(`/provider/booking/${booking.id}`);
                        }
                      }}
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

/* ── Provider Booking Card ── */
const ProviderBookingCard = ({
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
  const isActive = isActiveStatus(booking.status);

  return (
    <button
      onClick={onClick}
      className="w-full rounded-2xl border border-border bg-card text-left transition-all active:scale-[0.98] hover:shadow-md overflow-hidden"
    >
      {/* Active accent bar */}
      {isActive && <div className="h-1 bg-primary w-full" />}

      <div className="p-4">
        {/* Header */}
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
            <p className="text-lg font-black text-primary">€{Number(booking.total_price).toFixed(2)}</p>
            {isActive ? (
              <div className="flex items-center gap-1 mt-1 text-xs font-bold text-primary">
                <Play className="h-3 w-3 fill-primary" />
                {language === 'pt' ? 'Ver' : 'View'}
              </div>
            ) : (
              <ChevronRight className="h-4 w-4 text-muted-foreground/40 mt-1" />
            )}
          </div>
        </div>

        <Separator className="my-3" />

        {/* Info row */}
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
              <span className="truncate">{addr.label || addr.city}</span>
            </span>
          )}
        </div>

        {/* Extras */}
        {extras.length > 0 && (
          <div className="flex items-center gap-1.5 mt-2.5">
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
  tab,
  onJobs,
  t,
}: {
  language: string;
  tab: TabFilter;
  onJobs: () => void;
  t: (key: any) => string;
}) => (
  <div className="flex flex-col items-center justify-center py-16">
    <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-muted mb-4">
      {tab === 'completed' ? (
        <CheckCircle className="h-9 w-9 text-muted-foreground/40" />
      ) : (
        <Calendar className="h-9 w-9 text-muted-foreground/40" />
      )}
    </div>
    <p className="text-lg font-black text-foreground mb-1 tracking-tight">
      {tab === 'active'
        ? (language === 'pt' ? 'Sem trabalhos ativos' : 'No active jobs')
        : tab === 'completed'
        ? (language === 'pt' ? 'Sem trabalhos concluídos' : 'No completed jobs')
        : (language === 'pt' ? 'Sem reservas' : 'No bookings yet')}
    </p>
    <p className="text-sm text-muted-foreground mb-6 text-center max-w-[260px] leading-relaxed">
      {tab === 'active'
        ? (language === 'pt' ? 'Procure trabalhos no mercado e candidate-se' : 'Browse the job market and apply to get started')
        : (language === 'pt' ? 'Os seus trabalhos aparecerão aqui' : 'Your jobs will appear here')}
    </p>
    {tab === 'active' && (
      <button
        onClick={onJobs}
        className="inline-flex items-center gap-2 rounded-2xl bg-primary px-6 py-3.5 text-sm font-bold text-primary-foreground shadow-sm transition-all active:scale-95"
      >
        <Briefcase className="h-4 w-4" />
        {language === 'pt' ? 'Ver Trabalhos' : 'Browse Jobs'}
      </button>
    )}
  </div>
);

export default ProviderBookings;
