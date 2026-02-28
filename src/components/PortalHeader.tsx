import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/i18n/LanguageContext';
import UserAvatar from '@/components/UserAvatar';
import { ArrowLeft, User, Settings, MapPin, LogOut, Globe } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  MobileSheet,
  MobileSheetContent,
  MobileSheetHeader,
  MobileSheetTitle,
  MobileSheetBody,
} from '@/components/ui/mobile-sheet';
import { Separator } from '@/components/ui/separator';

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
    if (onBack) {
      onBack();
    } else {
      navigate(-1);
    }
  };

  const isHome = location.pathname === '/customer' || location.pathname === '/provider' || location.pathname === '/admin';

  const profilePath = role === 'admin' ? '/admin/profile' : role === 'provider' ? '/provider/profile' : '/customer/profile';
  const settingsPath = role === 'admin' ? '/admin/profile' : role === 'provider' ? '/provider/settings' : '/customer/settings';
  const addressesPath = role === 'customer' ? '/customer/addresses' : null;

  const menuItems = [
    ...(role !== 'admin' ? [{ icon: User, label: t('profile'), path: profilePath }] : []),
    ...(role !== 'admin' ? [{ icon: Settings, label: t('settings'), path: settingsPath }] : []),
    ...(addressesPath ? [{ icon: MapPin, label: t('my_addresses'), path: addressesPath }] : []),
  ];

  return (
    <>
      <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-lg">
        <div className="flex items-center justify-between px-5 py-3">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            {showBack && !isHome ? (
              <button
                onClick={handleBack}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-card transition-colors hover:bg-accent"
              >
                <ArrowLeft className="h-4 w-4 text-foreground" />
              </button>
            ) : null}
            <h1 className="truncate text-lg font-bold text-foreground">{title}</h1>
          </div>

          <button
            onClick={() => setSheetOpen(true)}
            className="shrink-0 rounded-full ring-2 ring-transparent transition-all hover:ring-primary/30 active:scale-95"
          >
            <UserAvatar
              firstName={profile?.first_name}
              lastName={profile?.last_name}
              avatarUrl={profile?.avatar_url}
              size="sm"
            />
          </button>
        </div>
      </header>

      <MobileSheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <MobileSheetContent>
          <MobileSheetHeader>
            <MobileSheetTitle className="sr-only">{t('profile')}</MobileSheetTitle>
          </MobileSheetHeader>

          <MobileSheetBody>
            {/* User info */}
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

            {/* Menu items */}
            <nav className="py-2 space-y-0.5">
              {menuItems.map((item) => (
                <button
                  key={item.path}
                  onClick={() => {
                    setSheetOpen(false);
                    navigate(item.path);
                  }}
                  className={cn(
                    'flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition-colors hover:bg-accent',
                    location.pathname === item.path && 'bg-accent'
                  )}
                >
                  <item.icon className="h-5 w-5 text-muted-foreground" />
                  <span className="font-medium text-foreground">{item.label}</span>
                </button>
              ))}

              {/* Language toggle */}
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

            {/* Logout */}
            <button
              onClick={() => {
                setSheetOpen(false);
                signOut();
              }}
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

export default PortalHeader;
