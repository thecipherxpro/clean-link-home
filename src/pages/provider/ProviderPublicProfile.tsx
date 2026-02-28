import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useLanguage } from '@/i18n/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import UserAvatar from '@/components/UserAvatar';
import { ArrowLeft, MapPin, Car, Bus, Bike, Footprints, PawPrint, Briefcase, FileText } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';

interface ProviderProfileData {
  first_name: string;
  last_name: string;
  bio: string | null;
  avatar_url: string | null;
  country: string | null;
  phone: string | null;
  transport: string | null;
  ok_with_pets: boolean;
  years_experience: number | null;
}

const transportIcons: Record<string, React.ElementType> = {
  car: Car, bus: Bus, bicycle: Bike, walk: Footprints,
};

const ProviderPublicProfile = () => {
  const { t, language } = useLanguage();
  const { userId } = useParams();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<ProviderProfileData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      if (!userId) return;
      const { data } = await supabase
        .from('profiles')
        .select('first_name, last_name, bio, avatar_url, country, phone, transport, ok_with_pets, years_experience')
        .eq('user_id', userId)
        .single();
      setProfile(data as ProviderProfileData | null);
      setLoading(false);
    };
    load();
  }, [userId]);

  const TransportIcon = profile?.transport ? transportIcons[profile.transport] || Car : null;
  const transportLabel = profile?.transport
    ? language === 'pt'
      ? profile.transport === 'car' ? 'Carro' : profile.transport === 'bus' ? 'Autocarro' : profile.transport === 'bicycle' ? 'Bicicleta' : 'A pé'
      : profile.transport === 'car' ? 'Car' : profile.transport === 'bus' ? 'Bus' : profile.transport === 'bicycle' ? 'Bicycle' : 'Walk'
    : null;

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-lg">
          <div className="flex items-center gap-3 px-5 py-3">
            <button onClick={() => navigate(-1)} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-card">
              <ArrowLeft className="h-4 w-4 text-foreground" />
            </button>
            <Skeleton className="h-5 w-32" />
          </div>
        </header>
        <div className="px-5 pt-4 flex flex-col items-center gap-3">
          <Skeleton className="h-24 w-24 rounded-full" />
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-4 w-24" />
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-background">
        <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-lg">
          <div className="flex items-center gap-3 px-5 py-3">
            <button onClick={() => navigate(-1)} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-card">
              <ArrowLeft className="h-4 w-4 text-foreground" />
            </button>
            <h1 className="text-lg font-bold text-foreground">{t('view_profile')}</h1>
          </div>
        </header>
        <div className="px-5 pt-8 text-center">
          <p className="text-muted-foreground">{language === 'pt' ? 'Perfil não encontrado' : 'Profile not found'}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-12">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-lg">
        <div className="flex items-center gap-3 px-5 py-3">
          <button onClick={() => navigate(-1)} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-card transition-colors hover:bg-accent">
            <ArrowLeft className="h-4 w-4 text-foreground" />
          </button>
          <h1 className="text-lg font-bold text-foreground">{t('view_profile')}</h1>
        </div>
      </header>

      <div className="px-5 pt-2">
        {/* Avatar & name */}
        <div className="flex flex-col items-center mb-6">
          <UserAvatar
            firstName={profile.first_name}
            lastName={profile.last_name}
            avatarUrl={profile.avatar_url}
            size="lg"
            className="mb-3"
          />
          <h2 className="text-xl font-bold text-foreground">{profile.first_name} {profile.last_name}</h2>
          <p className="text-sm text-muted-foreground flex items-center gap-1 mt-1">
            <MapPin className="h-3.5 w-3.5" />
            {profile.country === 'PT' ? '🇵🇹 Portugal' : profile.country === 'CA' ? '🇨🇦 Canada' : '—'}
          </p>
        </div>

        {/* Quick stats */}
        <div className="grid grid-cols-3 gap-2 mb-5">
          {profile.years_experience != null && (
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
              {profile.ok_with_pets ? (language === 'pt' ? 'Sim' : 'Yes') : (language === 'pt' ? 'Não' : 'No')}
            </p>
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider">
              {language === 'pt' ? 'Animais' : 'Pets OK'}
            </p>
          </div>
        </div>

        {/* Bio */}
        {profile.bio && (
          <div className="rounded-2xl border border-border bg-card p-4">
            <div className="flex items-center gap-2 mb-2">
              <FileText className="h-4 w-4 text-muted-foreground" />
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                {language === 'pt' ? 'Sobre' : 'About'}
              </h3>
            </div>
            <p className="text-sm text-foreground leading-relaxed">{profile.bio}</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default ProviderPublicProfile;
