import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/i18n/LanguageContext';
import UserAvatar from '@/components/UserAvatar';
import { Shield, Mail, Globe, Phone } from 'lucide-react';

const AdminProfile = () => {
  const { user, profile } = useAuth();
  const { t, language } = useLanguage();

  return (
    <div className="px-1 pt-2">
      {/* Avatar & name */}
      <div className="flex flex-col items-center mb-8">
        <UserAvatar
          firstName={profile?.first_name}
          lastName={profile?.last_name}
          avatarUrl={profile?.avatar_url}
          size="lg"
          className="mb-3"
        />
        <h2 className="text-xl font-bold text-foreground">
          {profile?.first_name} {profile?.last_name}
        </h2>
        <div className="mt-1 flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1">
          <Shield className="h-3.5 w-3.5 text-primary" />
          <span className="text-xs font-semibold text-primary uppercase tracking-wide">
            {t('admin')}
          </span>
        </div>
      </div>

      {/* Info cards */}
      <div className="space-y-2">
        {user?.email && (
          <div className="flex items-center gap-3 rounded-xl border border-border bg-card p-4">
            <Mail className="h-5 w-5 text-muted-foreground" />
            <div className="min-w-0 flex-1">
              <p className="text-xs text-muted-foreground">{t('email')}</p>
              <p className="truncate text-sm font-medium text-foreground">{user.email}</p>
            </div>
          </div>
        )}

        {profile?.phone && (
          <div className="flex items-center gap-3 rounded-xl border border-border bg-card p-4">
            <Phone className="h-5 w-5 text-muted-foreground" />
            <div className="min-w-0 flex-1">
              <p className="text-xs text-muted-foreground">{t('phone')}</p>
              <p className="text-sm font-medium text-foreground">{profile.phone}</p>
            </div>
          </div>
        )}

        {profile?.country && (
          <div className="flex items-center gap-3 rounded-xl border border-border bg-card p-4">
            <Globe className="h-5 w-5 text-muted-foreground" />
            <div className="min-w-0 flex-1">
              <p className="text-xs text-muted-foreground">{t('country')}</p>
              <p className="text-sm font-medium text-foreground">
                {profile.country === 'PT' ? t('portugal') : t('canada')}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminProfile;
