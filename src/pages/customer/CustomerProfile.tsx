import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/i18n/LanguageContext';
import PortalHeader from '@/components/PortalHeader';
import BottomNav from '@/components/BottomNav';
import UserAvatar from '@/components/UserAvatar';
import { Settings, MapPin } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const CustomerProfile = () => {
  const { profile } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background pb-24">
      <PortalHeader title={t('profile')} showBack />
      <div className="px-5 pt-2">
        <div className="flex flex-col items-center mb-8">
          <UserAvatar firstName={profile?.first_name} lastName={profile?.last_name} avatarUrl={profile?.avatar_url} size="lg" className="mb-3" />
          <h2 className="text-xl font-bold text-foreground">{profile?.first_name} {profile?.last_name}</h2>
          <p className="text-sm text-muted-foreground">{t('customer')}</p>
        </div>

        <div className="space-y-2">
          <button
            onClick={() => navigate('/customer/settings')}
            className="flex w-full items-center gap-3 rounded-xl border border-border bg-card p-4 text-left hover:bg-accent"
          >
            <Settings className="h-5 w-5 text-muted-foreground" />
            <span className="font-medium text-foreground">{t('settings')}</span>
          </button>
          <button
            onClick={() => navigate('/customer/addresses')}
            className="flex w-full items-center gap-3 rounded-xl border border-border bg-card p-4 text-left hover:bg-accent"
          >
            <MapPin className="h-5 w-5 text-muted-foreground" />
            <span className="font-medium text-foreground">{t('my_addresses')}</span>
          </button>
        </div>
      </div>
      <BottomNav />
    </div>
  );
};

export default CustomerProfile;
