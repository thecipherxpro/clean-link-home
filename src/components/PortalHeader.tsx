import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/i18n/LanguageContext';
import UserAvatar from '@/components/UserAvatar';
import { SearchIcon, BellIcon, MenuIcon, BackIcon } from '@/components/icons/NavIcons';
import { User, Settings, MapPin, LogOut, Globe, HelpCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  MobileSheet,
  MobileSheetContent,
  MobileSheetHeader,
  MobileSheetTitle,
  MobileSheetBody,
} from '@/components/ui/mobile-sheet';
import { Separator } from '@/components/ui/separator';

import type { TranslateFn, ProfileSummary, ProfileMenuItem, LanguageCode } from '@/lib/booking-types';
import type { NavigateFunction, Location } from 'react-router-dom';

function getGreeting(t: TranslateFn): string {
  const h = new Date().getHours();
  if (h < 12) return t('good_morning');
  if (h < 18) return t('good_afternoon');
  return t('good_evening');
}

interface PortalHeaderProps {
  title: string;
  showBack?: boolean;
  onBack?: () => void;
}

const PortalHeader = ({ title, showBack = false, onBack }: PortalHeaderProps) => {
  const { profile, role, signOut } = useAuth();
  const { t, language, setLanguage } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const [sheetOpen, setSheetOpen] = useState(false);

  const handleBack = () => {
    if (onBack) onBack();
    else navigate(-1);
  };

  const isHome = location.pathname === '/customer' || location.pathname === '/provider' || location.pathname === '/admin';

  const profilePath = role === 'admin' ? '/admin/profile' : role === 'provider' ? '/provider/profile' : '/customer/profile';
  const settingsPath = role === 'admin' ? '/admin/profile' : role === 'provider' ? '/provider/settings' : '/customer/settings';
  const addressesPath = role === 'customer' ? '/customer/addresses' : null;
  const helpPath = role === 'provider' ? '/provider/help' : role === 'customer' ? '/customer/help' : null;

  const menuItems = [
    { icon: User, label: t('profile'), path: profilePath },
    ...(role !== 'admin' ? [{ icon: Settings, label: t('settings'), path: settingsPath }] : []),
    ...(addressesPath ? [{ icon: MapPin, label: t('my_addresses'), path: addressesPath }] : []),
    ...(helpPath ? [{ icon: HelpCircle, label: language === 'pt' ? 'Ajuda' : 'Help', path: helpPath }] : []),
  ];

  const haptic = () => { if (navigator.vibrate) navigator.vibrate(8); };
  const firstName = (profile?.first_name || '').toUpperCase();
  const greeting = getGreeting(t);

  if (isHome) {
    return (
      <>
        <header className="sticky top-0 z-50 safe-top bg-background">
          <div className="flex items-center gap-3 px-5 pt-6 pb-4">
            <button
              onClick={() => { haptic(); setSheetOpen(true); }}
              className="shrink-0 rounded-full ring-[1.5px] ring-border transition-all active:scale-95"
            >
              <UserAvatar
                firstName={profile?.first_name}
                lastName={profile?.last_name}
                avatarUrl={profile?.avatar_url}
                size="lg"
                className="h-[48px] w-[48px] text-base"
              />
            </button>
            <div className="min-w-0 flex-1">
              <p className="text-sm text-muted-foreground font-medium">{greeting}</p>
              <h1 className="truncate text-[17px] font-bold tracking-tight text-foreground leading-tight">
                {firstName}
              </h1>
            </div>
            <div className="flex items-center gap-0.5">
              <button className="flex h-10 w-10 items-center justify-center rounded-full transition-colors active:bg-accent/60 active:scale-95 text-[hsl(var(--purple-icon))]" aria-label={t('search')}>
                <SearchIcon className="h-[21px] w-[21px]" />
              </button>
              <button className="flex h-10 w-10 items-center justify-center rounded-full transition-colors active:bg-accent/60 active:scale-95 text-[hsl(var(--purple-icon))]" aria-label={t('notifications')}>
                <BellIcon className="h-[21px] w-[21px]" />
              </button>
              <button onClick={() => { haptic(); setSheetOpen(true); }} className="flex h-10 w-10 items-center justify-center rounded-full transition-colors active:bg-accent/60 active:scale-95 text-[hsl(var(--purple-icon))]" aria-label={t('settings')}>
                <MenuIcon className="h-[21px] w-[21px]" />
              </button>
            </div>
          </div>
        </header>
        <ProfileSheet
          sheetOpen={sheetOpen} setSheetOpen={setSheetOpen}
          profile={profile} role={role} signOut={signOut}
          menuItems={menuItems} t={t} language={language} setLanguage={setLanguage}
          navigate={navigate} location={location}
        />
      </>
    );
  }

  return (
    <>
      <header className="sticky top-0 z-40 safe-top bg-background/95 backdrop-blur-xl border-b border-border/50">
        <div className="flex items-center justify-between px-4 h-14">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            {showBack && (
              <button
                onClick={() => { haptic(); handleBack(); }}
                className="-ml-2 flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-colors active:bg-muted active:scale-95 text-foreground"
                aria-label="Back"
              >
                <BackIcon className="w-[22px] h-[22px]" />
              </button>
            )}
            <h1 className="truncate text-[17px] font-semibold tracking-[-0.01em] text-foreground">{title}</h1>
          </div>
          <div className="flex items-center gap-0.5 -mr-1">
            <button
              className="flex h-10 w-10 items-center justify-center rounded-full transition-colors active:bg-muted active:scale-95 text-foreground"
              aria-label={t('notifications')}
            >
              <BellIcon className="h-[20px] w-[20px]" />
            </button>
            <button
              onClick={() => { haptic(); setSheetOpen(true); }}
              className="flex h-10 w-10 items-center justify-center rounded-full transition-colors active:bg-muted active:scale-95 text-foreground"
              aria-label={t('settings')}
            >
              <MenuIcon className="h-[20px] w-[20px]" />
            </button>
          </div>
        </div>
      </header>
      <ProfileSheet
        sheetOpen={sheetOpen} setSheetOpen={setSheetOpen}
        profile={profile} role={role} signOut={signOut}
        menuItems={menuItems} t={t} language={language} setLanguage={setLanguage}
        navigate={navigate} location={location}
      />
    </>
  );
};

