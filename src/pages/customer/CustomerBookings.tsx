import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '@/i18n/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import PortalHeader from '@/components/PortalHeader';
import BottomNav from '@/components/BottomNav';
import BookingDetailSheet from '@/components/BookingDetailSheet';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Calendar, MapPin, Clock, Sparkles, ChevronRight } from 'lucide-react';
import bookingIcon from '@/assets/booking-icon.svg';
import { format, parseISO, isAfter, isBefore } from 'date-fns';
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
  const [selectedBooking, setSelectedBooking] = useState<BookingWithRelations | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);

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

  const fetchBookings = async () => {
    if (!user) return;
    const { data } = await supabase
      .from('bookings')
      .select('*, addresses(label, street, city, postal_code, state_province, country, property_type, num_bedrooms, has_pets, pet_type, pet_caged, instructions, contact_name, contact_phone, is_self), packages(name_en, name_pt)')
      .eq('customer_id', user.id)
      .order('scheduled_date', { ascending: false });
    setBookings((data as BookingWithRelations[]) || []);
    setLoading(false);
  };

  useEffect(() => {
    fetchBookings();
  }, [user]);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const filtered = bookings.filter(b => {
    const d = parseISO(b.scheduled_date);
    if (tab === 'upcoming') return isAfter(d, today) || d.getTime() === today.getTime();
    if (tab === 'past') return isBefore(d, today);
    return true;
  });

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
    return t(key) || status.replace('_', ' ');
  };

  const openDetail = (booking: BookingWithRelations) => {
    navigate(`/customer/booking/${booking.id}`);
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      <PortalHeader title={t('bookings')} />

      <div className="px-4 pt-3" {...swipeHandlers}>
        {/* Segmented tabs */}
        <div className="flex rounded-2xl bg-muted p-1 gap-1 mb-5">
          {tabs.map(tb => (
            <button
              key={tb.key}
              onClick={() => setTab(tb.key)}
              className={cn(
                'flex-1 rounded-xl px-3 py-2 text-sm font-semibold transition-all',
                tab === tb.key
                  ? 'bg-card text-foreground shadow-sm'
                  : 'text-muted-foreground'
              )}
            >
              {tb.label}
              {tb.count > 0 && (
                <span className={cn(
                  'ml-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10px] font-bold',
                  tab === tb.key ? 'bg-primary text-primary-foreground' : 'bg-muted-foreground/20 text-muted-foreground'
                )}>
                  {tb.count}
                </span>
              )}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map(i => (
              <div key={i} className="rounded-2xl border border-border bg-card p-4 space-y-3">
                <div className="flex justify-between">
                  <Skeleton className="h-5 w-20 rounded-full" />
                  <Skeleton className="h-6 w-16 rounded-lg" />
                </div>
                <Skeleton className="h-4 w-3/4" />
                <div className="flex gap-4">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-4 w-16" />
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16">
            <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-muted mb-4">
              <Calendar className="h-9 w-9 text-muted-foreground/50" />
            </div>
            <p className="text-base font-semibold text-foreground mb-1">
              {language === 'pt' ? 'Sem reservas' : 'No bookings yet'}
            </p>
            <p className="text-sm text-muted-foreground mb-5 text-center max-w-[240px]">
              {language === 'pt'
                ? 'As suas reservas aparecerão aqui'
                : 'Your bookings will appear here once you schedule a service'}
            </p>
            <button
              onClick={() => navigate('/customer/book')}
              className="inline-flex items-center gap-2 rounded-2xl bg-primary px-6 py-3 text-sm font-bold text-primary-foreground shadow-sm transition-all active:scale-95"
            >
              <Sparkles className="h-4 w-4" />
              {t('book_now')}
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map(booking => {
              const pkgName = booking.packages
                ? language === 'pt' ? booking.packages.name_pt : booking.packages.name_en
                : '';
              const addr = booking.addresses;
              const cfg = statusConfig[booking.status] || statusConfig.posted;

              return (
                <button
                  key={booking.id}
                  onClick={() => openDetail(booking)}
                  className="w-full rounded-2xl border border-border bg-card p-4 text-left transition-all active:scale-[0.98] hover:shadow-md"
                >
                  {/* Header: package + chevron */}
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10">
                        <img src={bookingIcon} alt="Booking" className="h-10 w-10 rounded-xl" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-foreground truncate">{pkgName || 'Booking'}</p>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span className={cn('h-1.5 w-1.5 rounded-full', cfg.dot)} />
                          <span className="text-[11px] font-medium text-muted-foreground">
                            {statusLabel(booking.status)}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-base font-extrabold text-primary">
                        €{Number(booking.total_price).toFixed(2)}
                      </span>
                      <ChevronRight className="h-4 w-4 text-muted-foreground/40" />
                    </div>
                  </div>

                  {/* Meta row */}
                  <div className="flex items-center gap-3 flex-wrap">
                    <div className="flex items-center gap-1.5 rounded-lg bg-muted px-2.5 py-1">
                      <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                      <span className="text-xs font-medium text-muted-foreground">
                        {format(parseISO(booking.scheduled_date), 'MMM d')}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 rounded-lg bg-muted px-2.5 py-1">
                      <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                      <span className="text-xs font-medium text-muted-foreground">{formatTime12h(booking.scheduled_time)}</span>
                    </div>
                    {addr && (
                      <div className="flex items-center gap-1.5 rounded-lg bg-muted px-2.5 py-1">
                        <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
                        <span className="text-xs font-medium text-muted-foreground truncate max-w-[120px]">
                          {addr.city}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Extras badge */}
                  {Array.isArray(booking.extras) && booking.extras.length > 0 && (
                    <p className="mt-2.5 text-[11px] font-medium text-primary/70">
                      +{booking.extras.length} {language === 'pt' ? 'extras' : 'extras'}
                    </p>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <BookingDetailSheet
        booking={selectedBooking}
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        onBookingUpdated={fetchBookings}
      />
      <BottomNav />
    </div>
  );
};

export default CustomerBookings;
