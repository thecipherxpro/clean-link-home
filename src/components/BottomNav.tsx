import { useLocation, useNavigate } from 'react-router-dom';
import { useLanguage } from '@/i18n/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';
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
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-card/95 backdrop-blur-lg safe-bottom">
      <div className="pointer-events-none absolute bottom-full left-0 right-0 h-8 bg-gradient-to-t from-background to-transparent" />
      <div className="mx-auto flex max-w-md items-center justify-around px-1 py-1.5">
        {items.map((item) => {
          const isActive = location.pathname === item.path;
          const Icon = item.icon;
          return (
            <button
              key={item.path}
              onClick={() => handleNav(item.path)}
              className={cn(
                'flex flex-col items-center gap-0.5 py-1.5 text-[10px] font-bold transition-colors duration-200 min-w-[56px] relative',
                isActive ? 'text-foreground' : 'text-muted-foreground/50'
              )}
            >
              <div className="relative flex items-center justify-center h-8 w-14">
                <AnimatePresence>
                  {isActive && (
                    <motion.div
                      layoutId="nav-pill"
                      className="absolute inset-0 rounded-full bg-primary/10"
                      initial={{ scale: 0.8, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0.8, opacity: 0 }}
                      transition={{ type: 'spring', stiffness: 500, damping: 30, mass: 0.8 }}
                    />
                  )}
                </AnimatePresence>
                <Icon
                  className="h-[22px] w-[22px] relative z-10"
                  strokeWidth={isActive ? 2.5 : 1.7}
                />
              </div>
              <span className="leading-tight">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};

export default BottomNav;
