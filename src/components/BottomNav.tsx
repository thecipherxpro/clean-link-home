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
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    navigate(path);
  };

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 safe-bottom">
      {/* Embossed nav bar container */}
      <div className="mx-3 mb-2 rounded-[28px] bg-background shadow-emboss border border-border/20">
        <div className="flex items-center justify-around px-2 py-2">
          {items.map((item) => {
            const isActive = location.pathname === item.path;
            const Icon = item.icon;
            return (
              <button
                key={item.path}
                onClick={() => handleNav(item.path)}
                className="flex flex-col items-center justify-center gap-1 min-w-[48px]"
              >
                {/* Embossed circular icon button */}
                <span
                  className={cn(
                    'flex items-center justify-center w-11 h-11 rounded-full border border-border/30 transition-all duration-200',
                    isActive
                      ? 'shadow-emboss-pressed bg-muted/60 text-foreground'
                      : 'shadow-emboss-circle bg-background text-muted-foreground/60'
                  )}
                >
                  <Icon
                    className={cn('h-[20px] w-[20px] transition-all', isActive && 'scale-105')}
                    strokeWidth={isActive ? 2 : 1.5}
                  />
                </span>
                <span
                  className={cn(
                    'text-[9px] font-semibold leading-tight tracking-tight transition-colors',
                    isActive ? 'text-foreground' : 'text-muted-foreground/50'
                  )}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
};

export default BottomNav;
