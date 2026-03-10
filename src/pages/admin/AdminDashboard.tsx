import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '@/i18n/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import {
  IconTotalBookings, IconActiveNow,
} from '@/components/icons/DashboardIcons';
import {
  PurpleAdminUsers, PurpleAdminBookings, PurpleAdminPricing, PurpleAdminAnalytics, PurpleAdminFinance,
  IconRevenue, IconProviders,
} from '@/components/icons/AdminQuickIcons';

const AdminDashboard = () => {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [stats, setStats] = useState({ users: 0, bookings: 0, providers: 0, revenue: 0 });

  const load = useCallback(async () => {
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
  }, []);

  useEffect(() => { load(); }, [load]);

  const statCards = [
    { icon: IconTotalBookings, value: stats.users, label: t('users'), path: '/admin/users' },
    { icon: IconActiveNow, value: stats.bookings, label: t('bookings'), path: '/admin/bookings' },
    { icon: IconProviders, value: stats.providers, label: t('provider'), path: '/admin/users' },
    { icon: IconRevenue, value: `€${stats.revenue.toFixed(2)}`, label: 'Revenue', path: '/admin/analytics' },
  ];

  const quickAccess = [
    { icon: PurpleAdminUsers, label: t('users'), path: '/admin/users' },
    { icon: PurpleAdminBookings, label: t('bookings'), path: '/admin/bookings' },
    { icon: PurpleAdminPricing, label: t('pricing'), path: '/admin/pricing' },
    { icon: PurpleAdminAnalytics, label: t('analytics'), path: '/admin/analytics' },
    { icon: PurpleAdminFinance, label: t('finance'), path: '/admin/finance' },
  ];

  return (
    <div className="space-y-5">
      {/* Stats — 2x2 Grid */}
      <div className="grid grid-cols-2 gap-3">
        {statCards.map((card, i) => {
          const Icon = card.icon;
          return (
            <button
              key={i}
              onClick={() => navigate(card.path)}
              className="flex flex-col rounded-2xl bg-muted/50 p-4 text-left transition-all active:scale-[0.97]"
            >
              <Icon className="h-10 w-10 mb-2" />
              <p className="text-2xl font-bold text-foreground">{card.value}</p>
              <p className="mt-0.5 text-[11px] font-medium text-muted-foreground">{card.label}</p>
            </button>
          );
        })}
      </div>

      {/* Quick Access — 2-Column Grid */}
      <div>
        <h3 className="mb-3 text-base font-semibold text-foreground">{t('quick_access')}</h3>
        <div className="grid grid-cols-2 gap-3">
          {quickAccess.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.path}
                onClick={() => navigate(item.path)}
                className="flex items-center gap-3 rounded-2xl bg-card border border-border p-4 transition-all active:scale-[0.97]"
              >
                <Icon className="h-12 w-12 shrink-0" />
                <span className="text-sm font-bold text-foreground font-display tracking-tight leading-tight text-left">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
