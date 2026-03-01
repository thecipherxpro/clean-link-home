import { useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { useLanguage } from '@/i18n/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import PortalHeader from '@/components/PortalHeader';
import DashboardGreeting from '@/components/DashboardGreeting';
import BottomNav from '@/components/BottomNav';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CalendarPlus, Calendar, Clock, MapPin } from 'lucide-react';
import type { Tables } from '@/integrations/supabase/types';

type Booking = Tables<'bookings'>;

interface BookingWithPkg extends Booking {
  packages?: { name_en: string; name_pt: string } | null;
  addresses?: { label: string; city: string } | null;
}

const CustomerHome = () => {
  const { t, language } = useLanguage();
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const [upcoming, setUpcoming] = useState<BookingWithPkg[]>([]);

  useEffect(() => {
    const load = async () => {
      if (!user) return;
      const { data } = await supabase
        .from('bookings')
        .select('*, packages(name_en, name_pt), addresses(label, city)')
        .eq('customer_id', user.id)
        .in('status', ['posted', 'applied', 'accepted', 'in_progress'])
        .order('scheduled_date', { ascending: true })
        .limit(5);
      setUpcoming((data as BookingWithPkg[]) || []);
    };
    load();
  }, [user]);

  return (
    <div className="min-h-screen bg-background pb-24">
      <PortalHeader title={`${t('welcome')}, ${profile?.first_name || ''}`} />

      <div className="px-5 pt-2">
        <div className="space-y-4">
          <button
            onClick={() => navigate('/customer/book')}
            className="flex w-full items-center gap-4 rounded-2xl border border-border bg-card p-5 text-left transition-colors hover:bg-accent"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
              <CalendarPlus className="h-6 w-6 text-primary" />
            </div>
            <div>
              <p className="font-semibold text-foreground">{t('quick_book')}</p>
              <p className="text-sm text-muted-foreground">{t('book_now')}</p>
            </div>
          </button>

          <div>
            <h3 className="mb-3 text-lg font-semibold text-foreground">{t('upcoming_bookings')}</h3>
            {upcoming.length === 0 ? (
              <div className="rounded-2xl border border-border bg-card p-8 text-center">
                <Calendar className="mx-auto mb-2 h-10 w-10 text-muted-foreground/40" />
                <p className="text-sm text-muted-foreground">{t('no_bookings')}</p>
                <Button variant="link" className="mt-2" onClick={() => navigate('/customer/book')}>
                  {t('book_now')}
                </Button>
              </div>
            ) : (
              <div className="space-y-2">
                {upcoming.map(b => {
                  const pkgName = b.packages ? (language === 'pt' ? b.packages.name_pt : b.packages.name_en) : '';
                  return (
                    <div key={b.id} className="rounded-xl border border-border bg-card p-3" onClick={() => navigate('/customer/bookings')}>
                      <div className="flex items-center justify-between">
                        <p className="font-medium text-foreground text-sm">{pkgName}</p>
                        <Badge variant="secondary" className="text-xs">{t(`status_${b.status}` as any)}</Badge>
                      </div>
                      <div className="flex items-center gap-3 text-xs text-muted-foreground mt-1">
                        <span className="flex items-center gap-1"><Calendar className="h-3 w-3" />{b.scheduled_date}</span>
                        <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{b.scheduled_time}</span>
                        {b.addresses && <span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{b.addresses.city}</span>}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
      <BottomNav />
    </div>
  );
};

export default CustomerHome;
