import { useNavigate } from 'react-router-dom';
import { useState, useEffect, useRef } from 'react';
import { useLanguage } from '@/i18n/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import DashboardGreeting from '@/components/DashboardGreeting';
import BottomNav from '@/components/BottomNav';
import { Badge } from '@/components/ui/badge';
import {
  Calendar, Clock, MapPin, ChevronRight, Sparkles, ArrowRight,
  CalendarPlus, CalendarDays, MessageCircle, MapPinned,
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

const CustomerHome = () => {
  const { t, language } = useLanguage();
  const { user } = useAuth();
  const navigate = useNavigate();
  const pt = language === 'pt';
  const [recent, setRecent] = useState<BookingWithPkg[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [activeCount, setActiveCount] = useState(0);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const load = async () => {
      if (!user) return;
      const [recentRes, totalRes, activeRes] = await Promise.all([
        supabase.from('bookings').select('*, packages(name_en, name_pt), addresses(label, city)').eq('customer_id', user.id).order('created_at', { ascending: false }).limit(6),
        supabase.from('bookings').select('id', { count: 'exact', head: true }).eq('customer_id', user.id),
        supabase.from('bookings').select('id', { count: 'exact', head: true }).eq('customer_id', user.id).in('status', ACTIVE_STATUSES),
      ]);
      setRecent(recentRes.data as BookingWithPkg[] || []);
      setTotalCount(totalRes.count || 0);
      setActiveCount(activeRes.count || 0);
    };
    load();
  }, [user]);

  const activeBooking = recent.find((b) => (ACTIVE_STATUSES as readonly string[]).includes(b.status));

  const quickActions = [
    { icon: CalendarPlus, label: t('book_now'), path: '/customer/book', bg: 'bg-[hsl(240,6%,90%)]', fg: 'text-foreground' },
    { icon: CalendarDays, label: t('bookings'), path: '/customer/bookings', bg: 'bg-[hsl(240,6%,90%)]', fg: 'text-foreground' },
    { icon: MessageCircle, label: t('chat'), path: '/customer/chat', bg: 'bg-[hsl(240,6%,90%)]', fg: 'text-foreground' },
    { icon: MapPinned, label: t('my_addresses'), path: '/customer/addresses', bg: 'bg-[hsl(240,6%,90%)]', fg: 'text-foreground' },
  ];

  const formatDate = (dateStr: string) => {
    try {
      return format(parseISO(dateStr), 'MMM d', { locale: pt ? ptLocale : undefined });
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="min-h-[100dvh] bg-background pb-[calc(5rem+env(safe-area-inset-bottom,0px))]">
      <DashboardGreeting />

      <div className="px-5 pt-2 space-y-5">

        {/* Active Job Banner */}
        {activeBooking && (
          <button
            onClick={() => navigate(`/customer/active-job/${activeBooking.id}`)}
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

        {/* Stats Row */}
        <div className="flex gap-3">
          <button
            onClick={() => navigate('/customer/bookings')}
            className="flex-1 rounded-2xl border border-border bg-card p-4 text-center transition-all active:scale-[0.97]"
          >
            <p className="text-3xl font-black text-foreground">{totalCount}</p>
            <p className="mt-1 text-[11px] font-medium text-muted-foreground">{t('total_bookings' as any)}</p>
          </button>
          <button
            onClick={() => (activeBooking ? navigate(`/customer/active-job/${activeBooking.id}`) : navigate('/customer/bookings'))}
            className="flex-1 rounded-2xl border border-border bg-card p-4 text-center transition-all active:scale-[0.97]"
          >
            <p className="text-3xl font-black text-primary">{activeCount}</p>
            <p className="mt-1 text-[11px] font-medium text-muted-foreground">{t('active_now' as any)}</p>
          </button>
        </div>

        {/* Quick Actions — Uber-style 2×2 Grid */}
        <div>
          <h3 className="mb-3 text-base font-semibold text-foreground">{t('quick_access')}</h3>
          <div className="grid grid-cols-2 gap-3">
            {quickActions.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.path}
                  onClick={() => navigate(item.path)}
                  className="flex flex-col items-start rounded-2xl bg-muted/40 p-4 pb-3.5 transition-all active:scale-[0.97]"
                >
                  <div className={cn('flex h-12 w-12 items-center justify-center rounded-xl mb-3', item.bg)}>
                    <Icon className={cn('h-6 w-6', item.fg)} strokeWidth={2} />
                  </div>
                  <span className="text-[13px] font-bold text-foreground font-display tracking-tight leading-tight">
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Recent Bookings */}
        <div>
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-base font-semibold text-foreground">{t('recent_bookings' as any)}</h3>
            {recent.length > 0 && (
              <button onClick={() => navigate('/customer/bookings')} className="flex items-center gap-1 text-xs font-medium text-primary">
                {t('see_all' as any)}
                <ArrowRight className="h-3 w-3" />
              </button>
            )}
          </div>

          {recent.length === 0 ? (
            <div className="rounded-2xl border border-border bg-card p-8 text-center">
              <Calendar className="mx-auto mb-2 h-10 w-10 text-muted-foreground/30" />
              <p className="text-sm text-muted-foreground">{t('no_bookings')}</p>
              <button onClick={() => navigate('/customer/book')} className="mt-2 text-sm font-medium text-primary">
                {t('book_now')}
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              {recent.slice(0, 3).map((b) => {
                const pkgName = b.packages ? (pt ? b.packages.name_pt : b.packages.name_en) : '';
                const isActive = (ACTIVE_STATUSES as readonly string[]).includes(b.status);
                const detailPath = isActive ? `/customer/active-job/${b.id}` : `/customer/booking/${b.id}`;

                return (
                  <button
                    key={b.id}
                    className="w-full flex items-center gap-3.5 rounded-2xl border border-border bg-card p-3.5 text-left transition-all active:scale-[0.98]"
                    onClick={() => navigate(detailPath)}
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10">
                      <Calendar className="h-5 w-5 text-primary" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-foreground">{pkgName}</p>
                      <div className="mt-0.5 flex items-center gap-2 text-[11px] text-muted-foreground">
                        <span>{formatDate(b.scheduled_date)}</span>
                        <span>·</span>
                        <span>{formatTime12h(b.scheduled_time)}</span>
                        {b.addresses && (
                          <>
                            <span>·</span>
                            <span className="truncate">{b.addresses.city}</span>
                          </>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <Badge className={`${statusColor(b.status)} border-0 text-[9px] font-medium`}>
                        {t(`status_${b.status}` as any)}
                      </Badge>
                      <span className="text-xs font-bold text-foreground">€{b.total_price.toFixed(2)}</span>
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

export default CustomerHome;
