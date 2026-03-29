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

  // GSAP entrance — slide up from bottom
  useEffect(() => {
    if (!navRef.current || hasAnimated.current) return;
    hasAnimated.current = true;
    gsap.fromTo(
      navRef.current,
      { y: 80, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.5, ease: 'power3.out', delay: 0.2 }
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
    <nav ref={navRef} className="fixed bottom-0 left-0 right-0 z-50 safe-bottom" style={{ opacity: 0 }}>
      {/* Outer neumorphic container — matches reference pill shape */}
      <div className="mx-3 mb-2 rounded-[28px] bg-card shadow-nav-outer border border-border/50">
        {/* Inner inset tray */}
        <div className="mx-1.5 my-1.5 rounded-[22px] shadow-nav-inset bg-background/60 px-2 py-2">
          <div
            className={cn('grid items-center', role === 'admin' ? 'grid-cols-5' : 'grid-cols-4')}
            role="navigation"
            aria-label="Bottom navigation"
          >
            {items.map((item) => {
              const isActive = location.pathname === item.path;
              const Icon = item.icon;
              return (
                <button
                  key={item.path}
                  onClick={() => handleNav(item.path)}
                  aria-current={isActive ? 'page' : undefined}
                  className="flex flex-col items-center justify-center gap-1 active:scale-[0.95] transition-transform"
                >
                  {/* Circle icon button — neumorphic raised or pressed */}
                  <span
                    className={cn(
                      'inline-flex h-[42px] w-[42px] items-center justify-center rounded-full border transition-shadow duration-200',
                      isActive
                        ? 'shadow-nav-circle-active bg-card border-border/60 text-foreground'
                        : 'shadow-nav-circle bg-card border-border/40 text-muted-foreground'
                    )}
                  >
                    <Icon
                      className="h-[18px] w-[18px]"
                      strokeWidth={isActive ? 2.3 : 1.8}
                      fill={isActive ? 'currentColor' : 'none'}
                      fillOpacity={isActive ? 0.12 : 0}
                    />
                  </span>
                  <span
                    className={cn(
                      'text-[9.5px] font-semibold leading-none tracking-[-0.03em]',
                      isActive ? 'text-foreground' : 'text-muted-foreground'
                    )}
                  >
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </nav>
  );
};

export default BottomNav;
