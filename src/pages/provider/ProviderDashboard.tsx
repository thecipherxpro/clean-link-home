import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '@/i18n/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useRegisterRefresh } from '@/contexts/RefreshContext';
import PortalHeader from '@/components/PortalHeader';
import BottomNav from '@/components/BottomNav';
import { Badge } from '@/components/ui/badge';
import {
  Calendar, Clock, MapPin, ChevronRight, Sparkles, ArrowRight,
  Briefcase, Wallet, Search, CalendarDays, MessageSquare, HelpCircle,
} from 'lucide-react';
import { cn, formatTime12h } from '@/lib/utils';
import { format, parseISO } from 'date-fns';
import { pt as ptLocale } from 'date-fns/locale';
import type { Tables } from '@/integrations/supabase/types';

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
  const [pendingJobs, setPendingJobs] = useState(0);
  const [upcoming, setUpcoming] = useState<BookingWithPkg[]>([]);

  const load = useCallback(async () => {
    if (!user) return;
    const today = format(new Date(), 'yyyy-MM-dd');

    const [todayRes, walletRes, upcomingRes, pendingRes] = await Promise.all([
      supabase.from('bookings').select('id', { count: 'exact', head: true }).eq('provider_id', user.id).eq('scheduled_date', today).in('status', ['accepted', 'in_progress']),
      supabase.from('wallets').select('balance').eq('user_id', user.id).single(),
      supabase.from('bookings').select('*, packages(name_en, name_pt), addresses(label, city)').eq('provider_id', user.id).in('status', ['accepted', 'on_the_way', 'arrived', 'job_started', 'in_progress']).order('scheduled_date').limit(6),
      supabase.from('job_applications').select('id', { count: 'exact', head: true }).eq('provider_id', user.id).eq('status', 'pending'),
    ]);

    setTodayCount(todayRes.count || 0);
    setEarnings(walletRes.data ? Number(walletRes.data.balance) : 0);
    setUpcoming(upcomingRes.data as BookingWithPkg[] || []);
    setPendingJobs(pendingRes.count || 0);
  }, [user]);

  useEffect(() => { load(); }, [load]);
  useRegisterRefresh(load);

  const activeBooking = upcoming.find((b) => (ACTIVE_STATUSES as readonly string[]).includes(b.status));

  const formatDate = (dateStr: string) => {
    try {
      return format(parseISO(dateStr), 'MMM d', { locale: pt ? ptLocale : undefined });
    } catch {
      return dateStr;
    }
  };

  const statItems = [
    { value: todayCount, label: t('todays_jobs'), icon: Briefcase },
    { value: pendingJobs, label: pt ? 'Pendentes' : 'Pending', icon: Clock },
    { value: `€${earnings.toFixed(0)}`, label: t('my_earnings'), icon: Wallet },
  ];

  const menuItems = [
    { icon: Search, label: t('jobs'), path: '/provider/jobs' },
    { icon: CalendarDays, label: t('bookings'), path: '/provider/bookings' },
    { icon: MessageSquare, label: t('chat'), path: '/provider/chat' },
    { icon: Wallet, label: t('wallet'), path: '/provider/wallet' },
    { icon: HelpCircle, label: pt ? 'Ajuda' : 'Help', path: '/provider/help' },
  ];

  return (
    <div className="min-h-[100dvh] pb-nav bg-background">
      <PortalHeader title={t('dashboard')} />

      <div className="space-y-5 pt-2">
        {/* ── Stats Row ── */}
        <div className="mx-5 rounded-2xl border border-border bg-card p-5">
          <div className="grid grid-cols-3 divide-x divide-border">
            {statItems.map((stat, i) => {
              const Icon = stat.icon;
              return (
                <div key={i} className="flex flex-col items-center gap-1 px-2">
                  <Icon className="h-5 w-5 text-muted-foreground" strokeWidth={1.5} />
                  <span className="text-2xl font-bold text-foreground font-display tracking-tight">{stat.value}</span>
                  <span className="text-[10px] font-medium text-muted-foreground text-center leading-tight">{stat.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* ── Find Jobs CTA ── */}
        <div className="px-5">
          <button
            onClick={() => navigate('/provider/jobs')}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-foreground py-4 text-background transition-all active:scale-[0.98]"
          >
            <Search className="h-5 w-5" strokeWidth={2.5} />
            <span className="text-base font-bold font-display tracking-tight">{t('jobs')}</span>
          </button>
        </div>

        {/* ── Active Job Banner ── */}
        {activeBooking && (
          <div className="px-5">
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
                    {activeBooking.packages ? pt ? activeBooking.packages.name_pt : activeBooking.packages.name_en : ''}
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
          </div>
        )}

        {/* ── Menu List ── */}
        <div className="px-5 space-y-1">
          {menuItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.path}
                onClick={() => navigate(item.path)}
                className="flex w-full items-center gap-4 rounded-2xl bg-card p-4 transition-all active:scale-[0.98] active:bg-muted/50"
              >
                <Icon className="h-5 w-5 shrink-0 text-muted-foreground" strokeWidth={1.5} />
                <span className="flex-1 text-left text-[15px] font-semibold text-foreground font-display tracking-tight">
                  {item.label}
                </span>
                <ChevronRight className="h-4 w-4 text-muted-foreground/50" />
              </button>
            );
          })}
        </div>

        {/* ── Upcoming Bookings ── */}
        <div>
          <div className="mb-3 flex items-center justify-between px-5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              {t('upcoming_bookings')}
            </h3>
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
              {upcoming.slice(0, 4).map((b) => {
                const pkgName = b.packages ? pt ? b.packages.name_pt : b.packages.name_en : '';
                return (
                  <button
                    key={b.id}
                    onClick={() => navigate(`/provider/active-job/${b.id}`)}
                    className="flex w-full items-center gap-3 rounded-2xl border border-border bg-card p-4 text-left transition-all active:scale-[0.98]"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-foreground">{pkgName}</p>
                      <div className="mt-1 flex items-center gap-2 text-[11px] text-muted-foreground">
                        <Calendar className="h-3 w-3" />
                        <span>{formatDate(b.scheduled_date)}</span>
                        <Clock className="h-3 w-3 ml-1" />
                        <span>{formatTime12h(b.scheduled_time)}</span>
                        {b.addresses && (
                          <>
                            <MapPin className="h-3 w-3 ml-1" />
                            <span className="truncate">{b.addresses.city}</span>
                          </>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <Badge className={`${statusColor(b.status)} border-0 text-[9px] font-medium`}>
                        {t(`status_${b.status}` as any)}
                      </Badge>
                      <span className="text-sm font-bold text-foreground">€{b.total_price.toFixed(2)}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <BottomNav />
    </div>
  );
};

export default ProviderDashboard;
