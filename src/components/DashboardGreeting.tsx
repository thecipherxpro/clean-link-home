import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/i18n/LanguageContext';
import UserAvatar from '@/components/UserAvatar';
import { cn } from '@/lib/utils';
import { User, Settings, MapPin, LogOut, Globe } from 'lucide-react';
import {
  MobileSheet,
  MobileSheetContent,
  MobileSheetHeader,
  MobileSheetTitle,
  MobileSheetBody,
} from '@/components/ui/mobile-sheet';
import { Separator } from '@/components/ui/separator';

const roleColors: Record<string, string> = {
  customer: 'bg-primary text-primary-foreground',
  provider: 'bg-primary text-primary-foreground',
  admin: 'bg-destructive text-destructive-foreground',
};

interface DashboardGreetingProps {
  className?: string;
  sticky?: boolean;
}

const DashboardGreeting = ({ className, sticky }: DashboardGreetingProps) => {
  const { profile, role, signOut } = useAuth();
  const { t, language, setLanguage } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const [sheetOpen, setSheetOpen] = useState(false);

  const fullName = `${profile?.first_name || ''} ${profile?.last_name || ''}`.trim();
  const roleLabel = role ? t(role as any) : '';
  const chipColor = roleColors[role || 'customer'] || roleColors.customer;

  const profilePath = role === 'admin' ? '/admin/profile' : role === 'provider' ? '/provider/profile' : '/customer/profile';
  const settingsPath = role === 'admin' ? '/admin/profile' : role === 'provider' ? '/provider/settings' : '/customer/settings';
  const addressesPath = role === 'customer' ? '/customer/addresses' : null;

  const menuItems = [
    { icon: User, label: t('profile'), path: profilePath },
    ...(role !== 'admin' ? [{ icon: Settings, label: t('settings'), path: settingsPath }] : []),
    ...(addressesPath ? [{ icon: MapPin, label: t('my_addresses'), path: addressesPath }] : []),
  ];

  return (
    <>
      <div
        className={cn(
          sticky && 'sticky top-0 z-50 bg-card',
          className
        )}
      >
        <div className="relative flex items-center justify-between border-b border-border/60 bg-card px-5 py-4">
          <div className="min-w-0 flex-1">
            <p className="text-sm text-muted-foreground">{t('welcome' as any)},</p>
            <h1 className="mt-0.5 truncate text-2xl font-bold tracking-tight text-foreground">
              {fullName}
            </h1>
            {roleLabel && (
              <span className={cn('mt-1.5 inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider', chipColor)}>
                {roleLabel}
              </span>
            )}
          </div>
          <button
            onClick={() => setSheetOpen(true)}
            className="ml-4 shrink-0 rounded-full ring-2 ring-border transition-all hover:ring-primary/30 active:scale-95"
          >
            <UserAvatar
              firstName={profile?.first_name}
              lastName={profile?.last_name}
              avatarUrl={profile?.avatar_url}
              size="lg"
              className="h-14 w-14 text-lg"
            />
          </button>
          {sticky && (
            <div
              className="pointer-events-none absolute inset-x-0 bottom-0 h-2 bg-gradient-to-b from-card from-50% to-transparent"
              aria-hidden="true"
            />
          )}
        </div>
      </div>

      <MobileSheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <MobileSheetContent>
          <MobileSheetHeader>
            <MobileSheetTitle className="sr-only">{t('profile')}</MobileSheetTitle>
          </MobileSheetHeader>
          <MobileSheetBody>
            <div className="flex items-center gap-3 pb-4">
              <UserAvatar
                firstName={profile?.first_name}
                lastName={profile?.last_name}
                avatarUrl={profile?.avatar_url}
                size="md"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-foreground">
                  {profile?.first_name} {profile?.last_name}
                </p>
                <p className="text-xs text-muted-foreground capitalize">{role || ''}</p>
              </div>
            </div>
            <Separator />
            <nav className="py-2 space-y-0.5">
              {menuItems.map((item) => (
                <button
                  key={item.path}
                  onClick={() => { setSheetOpen(false); navigate(item.path); }}
                  className={cn(
                    'flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition-colors hover:bg-accent',
                    location.pathname === item.path && 'bg-accent'
                  )}
                >
                  <item.icon className="h-5 w-5 text-muted-foreground" />
                  <span className="font-medium text-foreground">{item.label}</span>
                </button>
              ))}
              <button
                onClick={() => setLanguage(language === 'en' ? 'pt' : 'en')}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition-colors hover:bg-accent"
              >
                <Globe className="h-5 w-5 text-muted-foreground" />
                <span className="font-medium text-foreground">
                  {language === 'en' ? 'Português' : 'English'}
                </span>
                <span className="ml-auto text-xs text-muted-foreground uppercase">{language}</span>
              </button>
            </nav>
            <Separator />
            <button
              onClick={() => { setSheetOpen(false); signOut(); }}
              className="mt-2 flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition-colors hover:bg-destructive/10"
            >
              <LogOut className="h-5 w-5 text-destructive" />
              <span className="font-medium text-destructive">{t('logout')}</span>
            </button>
          </MobileSheetBody>
        </MobileSheetContent>
      </MobileSheet>
    </>
  );
};

export default DashboardGreeting;
