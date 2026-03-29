import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/i18n/LanguageContext';
import { useProviderRating } from '@/hooks/use-provider-rating';
import PortalHeader from '@/components/PortalHeader';
import BottomNav from '@/components/BottomNav';
import UserAvatar from '@/components/UserAvatar';
import StarRating from '@/components/StarRating';
import { Settings, Car, Bus, Bike, Footprints, PawPrint, Briefcase, FileText, Wallet, Star } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const transportIcons: Record<string, React.ElementType> = {
  car: Car, bus: Bus, bicycle: Bike, walk: Footprints,
};

const ProviderProfile = () => {
  const { profile, user } = useAuth();
  const { t, language } = useLanguage();
  const navigate = useNavigate();
  const { avgRating, reviewCount } = useProviderRating(user?.id);

  const TransportIcon = profile?.transport ? transportIcons[profile.transport] || Car : null;
  const transportLabel = profile?.transport
    ? language === 'pt'
      ? profile.transport === 'car' ? 'Carro' : profile.transport === 'bus' ? 'Autocarro' : profile.transport === 'bicycle' ? 'Bicicleta' : 'A pé'
      : profile.transport === 'car' ? 'Car' : profile.transport === 'bus' ? 'Bus' : profile.transport === 'bicycle' ? 'Bicycle' : 'Walk'
    : null;

  return (
    <div className="min-h-[100dvh] pb-nav bg-background">
      <PortalHeader title={t('profile')} showBack />
      <div className="px-5 pt-2">
        {/* Avatar & name */}
        <div className="flex flex-col items-center mb-6">
          <UserAvatar firstName={profile?.first_name} lastName={profile?.last_name} avatarUrl={profile?.avatar_url} size="lg" className="mb-3" />
          <h2 className="text-xl font-bold text-foreground">{profile?.first_name} {profile?.last_name}</h2>
          <p className="text-sm text-muted-foreground">{t('provider')}</p>
          {reviewCount > 0 && (
            <div className="flex items-center gap-1.5 mt-1">
              <StarRating rating={avgRating} size="sm" />
              <span className="text-sm font-medium text-foreground">{avgRating}</span>
              <span className="text-xs text-muted-foreground">({reviewCount})</span>
            </div>
          )}
        </div>

        {/* Quick stats */}
        <div className="grid grid-cols-3 gap-2 mb-5">
          {/* Rating stat */}
          <div className="rounded-2xl border border-border bg-card p-3 text-center">
            <Star className="h-5 w-5 mx-auto mb-1 fill-amber-400 text-amber-400" />
            <p className="text-lg font-bold text-foreground">{reviewCount > 0 ? avgRating : '—'}</p>
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider">
              {language === 'pt' ? 'Avaliação' : 'Rating'}
            </p>
          </div>
          {profile?.years_experience != null && (
            <div className="rounded-2xl border border-border bg-card p-3 text-center">
              <Briefcase className="h-5 w-5 mx-auto mb-1 text-primary" />
              <p className="text-lg font-bold text-foreground">{profile.years_experience}+</p>
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider">
                {language === 'pt' ? 'Anos exp.' : 'Yrs exp.'}
              </p>
            </div>
          )}
          {TransportIcon && (
            <div className="rounded-2xl border border-border bg-card p-3 text-center">
              <TransportIcon className="h-5 w-5 mx-auto mb-1 text-primary" />
              <p className="text-sm font-bold text-foreground">{transportLabel}</p>
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider">
                {language === 'pt' ? 'Transporte' : 'Transport'}
              </p>
            </div>
          )}
          <div className="rounded-2xl border border-border bg-card p-3 text-center">
            <PawPrint className="h-5 w-5 mx-auto mb-1 text-primary" />
            <p className="text-sm font-bold text-foreground">
              {profile?.ok_with_pets ? (language === 'pt' ? 'Sim' : 'Yes') : (language === 'pt' ? 'Não' : 'No')}
            </p>
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider">
              {language === 'pt' ? 'Animais' : 'Pets OK'}
            </p>
          </div>
        </div>

        {/* Bio */}
        {profile?.bio && (
          <div className="rounded-2xl border border-border bg-card p-4 mb-5">
            <div className="flex items-center gap-2 mb-2">
              <FileText className="h-4 w-4 text-muted-foreground" />
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                {language === 'pt' ? 'Sobre' : 'About'}
              </h3>
            </div>
            <p className="text-sm text-foreground leading-relaxed">{profile.bio}</p>
          </div>
        )}

        {/* Menu */}
        <div className="space-y-2">
          <button
            onClick={() => navigate('/provider/wallet')}
            className="flex w-full items-center gap-3 rounded-xl border border-border bg-card p-4 text-left hover:bg-accent transition-colors"
          >
            <Wallet className="h-5 w-5 text-muted-foreground" />
            <span className="font-medium text-foreground">{t('wallet')}</span>
          </button>
          <button
            onClick={() => navigate('/provider/settings')}
            className="flex w-full items-center gap-3 rounded-xl border border-border bg-card p-4 text-left hover:bg-accent transition-colors"
          >
            <Settings className="h-5 w-5 text-muted-foreground" />
            <span className="font-medium text-foreground">{t('settings')}</span>
          </button>
        </div>
      </div>
      <BottomNav />
    </div>
  );
};

export default ProviderProfile;
