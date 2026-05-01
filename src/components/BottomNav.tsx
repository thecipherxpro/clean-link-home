import { useLocation, useNavigate } from 'react-router-dom';
import { useRef, useEffect, useState, useLayoutEffect } from 'react';
import { useLanguage } from '@/i18n/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';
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
  const itemRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [indicator, setIndicator] = useState<{ left: number; width: number } | null>(null);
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
  const activePath = items.find((i) => i.path === location.pathname)?.path;

  // Mount animation
  useEffect(() => {
    if (!navRef.current || hasAnimated.current) return;
    hasAnimated.current = true;
    gsap.fromTo(
      navRef.current,
      { y: 60, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.45, ease: 'power3.out', delay: 0.15 }
    );
  }, []);

  // Position the active pill indicator
  useLayoutEffect(() => {
    if (!activePath) {
      setIndicator(null);
      return;
    }
    const el = itemRefs.current[activePath];
    const parent = el?.parentElement;
    if (!el || !parent) return;
    const elRect = el.getBoundingClientRect();
    const parentRect = parent.getBoundingClientRect();
    setIndicator({
      left: elRect.left - parentRect.left,
      width: elRect.width,
    });
  }, [activePath, items.length, location.pathname]);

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
      className="fixed bottom-0 left-0 right-0 z-50 md:hidden px-2"
      style={{ opacity: 0 }}
      role="navigation"
      aria-label="Bottom navigation"
    >
      <div
        className="mx-auto max-w-md rounded-t-[24px] border-t border-border/50 bg-card/95 backdrop-blur-xl px-1.5 pt-1.5 shadow-[0_-6px_24px_rgba(15,23,42,0.10)]"
        style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 6px)' }}
      >
        <div className="relative flex items-center justify-between">
          {/* Sliding active indicator pill */}
          <AnimatePresence>
            {indicator && (
              <motion.div
                key="nav-indicator"
                initial={false}
                animate={{ left: indicator.left, width: indicator.width, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 380, damping: 32, mass: 0.7 }}
                className="absolute top-0 bottom-0 rounded-2xl bg-primary/10 pointer-events-none"
                aria-hidden
              />
            )}
          </AnimatePresence>

          {items.map((item) => {
            const isActive = location.pathname === item.path;
            const Icon = item.icon;
            return (
              <button
                key={item.path}
                ref={(el) => (itemRefs.current[item.path] = el)}
                onClick={() => handleNav(item.path)}
                aria-current={isActive ? 'page' : undefined}
                aria-label={item.label}
                className={cn(
                  'relative z-10 flex min-w-0 flex-1 flex-col items-center justify-center',
                  'gap-0.5 rounded-2xl px-1 py-1.5 transition-colors duration-200',
                  'active:scale-[0.92] touch-manipulation',
                  isActive ? 'text-primary' : 'text-foreground/60'
                )}
              >
                <motion.div
                  animate={{
                    y: isActive ? -1 : 0,
                    scale: isActive ? 1.08 : 1,
                  }}
                  transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                >
                  <Icon
                    size={22}
                    strokeWidth={isActive ? 2.5 : 2}
                    className="transition-all duration-200"
                  />
                </motion.div>
                <motion.span
                  animate={{ opacity: isActive ? 1 : 0.85 }}
                  className={cn(
                    'text-[10.5px] leading-none tracking-tight',
                    isActive ? 'font-semibold' : 'font-medium'
                  )}
                >
                  {item.label}
                </motion.span>
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
};

export default BottomNav;
