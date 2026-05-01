import { useLocation, useNavigate } from 'react-router-dom';
import { useRef, useEffect } from 'react';
import { useLanguage } from '@/i18n/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';
import gsap from 'gsap';
import {
  Home, Grid2X2, Bookmark, MessageCircle, User,
  LayoutDashboard, Briefcase, Wallet, CalendarDays,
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
    { icon: Home, label: t('home'), path: '/customer' },
    { icon: Grid2X2, label: t('book'), path: '/customer/book' },
    { icon: Bookmark, label: t('bookings'), path: '/customer/bookings' },
    { icon: MessageCircle, label: t('chat'), path: '/customer/chat' },
    { icon: User, label: t('profile'), path: '/customer/profile' },
  ];

  const providerItems: NavItem[] = [
    { icon: LayoutDashboard, label: t('dashboard'), path: '/provider' },
    { icon: Briefcase, label: t('jobs'), path: '/provider/jobs' },
    { icon: CalendarDays, label: t('bookings'), path: '/provider/bookings' },
    { icon: MessageCircle, label: t('chat'), path: '/provider/chat' },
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

  // Auto-reserve bottom space on every page that mounts BottomNav,
  // so content never hides behind the floating bar.
  useEffect(() => {
    document.body.setAttribute('data-has-bottom-nav', 'true');
    return () => {
      document.body.removeAttribute('data-has-bottom-nav');
    };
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
      className="fixed bottom-0 left-0 right-0 z-50 md:hidden"
      style={{ opacity: 0 }}
      role="navigation"
      aria-label="Bottom navigation"
    >
      <div
        className="mx-auto max-w-md rounded-t-[28px] border border-border/60 bg-card px-3 pt-3 shadow-[0_-8px_30px_rgba(15,23,42,0.12)]"
        style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 10px)' }}
      >
        <ul className="flex items-center justify-between" role="list">
          {items.map((item, idx) => {
            const isActive = location.pathname === item.path;
            const Icon = item.icon;

            const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
              const buttons = Array.from(
                e.currentTarget.parentElement?.parentElement?.querySelectorAll<HTMLButtonElement>(
                  'button[data-nav-item]'
                ) ?? []
              );
              if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
                e.preventDefault();
                buttons[(idx + 1) % buttons.length]?.focus();
              } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
                e.preventDefault();
                buttons[(idx - 1 + buttons.length) % buttons.length]?.focus();
              } else if (e.key === 'Home') {
                e.preventDefault();
                buttons[0]?.focus();
              } else if (e.key === 'End') {
                e.preventDefault();
                buttons[buttons.length - 1]?.focus();
              } else if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleNav(item.path);
              }
            };

            return (
              <li key={item.path} className="flex-1 min-w-0">
                <button
                  type="button"
                  data-nav-item
                  onClick={() => handleNav(item.path)}
                  onKeyDown={handleKeyDown}
                  aria-current={isActive ? 'page' : undefined}
                  aria-label={item.label}
                  tabIndex={isActive ? 0 : -1}
                  className={cn(
                    'flex w-full min-w-0 flex-col items-center justify-center gap-1',
                    'rounded-2xl px-2 py-1.5 transition-all duration-200 active:scale-[0.94]',
                    'outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-card',
                    isActive ? 'text-primary' : 'text-foreground hover:text-primary/80'
                  )}
                >
                  <Icon
                    size={24}
                    strokeWidth={isActive ? 2.5 : 2}
                    fill={isActive ? 'currentColor' : 'none'}
                    className="transition-all duration-200"
                    aria-hidden="true"
                    focusable="false"
                  />
                  <span
                    className={cn(
                      'text-xs leading-none tracking-tight',
                      isActive ? 'font-semibold' : 'font-medium'
                    )}
                  >
                    {item.label}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
};

export default BottomNav;
