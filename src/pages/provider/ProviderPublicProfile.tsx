import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useLanguage } from '@/i18n/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ArrowLeft, MapPin, Car, Bus, Bike, Footprints, PawPrint, Briefcase } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

interface ProviderProfile {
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
  const [profile, setProfile] = useState<ProviderProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      if (!userId) return;
      const { data } = await supabase
        .from('profiles')
        .select('first_name, last_name, bio, avatar_url, country, phone, transport, ok_with_pets, years_experience')
        .eq('user_id', userId)
        .single();
      setProfile(data as ProviderProfile | null);
      setLoading(false);
    };
    load();
  }, [userId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="h-12 w-12 rounded-full bg-muted animate-pulse" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-background px-5 pt-12">
        <p className="text-muted-foreground">Profile not found</p>
      </div>
    );
  }

  const initials = `${(profile.first_name[0] || '').toUpperCase()}${(profile.last_name[0] || '').toUpperCase()}`;
  const TransportIcon = profile.transport ? transportIcons[profile.transport] || Car : null;

  const transportLabel = profile.transport
    ? language === 'pt'
      ? profile.transport === 'car' ? 'Carro' : profile.transport === 'bus' ? 'Autocarro' : profile.transport === 'bicycle' ? 'Bicicleta' : 'A pé'
      : profile.transport === 'car' ? 'Car' : profile.transport === 'bus' ? 'Bus' : profile.transport === 'bicycle' ? 'Bicycle' : 'Walk'
    : null;

  return (
    <div className="min-h-screen bg-background">
      <div className="px-5 pt-12 pb-8">
        <div className="flex items-center gap-3 mb-8">
          <button onClick={() => navigate(-1)} className="flex h-9 w-9 items-center justify-center rounded-xl bg-card border border-border">
            <ArrowLeft className="h-4 w-4" />
          </button>
          <h1 className="text-xl font-bold text-foreground">{t('view_profile')}</h1>
        </div>

        <div className="flex flex-col items-center mb-6">
          <Avatar className="h-24 w-24 mb-4">
            <AvatarImage src={profile.avatar_url || ''} />
            <AvatarFallback className="bg-primary/10 text-primary font-bold text-3xl">{initials}</AvatarFallback>
          </Avatar>
          <h2 className="text-2xl font-bold text-foreground">{profile.first_name} {profile.last_name}</h2>
          <p className="text-sm text-muted-foreground flex items-center gap-1 mt-1">
            <MapPin className="h-3.5 w-3.5" />
            {profile.country === 'PT' ? '🇵🇹 Portugal' : profile.country === 'CA' ? '🇨🇦 Canada' : '—'}
          </p>
        </div>

        {/* Quick stats */}
        <div className="grid grid-cols-3 gap-2 mb-4">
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

        {profile.bio && (
          <div className="rounded-2xl border border-border bg-card p-4 mb-4">
            <h3 className="text-sm font-semibold text-muted-foreground mb-2 uppercase tracking-wide">
              {language === 'pt' ? 'Sobre' : 'About'}
            </h3>
            <p className="text-foreground">{profile.bio}</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default ProviderPublicProfile;
