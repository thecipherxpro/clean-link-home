import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/i18n/LanguageContext';
import UserAvatar from '@/components/UserAvatar';
import { cn } from '@/lib/utils';

const roleColors: Record<string, string> = {
  customer: 'bg-primary text-primary-foreground',
  provider: 'bg-primary text-primary-foreground',
  admin: 'bg-destructive text-destructive-foreground',
};

const DashboardGreeting = ({ className }: { className?: string }) => {
  const { profile, role } = useAuth();
  const { t } = useLanguage();

  const fullName = `${profile?.first_name || ''} ${profile?.last_name || ''}`.trim();
  const roleLabel = role ? t(role as any) : '';
  const chipColor = roleColors[role || 'customer'] || roleColors.customer;

  return (
    <div className={cn('flex items-center justify-between px-5 py-4', className)}>
      <div className="min-w-0 flex-1">
        <p className="text-sm text-muted-foreground">{t('welcome' as any)},</p>
        <h1 className="text-2xl font-bold tracking-tight text-foreground truncate mt-0.5">
          {fullName}
        </h1>
        {roleLabel && (
          <span className={cn('mt-1.5 inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider', chipColor)}>
            {roleLabel}
          </span>
        )}
      </div>
      <UserAvatar
        firstName={profile?.first_name}
        lastName={profile?.last_name}
        avatarUrl={profile?.avatar_url}
        size="lg"
        className="ml-4 h-14 w-14 text-lg ring-2 ring-border"
      />
    </div>
  );
};

export default DashboardGreeting;
