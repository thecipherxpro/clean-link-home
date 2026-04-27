import { useLocation, useNavigate } from 'react-router-dom';
import { useRef, useEffect } from 'react';
import { useLanguage } from '@/i18n/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';
import gsap from 'gsap';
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
  const navRef = useRef<HTMLDivElement>(null);
  const hasAnimated = useRef(false);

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

  useEffect(() => {
    if (!navRef.current || hasAnimated.current) return;
    hasAnimated.current = true;
    gsap.fromTo(
      navRef.current,
      { y: 60, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.45, ease: 'power3.out', delay: 0.15 }
    );
  }, []);

  const handleNav = (path: string) => {
    if (navigator.vibrate) navigator.vibrate(8);
    if (location.pathname === path) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    navigate(path);
  };

  return (
    <nav
      ref={navRef}
      className="fixed bottom-0 left-0 right-0 z-50 safe-bottom"
      style={{ opacity: 0 }}
      role="navigation"
      aria-label="Bottom navigation"
    >
      {/* Flat, modern bar — hairline top border, frosted background */}
      <div className="border-t border-border/60 bg-card/95 backdrop-blur-xl">
        <div
          className={cn(
            'grid items-stretch px-1 pt-1.5 pb-1',
            role === 'admin' ? 'grid-cols-5' : 'grid-cols-4'
          )}
        >
          {items.map((item) => {
            const isActive = location.pathname === item.path;
            const Icon = item.icon;
            return (
              <button
                key={item.path}
                onClick={() => handleNav(item.path)}
                aria-current={isActive ? 'page' : undefined}
                className="group relative flex flex-col items-center justify-center gap-[3px] py-1.5 active:scale-[0.94] transition-transform"
              >
                {/* Active indicator pill */}
                <span
                  className={cn(
                    'flex h-7 min-w-[44px] items-center justify-center rounded-full px-3 transition-all duration-200',
                    isActive ? 'bg-primary/12' : 'bg-transparent'
                  )}
                >
                  <Icon
                    className={cn(
                      'h-[20px] w-[20px] transition-colors',
                      isActive ? 'text-primary' : 'text-muted-foreground'
                    )}
                    strokeWidth={isActive ? 2.2 : 1.8}
                  />
                </span>
                <span
                  className={cn(
                    'text-[10px] leading-none tracking-[-0.01em] transition-colors',
                    isActive ? 'text-primary font-semibold' : 'text-muted-foreground font-medium'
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
