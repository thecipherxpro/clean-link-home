import { useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { useLanguage } from '@/i18n/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import PortalHeader from '@/components/PortalHeader';
import DashboardGreeting from '@/components/DashboardGreeting';
import BottomNav from '@/components/BottomNav';
import { Badge } from '@/components/ui/badge';
import { Calendar, Clock, MapPin, ChevronRight } from 'lucide-react';
import type { Tables } from '@/integrations/supabase/types';

type Booking = Tables<'bookings'>;

interface BookingWithPkg extends Booking {
  packages?: { name_en: string; name_pt: string } | null;
  addresses?: { label: string; city: string } | null;
}

// Quick Access SVG Icons
const BookNowSvg = () => (
  <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
    <rect x="6" y="4" width="20" height="24" rx="3" stroke="currentColor" strokeWidth="1.5"/>
    <path d="M11 4V2m10 2V2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    <path d="M6 10h20" stroke="currentColor" strokeWidth="1.5"/>
    <path d="M16 16v4m-2-2h4" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
  </svg>
);

const BookingsSvg = () => (
  <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
    <rect x="5" y="3" width="22" height="26" rx="3" stroke="currentColor" strokeWidth="1.5"/>
    <path d="M11 11h10M11 16h10M11 21h6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
  </svg>
);

const ChatSvg = () => (
  <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
    <path d="M6 6h20a2 2 0 012 2v12a2 2 0 01-2 2h-5l-5 5-5-5H6a2 2 0 01-2-2V8a2 2 0 012-2z" stroke="currentColor" strokeWidth="1.5"/>
    <circle cx="12" cy="14" r="1.2" fill="currentColor"/>
    <circle cx="16" cy="14" r="1.2" fill="currentColor"/>
    <circle cx="20" cy="14" r="1.2" fill="currentColor"/>
  </svg>
);

const AddressSvg = () => (
  <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
    <path d="M16 3C11.03 3 7 7.03 7 12c0 7 9 17 9 17s9-10 9-17c0-4.97-4.03-9-9-9z" stroke="currentColor" strokeWidth="1.5"/>
    <circle cx="16" cy="12" r="3.5" stroke="currentColor" strokeWidth="1.5"/>
  </svg>
);

const CustomerHome = () => {
  const { t, language } = useLanguage();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [upcoming, setUpcoming] = useState<BookingWithPkg[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [activeCount, setActiveCount] = useState(0);

  useEffect(() => {
    const load = async () => {
      if (!user) return;

      const [upcomingRes, totalRes, activeRes] = await Promise.all([
        supabase
          .from('bookings')
          .select('*, packages(name_en, name_pt), addresses(label, city)')
          .eq('customer_id', user.id)
          .in('status', ['posted', 'applied', 'accepted', 'in_progress'])
          .order('scheduled_date', { ascending: true })
          .limit(3),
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

      setUpcoming((upcomingRes.data as BookingWithPkg[]) || []);
      setTotalCount(totalRes.count || 0);
      setActiveCount(activeRes.count || 0);
    };
    load();
  }, [user]);

  const activeBooking = upcoming.find(b =>
    ['accepted', 'on_the_way', 'arrived', 'job_started', 'in_progress'].includes(b.status)
  );

  const quickAccess = [
    { icon: BookNowSvg, label: t('book_now'), desc: t('schedule_cleaning' as any), path: '/customer/book', color: 'bg-primary/10 text-primary' },
    { icon: BookingsSvg, label: t('bookings'), desc: t('view_your_bookings' as any), path: '/customer/bookings', color: 'bg-chart-2/10 text-chart-2' },
    { icon: ChatSvg, label: t('chat'), desc: t('message_provider' as any), path: '/customer/chat', color: 'bg-chart-3/10 text-chart-3' },
    { icon: AddressSvg, label: t('my_addresses'), desc: t('manage_locations' as any), path: '/customer/addresses', color: 'bg-success/10 text-success' },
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
                <p className="text-xs font-medium opacity-80">{t('active_booking' as any)}</p>
                <p className="text-base font-bold mt-0.5">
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
                className="flex flex-col items-start rounded-2xl border border-border bg-card p-4 text-left transition-all active:scale-[0.97] hover:shadow-sm"
              >
                <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${item.color} mb-3`}>
                  <item.icon />
                </div>
                <p className="text-sm font-semibold text-foreground">{item.label}</p>
                <p className="text-[11px] text-muted-foreground mt-0.5 leading-tight">{item.desc}</p>
              </button>
            ))}
          </div>
        </div>

        {/* Upcoming Bookings */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-base font-semibold text-foreground">{t('upcoming_bookings')}</h3>
            {upcoming.length > 0 && (
              <button
                onClick={() => navigate('/customer/bookings')}
                className="text-xs font-medium text-primary"
              >
                {t('see_all' as any)}
              </button>
            )}
          </div>
          {upcoming.length === 0 ? (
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
            <div className="space-y-2">
              {upcoming.map(b => {
                const pkgName = b.packages ? (language === 'pt' ? b.packages.name_pt : b.packages.name_en) : '';
                return (
                  <button
                    key={b.id}
                    className="w-full rounded-xl border border-border bg-card p-3.5 text-left transition-all active:scale-[0.98]"
                    onClick={() => navigate('/customer/bookings')}
                  >
                    <div className="flex items-center justify-between">
                      <p className="font-medium text-foreground text-sm">{pkgName}</p>
                      <Badge variant="secondary" className="text-[10px]">{t(`status_${b.status}` as any)}</Badge>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground mt-1.5">
                      <span className="flex items-center gap-1"><Calendar className="h-3 w-3" />{b.scheduled_date}</span>
                      <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{b.scheduled_time}</span>
                      {b.addresses && <span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{b.addresses.city}</span>}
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
