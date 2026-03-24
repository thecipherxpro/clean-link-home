import { useNavigate } from 'react-router-dom';
import { useLanguage } from '@/i18n/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { useAdminDashboardStats } from '@/hooks/use-admin-stats';
import {
  IconTotalBookings, IconActiveNow,
} from '@/components/icons/DashboardIcons';
import {
  PurpleAdminUsers, PurpleAdminBookings, PurpleAdminPricing, PurpleAdminAnalytics, PurpleAdminFinance,
  IconRevenue, IconProviders,
} from '@/components/icons/AdminQuickIcons';
import { Image } from 'lucide-react';
import { cn } from '@/lib/utils';

const AdminDashboard = () => {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const { data: stats } = useAdminDashboardStats();
  const s = stats || { users: 0, bookings: 0, providers: 0, revenue: 0 };

  const statCards = [
    { icon: IconTotalBookings, value: s.users, label: t('users'), path: '/admin/users' },
    { icon: IconActiveNow, value: s.bookings, label: t('bookings'), path: '/admin/bookings' },
    { icon: IconProviders, value: s.providers, label: t('provider'), path: '/admin/users' },
    { icon: IconRevenue, value: `€${s.revenue.toFixed(2)}`, label: 'Revenue', path: '/admin/analytics' },
  ];

  const quickAccess = [
    { icon: PurpleAdminUsers, label: t('users'), path: '/admin/users' },
    { icon: PurpleAdminBookings, label: t('bookings'), path: '/admin/bookings' },
    { icon: PurpleAdminPricing, label: t('pricing'), path: '/admin/pricing' },
    { icon: PurpleAdminAnalytics, label: t('analytics'), path: '/admin/analytics' },
    { icon: PurpleAdminFinance, label: t('finance'), path: '/admin/finance' },
    { icon: ({ className }: { className?: string }) => (
      <div className={cn('flex items-center justify-center rounded-[14px]', className)} style={{ background: 'hsl(var(--purple-icon-bg) / 0.12)' }}>
        <Image className="h-6 w-6" style={{ color: 'hsl(var(--purple-icon))' }} />
      </div>
    ), label: 'Banners', path: '/admin/banners' },
  ];

  return (
    <div className="space-y-5">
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
