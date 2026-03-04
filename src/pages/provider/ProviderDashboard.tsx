import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '@/i18n/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import DashboardGreeting from '@/components/DashboardGreeting';
import BottomNav from '@/components/BottomNav';
import { Badge } from '@/components/ui/badge';
import {
  Briefcase,
  DollarSign,
  Calendar,
  Clock,
  MapPin,
  ArrowRight,
  ChevronRight,
  Sparkles,
  MessageSquare,
  Wallet,
} from 'lucide-react';
import { cn, formatTime12h } from '@/lib/utils';
import { format, parseISO } from 'date-fns';
import { pt as ptLocale } from 'date-fns/locale';
import type { Tables } from '@/integrations/supabase/types';
import providerChatImg from '@/assets/provider-quick-chat.png';
import providerJobsImg from '@/assets/provider-quick-jobs.png';
import providerBookingsImg from '@/assets/provider-quick-bookings.png';
import providerWalletImg from '@/assets/provider-quick-wallet.png';

type Booking = Tables<'bookings'>;

interface BookingWithPkg extends Booking {
  packages?: { name_en: string; name_pt: string } | null;
  addresses?: { label: string; city: string } | null;
}

const ACTIVE_STATUSES = ['accepted', 'on_the_way', 'arrived', 'job_started', 'in_progress'] as const;

const statusColor = (status: string) => {
  switch (status) {
    case 'posted': return 'bg-muted text-muted-foreground';
    case 'applied': return 'bg-chart-4/15 text-chart-4';
    case 'accepted': return 'bg-chart-2/15 text-chart-2';
    case 'on_the_way': case 'arrived': case 'job_started': case 'in_progress': return 'bg-primary/15 text-primary';
    case 'completed': return 'bg-success/15 text-success';
    case 'cancelled': return 'bg-destructive/15 text-destructive';
    default: return 'bg-muted text-muted-foreground';
  }
};

