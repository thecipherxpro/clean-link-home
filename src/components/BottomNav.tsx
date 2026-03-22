import { useLocation, useNavigate } from 'react-router-dom';
import { useLanguage } from '@/i18n/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';
import {
  HomeIcon, BookIcon, CalendarIcon, ProfileIcon,
  DashboardIcon, JobsIcon, WalletIcon,
  UsersIcon, PricingIcon, AnalyticsIcon, FinanceIcon,
  ChatIcon,
} from '@/components/icons/NavIcons';

interface NavItem {
  icon: React.FC<{ filled?: boolean; className?: string }>;
  label: string;
  path: string;
}

const BottomNav = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { t } = useLanguage();
  const { role } = useAuth();

  const customerItems: NavItem[] = [
    { icon: HomeIcon, label: t('home'), path: '/customer' },
    { icon: CalendarIcon, label: t('bookings'), path: '/customer/bookings' },
    { icon: ChatIcon, label: t('chat'), path: '/customer/chat' },
    { icon: ProfileIcon, label: t('profile'), path: '/customer/profile' },
  ];

  const providerItems: NavItem[] = [
    { icon: DashboardIcon, label: t('dashboard'), path: '/provider' },
    { icon: JobsIcon, label: t('jobs'), path: '/provider/jobs' },
    { icon: ChatIcon, label: t('chat'), path: '/provider/chat' },
    { icon: CalendarIcon, label: t('bookings'), path: '/provider/bookings' },
    { icon: ProfileIcon, label: t('profile'), path: '/provider/profile' },
  ];

  const adminItems: NavItem[] = [
    { icon: DashboardIcon, label: t('dashboard'), path: '/admin' },
    { icon: UsersIcon, label: t('users'), path: '/admin/users' },
    { icon: CalendarIcon, label: t('bookings'), path: '/admin/bookings' },
    { icon: FinanceIcon, label: t('finance'), path: '/admin/finance' },
    { icon: AnalyticsIcon, label: t('analytics'), path: '/admin/analytics' },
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
                isActive ? 'text-[hsl(var(--purple-icon))]' : 'text-muted-foreground/60'
              )}
            >
              <span className={cn(
                'flex items-center justify-center rounded-full px-5 py-[5px] transition-all duration-200',
                isActive ? 'bg-[hsl(var(--purple-icon-bg)/0.12)]' : 'bg-transparent'
              )}>
                <Icon
                  filled={isActive}
                  className="h-[22px] w-[22px]"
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
