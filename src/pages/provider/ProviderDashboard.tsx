import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '@/i18n/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import PortalHeader from '@/components/PortalHeader';
import BottomNav from '@/components/BottomNav';
import { Badge } from '@/components/ui/badge';
import { Briefcase, DollarSign, Calendar, Clock, MapPin, MessageCircle, Wallet, User, Settings } from 'lucide-react';
import { format } from 'date-fns';
import type { Tables } from '@/integrations/supabase/types';

type Booking = Tables<'bookings'>;

interface BookingWithPkg extends Booking {
  packages?: { name_en: string; name_pt: string } | null;
  addresses?: { label: string; city: string } | null;
}

const quickAccessItems = [
  { icon: MessageCircle, labelKey: 'chat' as const, path: '/provider/chat', color: 'hsl(var(--primary))' },
  { icon: Briefcase, labelKey: 'jobs' as const, path: '/provider/jobs', color: 'hsl(var(--chart-2))' },
  { icon: Calendar, labelKey: 'bookings' as const, path: '/provider/bookings', color: 'hsl(var(--chart-3))' },
  { icon: Wallet, labelKey: 'wallet' as const, path: '/provider/wallet', color: 'hsl(var(--chart-1))' },
  { icon: User, labelKey: 'profile' as const, path: '/provider/profile', color: 'hsl(var(--success))' },
  { icon: Settings, labelKey: 'settings' as const, path: '/provider/settings', color: 'hsl(var(--warning))' },
];

const ProviderDashboard = () => {
  const { t, language } = useLanguage();
  const { user, profile } = useAuth();
  const navigate = useNavigate();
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
        supabase.from('bookings').select('*, packages(name_en, name_pt), addresses(label, city)').eq('provider_id', user.id).in('status', ['accepted', 'in_progress']).order('scheduled_date').limit(5),
      ]);

      setTodayCount(todayRes.count || 0);
      setEarnings(walletRes.data ? Number(walletRes.data.balance) : 0);
      setUpcoming((upcomingRes.data as BookingWithPkg[]) || []);
    };
    load();
  }, [user]);

  return (
    <div className="min-h-screen bg-background pb-24">
      <PortalHeader title={`${t('welcome')}, ${profile?.first_name || ''}`} />

      <div className="px-5 pt-2">
        {/* Stats cards */}
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl border border-border bg-card p-4">
            <Briefcase className="mb-2 h-6 w-6 text-primary" />
            <p className="text-2xl font-bold text-foreground">{todayCount}</p>
            <p className="text-xs text-muted-foreground">{t('todays_jobs')}</p>
          </div>
          <div className="rounded-2xl border border-border bg-card p-4">
            <DollarSign className="mb-2 h-6 w-6 text-primary" />
            <p className="text-2xl font-bold text-foreground">€{earnings.toFixed(2)}</p>
            <p className="text-xs text-muted-foreground">{t('my_earnings')}</p>
          </div>
        </div>

        {/* Quick Access Grid — Uber style */}
        <div className="mt-6">
          <h3 className="mb-3 text-lg font-bold text-foreground">{t('quick_access')}</h3>
          <div className="grid grid-cols-4 gap-3">
            {quickAccessItems.map((item) => (
              <button
                key={item.path}
                onClick={() => navigate(item.path)}
                className="flex flex-col items-center gap-1.5 rounded-2xl bg-muted/50 p-3 transition-transform active:scale-95"
              >
                <div
                  className="flex h-12 w-12 items-center justify-center rounded-2xl"
                  style={{ backgroundColor: `${item.color}15` }}
                >
                  <item.icon className="h-6 w-6" style={{ color: item.color }} />
                </div>
                <span className="text-xs font-medium text-foreground">{t(item.labelKey)}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Upcoming bookings */}
        <div className="mt-6">
          <h3 className="mb-3 text-lg font-bold text-foreground">{t('upcoming_bookings')}</h3>
          {upcoming.length === 0 ? (
            <div className="rounded-2xl border border-border bg-card p-8 text-center">
              <Calendar className="mx-auto mb-2 h-10 w-10 text-muted-foreground/40" />
              <p className="text-sm text-muted-foreground">{t('no_bookings')}</p>
            </div>
          ) : (
            <div className="space-y-2">
              {upcoming.map(b => {
                const pkgName = b.packages ? (language === 'pt' ? b.packages.name_pt : b.packages.name_en) : '';
                return (
                  <div key={b.id} className="rounded-xl border border-border bg-card p-3">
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
      <BottomNav />
    </div>
  );
};

export default ProviderDashboard;
