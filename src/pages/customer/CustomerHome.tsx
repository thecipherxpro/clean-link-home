import { useNavigate } from 'react-router-dom';
import { useState, useEffect, useRef } from 'react';
import { useLanguage } from '@/i18n/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import DashboardGreeting from '@/components/DashboardGreeting';
import BottomNav from '@/components/BottomNav';
import { Badge } from '@/components/ui/badge';
import { Calendar, Clock, MapPin, ChevronRight, Sparkles, ArrowRight } from 'lucide-react';
import { cn, formatTime12h } from '@/lib/utils';
import { format, parseISO } from 'date-fns';
import { pt as ptLocale } from 'date-fns/locale';
import type { Tables } from '@/integrations/supabase/types';
import quickBookImg from '@/assets/quick-book.png';
import quickBookingsImg from '@/assets/quick-bookings.png';
import quickChatImg from '@/assets/quick-chat.png';
import quickAddressesImg from '@/assets/quick-addresses.png';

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
  const carouselTrackClass = 'flex gap-3 overflow-x-auto snap-x snap-mandatory scrollbar-none pl-5 pr-3 touch-pan-x';
  const carouselCardClass = 'w-[72vw] min-w-[250px] max-w-[320px] snap-start shrink-0';

  const quickAccess = [
    { img: quickBookImg, label: t('book_now'), path: '/customer/book', bg: 'bg-[hsl(270,95%,95%)]' },
    { img: quickBookingsImg, label: t('bookings'), path: '/customer/bookings', bg: 'bg-[hsl(152,60%,92%)]' },
    { img: quickChatImg, label: t('chat'), path: '/customer/chat', bg: 'bg-[hsl(30,100%,93%)]' },
    { img: quickAddressesImg, label: t('my_addresses'), path: '/customer/addresses', bg: 'bg-[hsl(210,80%,93%)]' },
  ];

  const formatDate = (dateStr: string) => {
    try {
      return format(parseISO(dateStr), 'MMM d', { locale: pt ? ptLocale : undefined });
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="min-h-screen bg-background pb-28">
      <DashboardGreeting sticky />

      <div className="px-5 space-y-4">
        {/* Quick Stats — tappable */}
        <div className="flex gap-3">
          <button
            onClick={() => navigate('/customer/bookings')}
            className="flex-1 rounded-2xl border border-border bg-card p-3.5 text-center transition-all active:scale-[0.97]"
            aria-label={`${totalCount} ${t('total_bookings' as any)}`}
          >
            <p className="text-2xl font-bold text-foreground">{totalCount}</p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">{t('total_bookings' as any)}</p>
          </button>
          <button
            onClick={() => (activeBooking ? navigate(`/customer/active-job/${activeBooking.id}`) : navigate('/customer/bookings'))}
            className="flex-1 rounded-2xl border border-border bg-card p-3.5 text-center transition-all active:scale-[0.97]"
            aria-label={`${activeCount} ${t('active_now' as any)}`}
          >
            <p className="text-2xl font-bold text-primary">{activeCount}</p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">{t('active_now' as any)}</p>
          </button>
        </div>

        {/* Active Booking Banner */}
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

        <div>
          <h3 className="mb-3 text-base font-semibold text-foreground">{t('quick_access')}</h3>
        </div>
      </div>

      {/* Quick Access Carousel */}
      <div className="-mx-5">
        <div className={cn(carouselTrackClass, 'pb-1')} style={{ WebkitOverflowScrolling: 'touch' }} data-no-swipe>
          {quickAccess.map((item) => (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              aria-label={item.label}
              className={cn(carouselCardClass, `flex overflow-hidden rounded-2xl ${item.bg} text-left transition-all active:scale-[0.97]`)}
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
          <div className="w-2 shrink-0" aria-hidden="true" />
        </div>
      </div>

      <div className="mt-4 px-5 space-y-4">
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
            <div className="-mx-5">
              <div
                ref={scrollRef}
                className={cn(carouselTrackClass, 'pb-2')}
                style={{ WebkitOverflowScrolling: 'touch' }}
                data-no-swipe
              >
                {recent.map((b) => {
                  const pkgName = b.packages ? (pt ? b.packages.name_pt : b.packages.name_en) : '';
                  const isActive = (ACTIVE_STATUSES as readonly string[]).includes(b.status);
                  const detailPath = isActive ? `/customer/active-job/${b.id}` : `/customer/booking/${b.id}`;

                  return (
                    <button
                      key={b.id}
                      className={cn(
                        carouselCardClass,
                        'rounded-2xl border border-border bg-card p-4 text-left transition-all active:scale-[0.97]',
                      )}
                      onClick={() => navigate(detailPath)}
                      aria-label={`${pkgName} - ${formatDate(b.scheduled_date)}`}
                    >
                      <div className="mb-2.5 flex items-start justify-between">
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-foreground">{pkgName}</p>
                          <p className="mt-0.5 text-[11px] text-muted-foreground">#{b.id.slice(0, 8).toUpperCase()}</p>
                        </div>
                        <Badge className={`${statusColor(b.status)} ml-2 shrink-0 border-0 text-[10px] font-medium`}>
                          {t(`status_${b.status}` as any)}
                        </Badge>
                      </div>
                      <div className="mb-2.5 h-px bg-border" />
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <Calendar className="h-3.5 w-3.5 shrink-0 text-primary/60" />
                          <span>{formatDate(b.scheduled_date)}</span>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <Clock className="h-3.5 w-3.5 shrink-0 text-primary/60" />
                          <span>{formatTime12h(b.scheduled_time)}</span>
                        </div>
                        {b.addresses && (
                          <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            <MapPin className="h-3.5 w-3.5 shrink-0 text-primary/60" />
                            <span className="truncate">
                              {b.addresses.label} · {b.addresses.city}
                            </span>
                          </div>
                        )}
                      </div>
                      <div className="mt-2.5 flex items-center justify-between border-t border-border pt-2.5">
                        <span className="text-sm font-bold text-foreground">€{b.total_price.toFixed(2)}</span>
                        <ChevronRight className="h-4 w-4 text-muted-foreground" />
                      </div>
                    </button>
                  );
                })}
                <div className="w-2 shrink-0" aria-hidden="true" />
              </div>
            </div>
          )}
        </div>
      </div>

      <BottomNav />
    </div>
  );
};

export default CustomerHome;
