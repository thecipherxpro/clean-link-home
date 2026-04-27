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
      {/* ── Hero Stats Card ── */}
      <div className="rounded-3xl bg-foreground p-5 text-background">
        <p className="text-[11px] font-medium uppercase tracking-wider text-background/60 mb-3">
          Overview
        </p>
        <div className="grid grid-cols-3 gap-2">
          {statItems.map((stat, i) => {
            const Icon = stat.icon;
            return (
              <div key={i} className={`flex flex-col gap-1 ${i > 0 ? 'border-l border-background/10 pl-3' : ''}`}>
                <Icon className="h-4 w-4 text-background/50" strokeWidth={1.75} />
                <span className="text-[26px] font-bold font-display tracking-tight leading-none mt-1">{stat.value}</span>
                <span className="text-[10px] font-medium text-background/60 leading-tight">{stat.label}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Revenue Card ── */}
      <div className="rounded-2xl bg-card border border-border/60 p-5">
        <div className="flex items-center gap-3">
          <span className="flex items-center justify-center w-10 h-10 rounded-xl bg-muted/60">
            <DollarSign className="h-5 w-5 text-foreground/70" strokeWidth={1.75} />
          </span>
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
