import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/i18n/LanguageContext';
import BottomNav from '@/components/BottomNav';
import LanguageToggle from '@/components/LanguageToggle';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Settings, MapPin, LogOut } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const CustomerProfile = () => {
  const { profile, signOut } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const initials = `${(profile?.first_name?.[0] || '').toUpperCase()}${(profile?.last_name?.[0] || '').toUpperCase()}`;

  return (
    <div className="min-h-screen bg-background pb-24">
      <div className="px-5 pt-12">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-foreground">{t('profile')}</h1>
          <LanguageToggle />
        </div>

        <div className="flex flex-col items-center mb-8">
          <Avatar className="h-20 w-20 mb-3">
            <AvatarImage src={profile?.avatar_url || ''} />
            <AvatarFallback className="bg-primary/10 text-primary font-semibold text-2xl">{initials}</AvatarFallback>
          </Avatar>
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
          <Button variant="ghost" className="w-full justify-start gap-3 text-destructive hover:text-destructive" onClick={signOut}>
            <LogOut className="h-5 w-5" />
            {t('logout')}
          </Button>
        </div>
      </div>
      <BottomNav />
    </div>
  );
};

export default CustomerProfile;
