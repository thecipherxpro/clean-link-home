import { useLocation, useNavigate } from 'react-router-dom';
import { useLanguage } from '@/i18n/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';
import {
  Home, CalendarPlus, CalendarDays, User,
  LayoutDashboard, Briefcase, Wallet,
  Users, CreditCard, BarChart3,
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
    { icon: CalendarDays, label: t('bookings'), path: '/admin/bookings' },
    { icon: CreditCard, label: t('finance'), path: '/admin/finance' },
    { icon: BarChart3, label: t('analytics'), path: '/admin/analytics' },
  ];

  const items = role === 'admin' ? adminItems : role === 'provider' ? providerItems : customerItems;

  const handleNav = (path: string) => {
    if (navigator.vibrate) navigator.vibrate(8);
    if (location.pathname === path) {
      // Scroll to top on re-tap
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    navigate(path);
  };

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-card/95 backdrop-blur-lg border-t border-border/30 safe-bottom">
      <div className="mx-auto flex max-w-md items-center justify-around px-1 pt-1.5 pb-1">
        {items.map((item) => {
          const isActive = location.pathname === item.path;
          const Icon = item.icon;
          return (
            <button
              key={item.path}
              onClick={() => handleNav(item.path)}
              className={cn(
                'flex flex-col items-center justify-center gap-0.5 min-w-[52px] min-h-[44px] py-0.5 text-[10px] font-semibold transition-colors duration-150',
                isActive ? 'text-foreground' : 'text-muted-foreground/50'
              )}
            >
              <span className={cn(
                'flex items-center justify-center rounded-2xl px-4 py-[5px] transition-all duration-200',
                isActive ? 'bg-foreground/10' : 'bg-transparent'
              )}>
                <Icon
                  className={cn('h-[21px] w-[21px] transition-all', isActive && 'scale-105')}
                  strokeWidth={isActive ? 2.2 : 1.5}
                />
              </span>
              <span className="leading-tight tracking-tight">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};

export default BottomNav;
