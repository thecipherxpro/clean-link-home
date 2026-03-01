import { useNavigate } from 'react-router-dom';
import { useState, useEffect, useRef } from 'react';
import { useLanguage } from '@/i18n/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import PortalHeader from '@/components/PortalHeader';
import DashboardGreeting from '@/components/DashboardGreeting';
import BottomNav from '@/components/BottomNav';
import { Badge } from '@/components/ui/badge';
import { Calendar, Clock, MapPin, ChevronRight, Sparkles, ArrowRight } from 'lucide-react';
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

// Quick Access SVG Illustrations (larger, bolder for Uber-style cards)
const BookNowSvg = () => (
  <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
    <rect x="8" y="6" width="32" height="36" rx="4" fill="currentColor" opacity="0.15"/>
    <rect x="10" y="8" width="28" height="32" rx="3" stroke="currentColor" strokeWidth="2"/>
    <path d="M16 8V4m16 4V4" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
    <path d="M10 16h28" stroke="currentColor" strokeWidth="2"/>
    <path d="M24 24v6m-3-3h6" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/>
  </svg>
);

const BookingsSvg = () => (
  <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
    <rect x="8" y="4" width="32" height="40" rx="4" fill="currentColor" opacity="0.15"/>
    <rect x="10" y="6" width="28" height="36" rx="3" stroke="currentColor" strokeWidth="2"/>
    <path d="M16 16h16M16 24h16M16 32h10" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
    <circle cx="36" cy="36" r="6" fill="currentColor" opacity="0.2"/>
    <path d="M34 36l2 2 3-3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

const ChatSvg = () => (
  <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
    <path d="M8 10h32a3 3 0 013 3v18a3 3 0 01-3 3h-8l-7 7-7-7H8a3 3 0 01-3-3V13a3 3 0 013-3z" fill="currentColor" opacity="0.15"/>
    <path d="M10 12h28a2 2 0 012 2v16a2 2 0 01-2 2h-7l-6 6-6-6h-7a2 2 0 01-2-2V14a2 2 0 012-2z" stroke="currentColor" strokeWidth="2"/>
    <circle cx="18" cy="22" r="1.5" fill="currentColor"/>
    <circle cx="24" cy="22" r="1.5" fill="currentColor"/>
    <circle cx="30" cy="22" r="1.5" fill="currentColor"/>
  </svg>
);

const AddressSvg = () => (
  <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
    <path d="M24 4C17.37 4 12 9.37 12 16c0 10 12 26 12 26s12-16 12-26c0-6.63-5.37-12-12-12z" fill="currentColor" opacity="0.15"/>
    <path d="M24 6C18.48 6 14 10.48 14 16c0 8.5 10 22 10 22s10-13.5 10-22c0-5.52-4.48-10-10-10z" stroke="currentColor" strokeWidth="2"/>
    <circle cx="24" cy="16" r="4" stroke="currentColor" strokeWidth="2"/>
  </svg>
);

const statusColor = (status: string) => {
  switch (status) {
    case 'posted': return 'bg-muted text-muted-foreground';
    case 'applied': return 'bg-chart-4/15 text-chart-4';
    case 'accepted': return 'bg-chart-2/15 text-chart-2';
    case 'on_the_way':
    case 'arrived':
    case 'job_started':
    case 'in_progress': return 'bg-primary/15 text-primary';
    case 'completed': return 'bg-success/15 text-success';
    case 'cancelled': return 'bg-destructive/15 text-destructive';
    default: return 'bg-muted text-muted-foreground';
  }
};

const CustomerHome = () => {
  const { t, language } = useLanguage();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [recent, setRecent] = useState<BookingWithPkg[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [activeCount, setActiveCount] = useState(0);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const load = async () => {
      if (!user) return;

      const [recentRes, totalRes, activeRes] = await Promise.all([
        supabase
          .from('bookings')
          .select('*, packages(name_en, name_pt), addresses(label, city)')
          .eq('customer_id', user.id)
          .order('created_at', { ascending: false })
          .limit(6),
        supabase
          .from('bookings')
          .select('id', { count: 'exact', head: true })
          .eq('customer_id', user.id),
        supabase
          .from('bookings')
          .select('id', { count: 'exact', head: true })
          .eq('customer_id', user.id)
          .in('status', ['accepted', 'on_the_way', 'arrived', 'job_started', 'in_progress']),
      ]);

      setRecent((recentRes.data as BookingWithPkg[]) || []);
      setTotalCount(totalRes.count || 0);
      setActiveCount(activeRes.count || 0);
    };
    load();
  }, [user]);

  const activeBooking = recent.find(b =>
    ['accepted', 'on_the_way', 'arrived', 'job_started', 'in_progress'].includes(b.status)
  );

  const quickAccess = [
    { icon: BookNowSvg, label: t('book_now'), path: '/customer/book', bg: 'bg-primary/10', fg: 'text-primary' },
    { icon: BookingsSvg, label: t('bookings'), path: '/customer/bookings', bg: 'bg-chart-2/10', fg: 'text-chart-2' },
    { icon: ChatSvg, label: t('chat'), path: '/customer/chat', bg: 'bg-chart-3/10', fg: 'text-chart-3' },
    { icon: AddressSvg, label: t('my_addresses'), path: '/customer/addresses', bg: 'bg-success/10', fg: 'text-success' },
  ];

  return (
    <div className="min-h-screen bg-background pb-24">
      <PortalHeader title={t('app_name' as any)} />
      <DashboardGreeting />

      <div className="px-5 space-y-5">
        {/* Quick Stats */}
        <div className="flex gap-3">
          <div className="flex-1 rounded-2xl border border-border bg-card p-4 text-center">
            <p className="text-2xl font-bold text-foreground">{totalCount}</p>
            <p className="text-xs text-muted-foreground mt-0.5">{t('total_bookings' as any)}</p>
          </div>
          <div className="flex-1 rounded-2xl border border-border bg-card p-4 text-center">
            <p className="text-2xl font-bold text-primary">{activeCount}</p>
            <p className="text-xs text-muted-foreground mt-0.5">{t('active_now' as any)}</p>
          </div>
        </div>

        {/* Active Booking Banner */}
        {activeBooking && (
          <button
            onClick={() => navigate('/customer/bookings')}
            className="w-full rounded-2xl bg-primary p-4 text-left text-primary-foreground transition-transform active:scale-[0.98]"
          >
            <div className="flex items-center justify-between">
              <div>
                <div className="flex items-center gap-1.5 mb-1">
                  <Sparkles className="h-3.5 w-3.5" />
                  <p className="text-xs font-medium opacity-80">{t('active_booking' as any)}</p>
                </div>
                <p className="text-base font-bold">
                  {activeBooking.packages
                    ? language === 'pt' ? activeBooking.packages.name_pt : activeBooking.packages.name_en
                    : ''}
                </p>
                <div className="flex items-center gap-2 text-xs opacity-80 mt-1">
                  <Calendar className="h-3 w-3" />
                  <span>{activeBooking.scheduled_date}</span>
                  <Clock className="h-3 w-3 ml-1" />
                  <span>{activeBooking.scheduled_time}</span>
                </div>
              </div>
              <div className="flex flex-col items-center gap-1">
                <Badge className="bg-primary-foreground/20 text-primary-foreground border-0 text-[10px]">
                  {t(`status_${activeBooking.status}` as any)}
                </Badge>
                <ChevronRight className="h-5 w-5 opacity-60" />
              </div>
            </div>
          </button>
        )}

        {/* Quick Access Grid */}
        <div>
          <h3 className="mb-3 text-base font-semibold text-foreground">{t('quick_access')}</h3>
          <div className="grid grid-cols-2 gap-3">
            {quickAccess.map((item) => (
              <button
                key={item.path}
                onClick={() => navigate(item.path)}
                className="flex flex-col rounded-2xl border border-border bg-card overflow-hidden text-left transition-all active:scale-[0.97] hover:shadow-sm"
              >
                {/* Large illustration area */}
                <div className={`flex items-center justify-center ${item.bg} ${item.fg} py-6 w-full`}>
                  <item.icon />
                </div>
                {/* Label + arrow */}
                <div className="flex items-center justify-between px-3.5 py-3">
                  <p className="text-sm font-bold text-foreground">{item.label}</p>
                  <ArrowRight className="h-4 w-4 text-muted-foreground" />
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Recent Bookings Carousel */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-base font-semibold text-foreground">{t('recent_bookings' as any)}</h3>
            {recent.length > 0 && (
              <button
                onClick={() => navigate('/customer/bookings')}
                className="flex items-center gap-1 text-xs font-medium text-primary"
              >
                {t('see_all' as any)}
                <ArrowRight className="h-3 w-3" />
              </button>
            )}
          </div>

          {recent.length === 0 ? (
            <div className="rounded-2xl border border-border bg-card p-8 text-center">
              <Calendar className="mx-auto mb-2 h-10 w-10 text-muted-foreground/30" />
              <p className="text-sm text-muted-foreground">{t('no_bookings')}</p>
              <button
                onClick={() => navigate('/customer/book')}
                className="mt-2 text-sm font-medium text-primary"
              >
                {t('book_now')}
              </button>
            </div>
          ) : (
            <div
              ref={scrollRef}
              className="flex gap-3 overflow-x-auto snap-x snap-mandatory scrollbar-none -mx-5 px-5 pb-1"
              data-no-swipe
            >
              {recent.map(b => {
                const pkgName = b.packages ? (language === 'pt' ? b.packages.name_pt : b.packages.name_en) : '';
                return (
                  <button
                    key={b.id}
                    className="min-w-[260px] max-w-[280px] snap-start shrink-0 rounded-2xl border border-border bg-card p-4 text-left transition-all active:scale-[0.98]"
                    onClick={() => navigate('/customer/bookings')}
                  >
                    {/* Header row */}
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-sm text-foreground truncate">{pkgName}</p>
                        <p className="text-[11px] text-muted-foreground mt-0.5">
                          #{b.id.slice(0, 8).toUpperCase()}
                        </p>
                      </div>
                      <Badge className={`${statusColor(b.status)} border-0 text-[10px] font-medium shrink-0 ml-2`}>
                        {t(`status_${b.status}` as any)}
                      </Badge>
                    </div>

                    {/* Divider */}
                    <div className="h-px bg-border mb-3" />

                    {/* Details */}
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Calendar className="h-3.5 w-3.5 text-primary/60 shrink-0" />
                        <span>{b.scheduled_date}</span>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Clock className="h-3.5 w-3.5 text-primary/60 shrink-0" />
                        <span>{b.scheduled_time}</span>
                      </div>
                      {b.addresses && (
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <MapPin className="h-3.5 w-3.5 text-primary/60 shrink-0" />
                          <span className="truncate">{b.addresses.label} · {b.addresses.city}</span>
                        </div>
                      )}
                    </div>

                    {/* Price footer */}
                    <div className="flex items-center justify-between mt-3 pt-3 border-t border-border">
                      <span className="text-sm font-bold text-foreground">
                        €{b.total_price.toFixed(2)}
                      </span>
                      <ChevronRight className="h-4 w-4 text-muted-foreground" />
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
