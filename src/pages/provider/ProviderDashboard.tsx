import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '@/i18n/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import PortalHeader from '@/components/PortalHeader';
import DashboardGreeting from '@/components/DashboardGreeting';
import BottomNav from '@/components/BottomNav';
import { Badge } from '@/components/ui/badge';
import { Briefcase, DollarSign, Calendar, Clock, MapPin, ArrowRight } from 'lucide-react';
import { formatTime12h } from '@/lib/utils';
import { format } from 'date-fns';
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
      <PortalHeader title={t('app_name' as any)} />
      <DashboardGreeting />

      <div className="px-5">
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
          <h3 className="mb-3 text-base font-semibold text-foreground">{t('quick_access')}</h3>
          <div className="grid grid-cols-2 gap-3">
            {[
              { img: providerChatImg, label: t('chat'), path: '/provider/chat' },
              { img: providerJobsImg, label: t('jobs'), path: '/provider/jobs' },
              { img: providerBookingsImg, label: t('bookings'), path: '/provider/bookings' },
              { img: providerWalletImg, label: t('wallet'), path: '/provider/wallet' },
            ].map((item) => (
              <button
                key={item.path}
                onClick={() => navigate(item.path)}
                className="relative rounded-2xl overflow-hidden text-left transition-all active:scale-[0.97] aspect-[4/3]"
              >
                <img src={item.img} alt={item.label} className="absolute inset-0 h-full w-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 flex items-center justify-between px-3 pb-3">
                  <p className="text-sm font-bold text-white">{item.label}</p>
                  <ArrowRight className="h-4 w-4 text-white" />
                </div>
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
                      <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{formatTime12h(b.scheduled_time)}</span>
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
