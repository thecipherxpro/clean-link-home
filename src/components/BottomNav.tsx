import { useLocation, useNavigate } from 'react-router-dom';
import { useLanguage } from '@/i18n/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';
import {
  Home, CalendarPlus, CalendarDays, User,
  LayoutDashboard, Briefcase, Wallet, Users, Tags, BarChart3,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

interface NavItem {
  icon: LucideIcon;
  label: string;
  path: string;
}

const BottomNav = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { t } = useLanguage();
  const { role } = useAuth();

  const customerItems: NavItem[] = [
    { icon: Home, label: t('home'), path: '/customer' },
    { icon: CalendarPlus, label: t('book'), path: '/customer/book' },
    { icon: CalendarDays, label: t('bookings'), path: '/customer/bookings' },
    { icon: User, label: t('profile'), path: '/customer/profile' },
  ];

  const providerItems: NavItem[] = [
    { icon: LayoutDashboard, label: t('dashboard'), path: '/provider' },
    { icon: Briefcase, label: t('jobs'), path: '/provider/jobs' },
    { icon: CalendarDays, label: t('bookings'), path: '/provider/bookings' },
    { icon: Wallet, label: t('wallet'), path: '/provider/wallet' },
  ];

  const adminItems: NavItem[] = [
    { icon: LayoutDashboard, label: t('dashboard'), path: '/admin' },
    { icon: Users, label: t('users'), path: '/admin/users' },
    { icon: Tags, label: t('pricing'), path: '/admin/pricing' },
    { icon: CalendarDays, label: t('bookings'), path: '/admin/bookings' },
    { icon: BarChart3, label: t('analytics'), path: '/admin/analytics' },
  ];

  const items = role === 'admin' ? adminItems : role === 'provider' ? providerItems : customerItems;

  const handleNav = (path: string) => {
    if (navigator.vibrate) navigator.vibrate(8);
    navigate(path);
  };

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-card border-t border-border/40 safe-bottom">
      <div className="mx-auto flex max-w-md items-center justify-around px-1 pt-1.5 pb-1">
        {items.map((item) => {
          const isActive = location.pathname === item.path;
          const Icon = item.icon;
          return (
            <button
              key={item.path}
              onClick={() => handleNav(item.path)}
              className={cn(
                'flex flex-col items-center justify-center gap-0.5 min-w-[56px] min-h-[44px] py-0.5 text-[11px] font-medium transition-colors duration-150',
                isActive ? 'text-primary' : 'text-muted-foreground/60'
              )}
            >
              {/* Material You pill indicator behind icon */}
              <span className={cn(
                'flex items-center justify-center rounded-full px-5 py-[5px] transition-all duration-200',
                isActive ? 'bg-primary/12' : 'bg-transparent'
              )}>
                <Icon
                  className="h-[22px] w-[22px]"
                  strokeWidth={isActive ? 2.2 : 1.6}
                />
              </span>
              <span className="leading-tight">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};

export default BottomNav;
