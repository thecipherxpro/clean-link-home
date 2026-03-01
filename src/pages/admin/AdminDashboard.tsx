import { useState, useEffect } from 'react';
import { useLanguage } from '@/i18n/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { Users, Calendar, DollarSign } from 'lucide-react';
import DashboardGreeting from '@/components/DashboardGreeting';

const AdminDashboard = () => {
  const { t } = useLanguage();
  const [stats, setStats] = useState({ users: 0, bookings: 0, providers: 0, revenue: 0 });

  useEffect(() => {
    const load = async () => {
      const [profilesRes, bookingsRes, rolesRes] = await Promise.all([
        supabase.from('profiles').select('id', { count: 'exact', head: true }),
        supabase.from('bookings').select('id, total_price'),
        supabase.from('user_roles').select('id', { count: 'exact', head: true }).eq('role', 'provider'),
      ]);

      const revenue = (bookingsRes.data || []).reduce((sum, b) => sum + Number(b.total_price), 0);

      setStats({
        users: profilesRes.count || 0,
        bookings: bookingsRes.data?.length || 0,
        providers: rolesRes.count || 0,
        revenue,
      });
    };
    load();
  }, []);

  const cards = [
    { icon: Users, label: t('users'), value: stats.users, color: 'text-primary bg-primary/10' },
    { icon: Calendar, label: t('bookings'), value: stats.bookings, color: 'text-green-600 bg-green-100 dark:bg-green-900/30' },
    { icon: Users, label: t('provider'), value: stats.providers, color: 'text-purple-600 bg-purple-100 dark:bg-purple-900/30' },
    { icon: DollarSign, label: 'Revenue', value: `€${stats.revenue.toFixed(2)}`, color: 'text-amber-600 bg-amber-100 dark:bg-amber-900/30' },
  ];

  return (
    <div>
      <DashboardGreeting className="px-0 pt-0 pb-4" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((card, i) => (
          <div key={i} className="rounded-2xl border border-border bg-card p-5">
            <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${card.color} mb-3`}>
              <card.icon className="h-5 w-5" />
            </div>
            <p className="text-2xl font-bold text-foreground">{card.value}</p>
            <p className="text-sm text-muted-foreground">{card.label}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default AdminDashboard;
