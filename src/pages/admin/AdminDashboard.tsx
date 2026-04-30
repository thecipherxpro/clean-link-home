import { useNavigate } from 'react-router-dom';
import { useLanguage } from '@/i18n/LanguageContext';
import { useAdminDashboard } from '@/hooks/use-queries';
import {
  Users, CalendarDays, ChevronRight, UserCheck, DollarSign,
  BarChart3, CreditCard, Tag,
} from 'lucide-react';

// # Migrated from useState+useEffect to useQuery for automatic caching
const AdminDashboard = () => {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const { data: stats = { users: 0, bookings: 0, providers: 0, revenue: 0 } } = useAdminDashboard();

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
    <div className="space-y-4">
      {/* ── Overview header ── */}
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
          Overview
        </h3>
      </div>

      {/* ── Native-style Stat Cards ── */}
      <div className="grid grid-cols-3 gap-2.5">
        {statItems.map((stat, i) => {
          const Icon = stat.icon;
          const tones = [
            'bg-primary/10 text-primary',
            'bg-blue-500/10 text-blue-600 dark:text-blue-400',
            'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
          ];
          return (
            <div
              key={i}
              className="relative rounded-2xl border border-border/60 bg-card p-3.5 overflow-hidden"
            >
              <span className={`mb-2.5 flex h-8 w-8 items-center justify-center rounded-xl ${tones[i]}`}>
                <Icon className="h-4 w-4" strokeWidth={2.25} />
              </span>
              <p className="text-[22px] font-bold font-display tracking-tight leading-none text-foreground">
                {stat.value}
              </p>
              <p className="mt-1 text-[10px] font-medium text-muted-foreground leading-tight">
                {stat.label}
              </p>
            </div>
          );
        })}
      </div>

      {/* ── Revenue Card (highlighted) ── */}
      <button
        onClick={() => navigate('/admin/analytics')}
        className="w-full rounded-2xl border border-border/60 bg-card p-4 text-left transition-all active:scale-[0.99]"
      >
        <div className="flex items-center gap-3">
          <span className="flex items-center justify-center w-11 h-11 rounded-2xl bg-emerald-500/10">
            <DollarSign className="h-5 w-5 text-emerald-600 dark:text-emerald-400" strokeWidth={2} />
          </span>
          <div className="flex-1 min-w-0">
            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Total Revenue</p>
            <p className="text-2xl font-bold text-foreground font-display tracking-tight leading-none mt-0.5">€{stats.revenue.toFixed(2)}</p>
          </div>
          <ChevronRight className="h-4 w-4 text-muted-foreground/50" />
        </div>
      </button>

      {/* ── Menu List ── */}
      <div className="rounded-2xl bg-card border border-border/60 overflow-hidden">
        {menuItems.map((item, idx) => {
          const Icon = item.icon;
          return (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              className={`flex w-full items-center gap-4 px-4 py-3.5 transition-colors active:bg-muted/60 ${idx !== menuItems.length - 1 ? 'border-b border-border/50' : ''}`}
            >
              <span className="flex items-center justify-center w-9 h-9 rounded-xl bg-muted/60">
                <Icon className="h-4 w-4 text-foreground/70" strokeWidth={1.75} />
              </span>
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
