import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/i18n/LanguageContext';
import UserAvatar from '@/components/UserAvatar';
import { cn } from '@/lib/utils';
import { Search, Bell, Menu, User, Settings, MapPin, LogOut, Globe } from 'lucide-react';
import {
  MobileSheet,
  MobileSheetContent,
  MobileSheetHeader,
  MobileSheetTitle,
  MobileSheetBody,
} from '@/components/ui/mobile-sheet';
import { Separator } from '@/components/ui/separator';

function getGreeting(t: (key: any) => string): string {
  const h = new Date().getHours();
  if (h < 12) return t('good_morning');
  if (h < 18) return t('good_afternoon');
  return t('good_evening');
}

const DashboardGreeting = () => {
  const { profile, role, signOut } = useAuth();
  const { t, language, setLanguage } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const [sheetOpen, setSheetOpen] = useState(false);

  const fullName = `${profile?.first_name || ''} ${profile?.last_name || ''}`.trim().toUpperCase();
  const greeting = getGreeting(t);

  const profilePath = role === 'admin' ? '/admin/profile' : role === 'provider' ? '/provider/profile' : '/customer/profile';
  const settingsPath = role === 'admin' ? '/admin/profile' : role === 'provider' ? '/provider/settings' : '/customer/settings';
  const addressesPath = role === 'customer' ? '/customer/addresses' : null;

  const menuItems = [
    { icon: User, label: t('profile'), path: profilePath },
    ...(role !== 'admin' ? [{ icon: Settings, label: t('settings'), path: settingsPath }] : []),
    ...(addressesPath ? [{ icon: MapPin, label: t('my_addresses'), path: addressesPath }] : []),
  ];

  const haptic = () => { if (navigator.vibrate) navigator.vibrate(8); };

  return (
    <>
      <header className="sticky top-0 z-50 safe-top bg-background">
        <div className="flex items-center gap-3 px-5 pt-6 pb-4">
          {/* Avatar */}
          <button
            onClick={() => { haptic(); setSheetOpen(true); }}
            className="shrink-0 rounded-full ring-[2.5px] ring-muted transition-all active:scale-95"
          >
            <UserAvatar
              firstName={profile?.first_name}
              lastName={profile?.last_name}
              avatarUrl={profile?.avatar_url}
              size="lg"
              className="h-[52px] w-[52px] text-base"
            />
          </button>

          {/* Greeting + Name */}
          <div className="min-w-0 flex-1">
            <p className="text-sm text-muted-foreground font-medium">{greeting}</p>
            <h1 className="truncate text-[17px] font-extrabold tracking-tight text-foreground leading-tight">
              {fullName}
            </h1>
          </div>

          {/* Action Icons */}
          <div className="flex items-center gap-1">
            <button
              className="flex h-10 w-10 items-center justify-center rounded-full transition-colors active:bg-accent active:scale-95"
              aria-label={t('search')}
            >
              <Search className="h-[22px] w-[22px] text-foreground" strokeWidth={2.2} />
            </button>
            <button
              className="flex h-10 w-10 items-center justify-center rounded-full transition-colors active:bg-accent active:scale-95"
              aria-label={t('notifications')}
            >
              <Bell className="h-[22px] w-[22px] text-foreground" strokeWidth={2.2} />
            </button>
            <button
              onClick={() => { haptic(); setSheetOpen(true); }}
              className="flex h-10 w-10 items-center justify-center rounded-full transition-colors active:bg-accent active:scale-95"
              aria-label={t('settings')}
            >
              <Menu className="h-[22px] w-[22px] text-foreground" strokeWidth={2.2} />
            </button>
          </div>
        </div>
      </header>

      {/* Profile Sheet */}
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
