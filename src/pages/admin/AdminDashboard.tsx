import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '@/i18n/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import {
  Users, CalendarDays, ChevronRight, UserCheck, DollarSign,
  BarChart3, CreditCard, Tag,
} from 'lucide-react';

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

  const statItems = [
    { value: stats.users, label: t('users'), icon: Users },
    { value: stats.bookings, label: t('bookings'), icon: CalendarDays },
    { value: stats.providers, label: t('provider'), icon: UserCheck },
  ];

  const menuItems = [
    { icon: Users, label: t('users'), path: '/admin/users' },
    { icon: CalendarDays, label: t('bookings'), path: '/admin/bookings' },
    { icon: Tag, label: t('pricing'), path: '/admin/pricing' },
    { icon: BarChart3, label: t('analytics'), path: '/admin/analytics' },
    { icon: CreditCard, label: t('finance'), path: '/admin/finance' },
  ];

  return (
    <div className="space-y-5">
      {/* ── Stats Row ── */}
      <div className="rounded-2xl border border-border bg-card p-5">
        <div className="grid grid-cols-3 divide-x divide-border">
          {statItems.map((stat, i) => {
            const Icon = stat.icon;
            return (
              <div key={i} className="flex flex-col items-center gap-1 px-2">
                <Icon className="h-5 w-5 text-muted-foreground" strokeWidth={1.5} />
                <span className="text-2xl font-bold text-foreground font-display tracking-tight">{stat.value}</span>
                <span className="text-[10px] font-medium text-muted-foreground text-center leading-tight">{stat.label}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Revenue Card ── */}
      <div className="rounded-2xl border border-border bg-card p-5">
        <div className="flex items-center gap-3">
          <DollarSign className="h-5 w-5 text-muted-foreground" strokeWidth={1.5} />
          <div className="flex-1">
            <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Revenue</p>
            <p className="text-2xl font-bold text-foreground font-display tracking-tight">€{stats.revenue.toFixed(2)}</p>
          </div>
          <button onClick={() => navigate('/admin/analytics')} className="text-xs font-medium text-primary flex items-center gap-1">
            Details
            <ChevronRight className="h-3 w-3" />
          </button>
        </div>
      </div>

      {/* ── Menu List ── */}
      <div className="space-y-1">
        {menuItems.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              className="flex w-full items-center gap-4 rounded-2xl bg-card p-4 transition-all active:scale-[0.98] active:bg-muted/50"
            >
              <Icon className="h-5 w-5 shrink-0 text-muted-foreground" strokeWidth={1.5} />
              <span className="flex-1 text-left text-[15px] font-semibold text-foreground font-display tracking-tight">
                {item.label}
              </span>
              <ChevronRight className="h-4 w-4 text-muted-foreground/50" />
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default AdminDashboard;
