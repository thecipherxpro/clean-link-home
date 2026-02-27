import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/i18n/LanguageContext';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

const WelcomeBanner = () => {
  const { profile } = useAuth();
  const { t } = useLanguage();

  const initials = `${(profile?.first_name?.[0] || '').toUpperCase()}${(profile?.last_name?.[0] || '').toUpperCase()}`;

  return (
    <div className="flex items-center gap-4 rounded-2xl bg-primary p-5 text-primary-foreground">
      <Avatar className="h-14 w-14 border-2 border-primary-foreground/30">
        <AvatarImage src={profile?.avatar_url || ''} />
        <AvatarFallback className="bg-primary-foreground/20 text-primary-foreground font-semibold text-lg">
          {initials || '?'}
        </AvatarFallback>
      </Avatar>
      <div>
        <p className="text-sm font-medium opacity-80">{t('welcome')}</p>
        <h2 className="text-xl font-bold">
          {profile?.first_name || ''} {profile?.last_name || ''}
        </h2>
      </div>
    </div>
  );
};

export default WelcomeBanner;