/* Shared profile sheet */
interface ProfileSheetProps {
  sheetOpen: boolean;
  setSheetOpen: (v: boolean) => void;
  profile: ProfileSummary | null;
  role: string | null;
  signOut: () => void;
  menuItems: ProfileMenuItem[];
  t: TranslateFn;
  language: string;
  setLanguage: (l: LanguageCode) => void;
  navigate: NavigateFunction;
  location: Location;
}

const ProfileSheet = ({ sheetOpen, setSheetOpen, profile, role, signOut, menuItems, t, language, setLanguage, navigate, location }: ProfileSheetProps) => (
  <MobileSheet open={sheetOpen} onOpenChange={setSheetOpen}>
    <MobileSheetContent>
      <MobileSheetHeader>
        <MobileSheetTitle className="sr-only">{t('profile')}</MobileSheetTitle>
      </MobileSheetHeader>
      <MobileSheetBody>
        <div className="flex items-center gap-3 pb-4">
          <UserAvatar firstName={profile?.first_name} lastName={profile?.last_name} avatarUrl={profile?.avatar_url} size="md" />
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold text-foreground">{profile?.first_name} {profile?.last_name}</p>
            <p className="text-xs text-muted-foreground capitalize">{role || ''}</p>
          </div>
        </div>
        <Separator />
        <nav className="py-2 space-y-0.5">
          {menuItems.map((item) => (
            <button
              key={item.path}
              onClick={() => { setSheetOpen(false); navigate(item.path); }}
              className={cn('flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition-colors hover:bg-accent', location.pathname === item.path && 'bg-accent')}
            >
              <item.icon className="h-5 w-5 text-[hsl(var(--purple-icon))]" />
              <span className="font-medium text-foreground">{item.label}</span>
            </button>
          ))}
          <button onClick={() => setLanguage(language === 'en' ? 'pt' : 'en')} className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition-colors hover:bg-accent">
            <Globe className="h-5 w-5 text-[hsl(var(--purple-icon))]" />
            <span className="font-medium text-foreground">{language === 'en' ? 'Português' : 'English'}</span>
            <span className="ml-auto text-xs text-muted-foreground uppercase">{language}</span>
          </button>
        </nav>
        <Separator />
        <button onClick={() => { setSheetOpen(false); signOut(); }} className="mt-2 flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition-colors hover:bg-destructive/10">
          <LogOut className="h-5 w-5 text-destructive" />
          <span className="font-medium text-destructive">{t('logout')}</span>
        </button>
      </MobileSheetBody>
    </MobileSheetContent>
  </MobileSheet>
);

export default PortalHeader;
