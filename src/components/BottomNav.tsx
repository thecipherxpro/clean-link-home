import { useLocation, useNavigate } from 'react-router-dom';
import { useLanguage } from '@/i18n/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';
import {
  HomeIcon, BookIcon, CalendarIcon, ChatIcon, ProfileIcon,
  DashboardIcon, JobsIcon, WalletIcon, UsersIcon, PricingIcon, AnalyticsIcon
} from '@/components/icons/NavIcons';

const BottomNav = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { t } = useLanguage();
  const { role } = useAuth();

  const customerItems = [
    { icon: HomeIcon, label: t('home'), path: '/customer' },
    { icon: BookIcon, label: t('book'), path: '/customer/book' },
    { icon: CalendarIcon, label: t('bookings'), path: '/customer/bookings' },
    { icon: ChatIcon, label: t('chat'), path: '/customer/chat' },
    { icon: ProfileIcon, label: t('profile'), path: '/customer/profile' },
  ];

  const providerItems = [
    { icon: DashboardIcon, label: t('dashboard'), path: '/provider' },
    { icon: JobsIcon, label: t('jobs'), path: '/provider/jobs' },
    { icon: CalendarIcon, label: t('bookings'), path: '/provider/bookings' },
    { icon: WalletIcon, label: t('wallet'), path: '/provider/wallet' },
    { icon: ProfileIcon, label: t('profile'), path: '/provider/profile' },
  ];

  const adminItems = [
    { icon: DashboardIcon, label: t('dashboard'), path: '/admin' },
    { icon: UsersIcon, label: t('users'), path: '/admin/users' },
    { icon: PricingIcon, label: t('pricing'), path: '/admin/pricing' },
    { icon: CalendarIcon, label: t('bookings'), path: '/admin/bookings' },
    { icon: AnalyticsIcon, label: t('analytics'), path: '/admin/analytics' },
  ];

  const items = role === 'admin' ? adminItems : role === 'provider' ? providerItems : customerItems;

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-border bg-card/95 backdrop-blur-lg safe-bottom">
      <div className="mx-auto flex max-w-md items-center justify-around px-1 py-1.5">
        {items.map((item) => {
          const isActive = location.pathname === item.path;
          const IconComponent = item.icon;
          return (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              className={cn(
                'flex flex-col items-center gap-0.5 px-3 py-1.5 text-[10px] font-medium transition-all rounded-xl min-w-[56px]',
                isActive
                  ? 'text-primary'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <IconComponent filled={isActive} className="h-6 w-6" />
              <span className="leading-tight">{item.label}</span>
              {isActive && (
                <span className="h-1 w-1 rounded-full bg-primary mt-0.5" />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
};

export default BottomNav;
