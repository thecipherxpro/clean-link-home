import PortalHeader from '@/components/PortalHeader';
import BottomNav from '@/components/BottomNav';
import { Outlet, useLocation } from 'react-router-dom';
import { useLanguage } from '@/i18n/LanguageContext';

const titleMap: Record<string, string> = {
  '/admin': 'dashboard',
  '/admin/users': 'users',
  '/admin/pricing': 'pricing',
  '/admin/bookings': 'bookings',
  '/admin/analytics': 'analytics',
  '/admin/finance': 'finance',
  '/admin/profile': 'profile',
};

const AdminLayout = () => {
  const location = useLocation();
  const { t } = useLanguage();

  const titleKey = titleMap[location.pathname] || 'dashboard';
  const isHome = location.pathname === '/admin';

  return (
    <div className="min-h-[100dvh] flex flex-col bg-background">
      <PortalHeader title={t(titleKey as any)} showBack={!isHome} />
      <main className="flex-1 overflow-y-auto px-4 py-4 pb-nav">
        <Outlet />
      </main>
      <BottomNav />
    </div>
  );
};

export default AdminLayout;
