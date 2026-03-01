import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/i18n/LanguageContext';
import UserAvatar from '@/components/UserAvatar';
import { cn } from '@/lib/utils';

const roleColors: Record<string, string> = {
  customer: 'bg-primary/10 text-primary',
  provider: 'bg-chart-2/10 text-chart-2',
  admin: 'bg-destructive/10 text-destructive',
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
        <h1 className="text-2xl font-bold tracking-tight text-foreground truncate">
          {t('welcome' as any)}, {profile?.first_name || ''}
        </h1>
        <div className="mt-1.5 flex items-center gap-2">
          <span className="text-sm text-muted-foreground truncate">{fullName}</span>
          {roleLabel && (
            <span className={cn('inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider', chipColor)}>
              {roleLabel}
            </span>
          )}
        </div>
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
