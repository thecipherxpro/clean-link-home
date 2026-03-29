import { useLocation, useNavigate } from 'react-router-dom';
import { useLanguage } from '@/i18n/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';
import {
  House, CalendarPlus2, CalendarDays, UserRound,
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
    { icon: House, label: t('home'), path: '/customer' },
    { icon: CalendarPlus2, label: t('book'), path: '/customer/book' },
    { icon: CalendarDays, label: t('bookings'), path: '/customer/bookings' },
    { icon: UserRound, label: t('profile'), path: '/customer/profile' },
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
      <div className="mx-3 mb-2 rounded-[32px] border border-border bg-card px-3 py-[9px] shadow-[0_1px_2px_rgba(0,0,0,0.06),0_12px_24px_rgba(0,0,0,0.035),inset_0_1px_0_rgba(255,255,255,0.8)]">
        <div className="grid grid-cols-4 items-start" role="navigation" aria-label="Bottom navigation">
          {items.map((item) => {
            const isActive = location.pathname === item.path;
            const Icon = item.icon;
            return (
              <button
                key={item.path}
                onClick={() => handleNav(item.path)}
                aria-current={isActive ? 'page' : undefined}
                className="flex flex-col items-center justify-start active:scale-[0.97] transition-transform"
              >
                <span
                  className={cn(
                    'inline-flex h-[46px] w-[46px] items-center justify-center rounded-full border bg-[hsl(40_30%_95%)]',
                    'shadow-[0_1px_2px_rgba(0,0,0,0.07),0_8px_18px_rgba(0,0,0,0.03),inset_0_1px_0_rgba(255,255,255,0.78)]',
                    isActive
                      ? 'border-[hsl(40_12%_81%)] text-[#1f1f1f]'
                      : 'border-border text-muted-foreground'
                  )}
                >
                  <Icon
                    className="h-[19px] w-[19px]"
                    strokeWidth={2.1}
                  />
                </span>
                <span
                  className={cn(
                    'mt-[5px] text-[10px] font-medium leading-none tracking-[-0.04em]',
                    isActive ? 'text-[#1f1f1f]' : 'text-muted-foreground'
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
