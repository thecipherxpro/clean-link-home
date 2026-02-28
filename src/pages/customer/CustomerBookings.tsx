import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '@/i18n/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import PortalHeader from '@/components/PortalHeader';
import BottomNav from '@/components/BottomNav';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Calendar, MapPin, Clock, ChevronRight, Sparkles, Package } from 'lucide-react';
import { format, parseISO, isAfter, isBefore } from 'date-fns';
import { cn } from '@/lib/utils';
import type { Tables } from '@/integrations/supabase/types';

type Booking = Tables<'bookings'>;

type BookingWithRelations = Booking & {
  addresses: { label: string; street: string; city: string } | null;
  packages: { name_en: string; name_pt: string } | null;
};

const statusConfig: Record<string, { color: string; icon?: string }> = {
  posted: { color: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300' },
  applied: { color: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300' },
  accepted: { color: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300' },
  in_progress: { color: 'bg-violet-100 text-violet-800 dark:bg-violet-900/30 dark:text-violet-300' },
  completed: { color: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300' },
  cancelled: { color: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300' },
};

type TabFilter = 'upcoming' | 'past' | 'all';

const CustomerBookings = () => {
  const { t, language } = useLanguage();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [bookings, setBookings] = useState<BookingWithRelations[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<TabFilter>('upcoming');

  useEffect(() => {
    if (!user) return;
    const fetchBookings = async () => {
      const { data } = await supabase
        .from('bookings')
        .select('*, addresses(label, street, city), packages(name_en, name_pt)')
        .eq('customer_id', user.id)
        .order('scheduled_date', { ascending: false });
      setBookings((data as BookingWithRelations[]) || []);
      setLoading(false);
    };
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

  const tabs: { key: TabFilter; label: string }[] = [
    { key: 'upcoming', label: language === 'pt' ? 'Próximas' : 'Upcoming' },
    { key: 'past', label: language === 'pt' ? 'Passadas' : 'Past' },
    { key: 'all', label: language === 'pt' ? 'Todas' : 'All' },
  ];

  const statusLabel = (status: string) => {
    const key = `status_${status}` as any;
    return t(key) || status;
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      <PortalHeader title={t('bookings')} />

      <div className="px-5 pt-2">
        {/* Tabs */}
        <div className="flex gap-2 mb-4">
          {tabs.map(tb => (
            <button
              key={tb.key}
              onClick={() => setTab(tb.key)}
              className={cn(
                'rounded-full px-4 py-1.5 text-sm font-medium transition-all',
                tab === tb.key
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'bg-muted text-muted-foreground hover:bg-accent'
              )}
            >
              {tb.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map(i => (
              <Skeleton key={i} className="h-32 rounded-2xl" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-border bg-card p-8 text-center">
            <Calendar className="mx-auto mb-3 h-10 w-10 text-muted-foreground/40" />
            <p className="text-sm font-medium text-muted-foreground">{t('no_bookings')}</p>
            <button
              onClick={() => navigate('/customer/book')}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm transition hover:opacity-90"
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
                <div
                  key={booking.id}
                  className="rounded-2xl border border-border bg-card p-4 transition-all hover:shadow-md active:scale-[0.99]"
                >
                  {/* Top row: status + price */}
                  <div className="flex items-start justify-between mb-3">
                    <Badge variant="secondary" className={cn('rounded-full text-xs font-semibold px-2.5 py-0.5 border-0', cfg.color)}>
                      {statusLabel(booking.status)}
                    </Badge>
                    <span className="text-lg font-bold text-primary">
                      €{Number(booking.total_price).toFixed(2)}
                    </span>
                  </div>

                  {/* Package */}
                  {pkgName && (
                    <div className="flex items-center gap-2 mb-2">
                      <Package className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm font-medium text-foreground">{pkgName}</span>
                    </div>
                  )}

                  {/* Address */}
                  {addr && (
                    <div className="flex items-center gap-2 mb-2">
                      <MapPin className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm text-muted-foreground">{addr.label} — {addr.street}, {addr.city}</span>
                    </div>
                  )}

                  {/* Date & Time */}
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-1.5">
                      <Calendar className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm text-muted-foreground">
                        {format(parseISO(booking.scheduled_date), 'MMM d, yyyy')}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Clock className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm text-muted-foreground">{booking.scheduled_time}</span>
                    </div>
                  </div>

                  {/* Extras count */}
                  {Array.isArray(booking.extras) && booking.extras.length > 0 && (
                    <p className="mt-2 text-xs text-muted-foreground">
                      +{booking.extras.length} {t('extras').toLowerCase()}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
      <BottomNav />
    </div>
  );
};

export default CustomerBookings;