const ProviderDashboard = () => {
  const { t, language } = useLanguage();
  const { user } = useAuth();
  const navigate = useNavigate();
  const pt = language === 'pt';

  const [todayCount, setTodayCount] = useState(0);
  const [earnings, setEarnings] = useState(0);
  const [upcoming, setUpcoming] = useState<BookingWithPkg[]>([]);

  useEffect(() => {
    const load = async () => {
      if (!user) return;
      const today = format(new Date(), 'yyyy-MM-dd');

      const [todayRes, walletRes, upcomingRes] = await Promise.all([
        supabase.from('bookings').select('id', { count: 'exact', head: true }).eq('provider_id', user.id).eq('scheduled_date', today).in('status', ['accepted', 'in_progress']),
        supabase.from('wallets').select('balance').eq('user_id', user.id).single(),
        supabase.from('bookings').select('*, packages(name_en, name_pt), addresses(label, city)').eq('provider_id', user.id).in('status', ['accepted', 'on_the_way', 'arrived', 'job_started', 'in_progress']).order('scheduled_date').limit(6),
      ]);

      setTodayCount(todayRes.count || 0);
      setEarnings(walletRes.data ? Number(walletRes.data.balance) : 0);
      setUpcoming((upcomingRes.data as BookingWithPkg[]) || []);
    };
    load();
  }, [user]);

  const activeBooking = upcoming.find((b) => (ACTIVE_STATUSES as readonly string[]).includes(b.status));

  const quickAccess = [
    { img: providerJobsImg, label: t('jobs'), path: '/provider/jobs', icon: Briefcase, bg: 'bg-[hsl(270,95%,95%)]' },
    { img: providerBookingsImg, label: t('bookings'), path: '/provider/bookings', icon: Calendar, bg: 'bg-[hsl(152,60%,92%)]' },
    { img: providerChatImg, label: t('chat'), path: '/provider/chat', icon: MessageSquare, bg: 'bg-[hsl(30,100%,93%)]' },
    { img: providerWalletImg, label: t('wallet'), path: '/provider/wallet', icon: Wallet, bg: 'bg-[hsl(210,80%,93%)]' },
  ];

  const formatDate = (dateStr: string) => {
    try {
      return format(parseISO(dateStr), 'MMM d', { locale: pt ? ptLocale : undefined });
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="min-h-[100dvh] bg-background pb-[calc(5rem+env(safe-area-inset-bottom,0px))]" style={{ overflowX: 'clip' }}>
      <DashboardGreeting />

      {/* Stats + Active Banner */}
      <div className="px-5 pt-4 space-y-4">
        <div className="flex gap-3">
          <button
            onClick={() => navigate('/provider/bookings')}
            className="flex-1 rounded-2xl border border-border bg-card p-3.5 text-center transition-all active:scale-[0.97]"
          >
            <Briefcase className="mx-auto mb-1 h-5 w-5 text-primary" />
            <p className="text-2xl font-bold text-foreground">{todayCount}</p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">{t('todays_jobs')}</p>
          </button>
          <button
            onClick={() => navigate('/provider/wallet')}
            className="flex-1 rounded-2xl border border-border bg-card p-3.5 text-center transition-all active:scale-[0.97]"
          >
            <DollarSign className="mx-auto mb-1 h-5 w-5 text-primary" />
            <p className="text-2xl font-bold text-foreground">€{earnings.toFixed(2)}</p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">{t('my_earnings')}</p>
          </button>
        </div>

        {/* Active job banner */}
        {activeBooking && (
          <button
            onClick={() => navigate(`/provider/active-job/${activeBooking.id}`)}
            className="w-full rounded-2xl bg-primary p-4 text-left text-primary-foreground shadow-md transition-transform active:scale-[0.98]"
          >
            <div className="flex items-center justify-between">
              <div>
                <div className="mb-1 flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5" />
                  <p className="text-xs font-medium opacity-80">{t('active_booking' as any)}</p>
                </div>
                <p className="text-base font-bold">
                  {activeBooking.packages ? (pt ? activeBooking.packages.name_pt : activeBooking.packages.name_en) : ''}
                </p>
                <div className="mt-1 flex items-center gap-2 text-xs opacity-80">
                  <Calendar className="h-3 w-3" />
                  <span>{formatDate(activeBooking.scheduled_date)}</span>
                  <Clock className="ml-1 h-3 w-3" />
                  <span>{formatTime12h(activeBooking.scheduled_time)}</span>
                </div>
              </div>
              <div className="flex flex-col items-center gap-1">
                <Badge className="border-0 bg-primary-foreground/20 text-[10px] text-primary-foreground">
                  {t(`status_${activeBooking.status}` as any)}
                </Badge>
                <ChevronRight className="h-5 w-5 opacity-60" />
              </div>
            </div>
          </button>
        )}
      </div>

      {/* Quick Access — horizontal carousel matching customer style */}
      <div className="mt-4">
        <h3 className="mb-3 px-5 text-base font-semibold text-foreground">{t('quick_access')}</h3>
        <div
          className="flex gap-3 overflow-x-auto snap-x snap-mandatory scrollbar-none px-5 touch-pan-x pb-1"
          style={{ WebkitOverflowScrolling: 'touch' }}
          data-no-swipe
        >
          {quickAccess.map((item) => (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              aria-label={item.label}
              className={cn(
                'w-[70vw] min-w-[240px] max-w-[300px] snap-start shrink-0',
                'flex overflow-hidden rounded-2xl text-left transition-all active:scale-[0.97]',
                item.bg,
              )}
            >
              <div className={cn(item.bg, 'flex min-w-0 flex-1 flex-col justify-between p-4')}>
                <p className="text-base font-bold leading-snug text-foreground">{item.label}</p>
                <span className="mt-3 inline-flex items-center self-start rounded-full bg-card px-3.5 py-1.5 text-xs font-semibold text-foreground shadow-sm">
                  {item.label} <ArrowRight className="ml-1 h-3 w-3" />
                </span>
              </div>
              <div className="w-[42%] shrink-0">
                <img src={item.img} alt="" className="h-full w-full object-cover" loading="lazy" />
              </div>
            </button>
          ))}
          <div className="w-1 shrink-0" aria-hidden="true" />
        </div>
      </div>

      {/* Upcoming Bookings — card list */}
      <div className="mt-4">
        <div className="mb-3 flex items-center justify-between px-5">
          <h3 className="text-base font-semibold text-foreground">{t('upcoming_bookings')}</h3>
          {upcoming.length > 0 && (
            <button onClick={() => navigate('/provider/bookings')} className="flex items-center gap-1 text-xs font-medium text-primary">
              {t('see_all' as any)}
              <ArrowRight className="h-3 w-3" />
            </button>
          )}
        </div>

        {upcoming.length === 0 ? (
          <div className="mx-5 rounded-2xl border border-border bg-card p-8 text-center">
            <Calendar className="mx-auto mb-2 h-10 w-10 text-muted-foreground/30" />
            <p className="text-sm text-muted-foreground">{t('no_bookings')}</p>
          </div>
        ) : (
          <div className="px-5 space-y-2">
            {upcoming.map((b) => {
              const pkgName = b.packages ? (pt ? b.packages.name_pt : b.packages.name_en) : '';
              return (
                <button
                  key={b.id}
                  onClick={() => navigate(`/provider/active-job/${b.id}`)}
                  className="w-full rounded-2xl border border-border bg-card p-4 text-left transition-all active:scale-[0.98]"
                >
                  <div className="flex items-start justify-between">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-foreground">{pkgName}</p>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">#{b.id.slice(0, 8).toUpperCase()}</p>
                    </div>
                    <Badge className={`${statusColor(b.status)} ml-2 shrink-0 border-0 text-[10px] font-medium`}>
                      {t(`status_${b.status}` as any)}
                    </Badge>
                  </div>
                  <div className="my-2.5 h-px bg-border" />
                  <div className="flex items-center gap-4 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-primary/60" />
                      {formatDate(b.scheduled_date)}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-primary/60" />
                      {formatTime12h(b.scheduled_time)}
                    </span>
                    {b.addresses && (
                      <span className="flex items-center gap-1.5 truncate">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-primary/60" />
                        {b.addresses.city}
                      </span>
                    )}
                  </div>
                  <div className="mt-2.5 flex items-center justify-between border-t border-border pt-2.5">
                    <span className="text-sm font-bold text-foreground">€{b.total_price.toFixed(2)}</span>
                    <ChevronRight className="h-4 w-4 text-muted-foreground" />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <BottomNav />
    </div>
  );
};

export default ProviderDashboard;
