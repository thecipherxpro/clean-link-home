import { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { useLanguage } from '@/i18n/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import UserAvatar from '@/components/UserAvatar';
import StarRating from '@/components/StarRating';
import ReviewList from '@/components/ReviewList';
import { useProviderRating } from '@/hooks/use-provider-rating';
import { ArrowLeft, MapPin, Car, Bus, Bike, Footprints, PawPrint, Briefcase, FileText, Phone, User, Globe, Star } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';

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
  gender: string | null;
  language: string | null;
}

const transportIcons: Record<string, React.ElementType> = {
  car: Car, bus: Bus, bicycle: Bike, walk: Footprints,
};

const ProviderPublicProfile = () => {
  const { language } = useLanguage();
  const { userId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const handleBack = () => {
    // Check if we have a real previous page in our app (location.key is 'default' for direct navigations)
    if (location.key !== 'default') {
      navigate(-1);
    } else {
      navigate('/customer');
    }
  };
  const [profile, setProfile] = useState<ProviderProfileData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      if (!userId) return;
      const { data } = await supabase
        .from('profiles')
        .select('first_name, last_name, bio, avatar_url, country, phone, transport, ok_with_pets, years_experience, gender, language')
        .eq('user_id', userId)
        .single();
      setProfile(data as ProviderProfileData | null);
      setLoading(false);
    };
    load();
  }, [userId]);

  const { avgRating, reviewCount } = useProviderRating(userId);

  const TransportIcon = profile?.transport ? transportIcons[profile.transport] || Car : null;
  const transportLabel = profile?.transport
    ? language === 'pt'
      ? profile.transport === 'car' ? 'Carro' : profile.transport === 'bus' ? 'Autocarro' : profile.transport === 'bicycle' ? 'Bicicleta' : 'A pé'
      : profile.transport === 'car' ? 'Car' : profile.transport === 'bus' ? 'Bus' : profile.transport === 'bicycle' ? 'Bicycle' : 'Walk'
    : null;

  const genderLabel = profile?.gender
    ? language === 'pt'
      ? profile.gender === 'male' ? 'Masculino' : profile.gender === 'female' ? 'Feminino' : 'Outro'
      : profile.gender === 'male' ? 'Male' : profile.gender === 'female' ? 'Female' : 'Other'
    : null;

  const langLabel = profile?.language
    ? profile.language === 'pt' ? 'Português' : 'English'
    : null;

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-lg">
          <div className="flex items-center gap-3 px-5 py-3">
            <button onClick={handleBack} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-card">
              <ArrowLeft className="h-4 w-4 text-foreground" />
            </button>
            <Skeleton className="h-5 w-32" />
          </div>
        </header>
        <div className="relative">
          <div className="h-32 bg-gradient-to-b from-primary/20 to-background" />
          <div className="px-5 -mt-12 flex flex-col items-center gap-3">
            <Skeleton className="h-24 w-24 rounded-full border-4 border-background" />
            <Skeleton className="h-6 w-40" />
            <Skeleton className="h-4 w-24" />
          </div>
        </div>
        <div className="px-5 pt-6 space-y-3">
          <div className="grid grid-cols-3 gap-2">
            {[1, 2, 3].map(i => <Skeleton key={i} className="h-24 rounded-2xl" />)}
          </div>
          <Skeleton className="h-28 rounded-2xl" />
          <Skeleton className="h-32 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-background">
        <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-lg">
          <div className="flex items-center gap-3 px-5 py-3">
            <button onClick={handleBack} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-card transition-colors hover:bg-accent">
              <ArrowLeft className="h-4 w-4 text-foreground" />
            </button>
            <h1 className="text-lg font-bold text-foreground">{language === 'pt' ? 'Perfil do Prestador' : 'Provider Profile'}</h1>
          </div>
        </header>
        <div className="px-5 pt-8 text-center">
          <p className="text-muted-foreground">{language === 'pt' ? 'Perfil não encontrado' : 'Profile not found'}</p>
        </div>
      </div>
    );
  }

  const detailRows = [
    profile.phone ? { icon: Phone, label: language === 'pt' ? 'Telefone' : 'Phone', value: profile.phone } : null,
    genderLabel ? { icon: User, label: language === 'pt' ? 'Género' : 'Gender', value: genderLabel } : null,
    langLabel ? { icon: Globe, label: language === 'pt' ? 'Idioma' : 'Language', value: langLabel } : null,
  ].filter(Boolean) as { icon: React.ElementType; label: string; value: string }[];

  return (
    <div className="min-h-screen bg-background pb-12">
      {/* Sticky header */}
      <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-lg">
        <div className="flex items-center gap-3 px-5 py-3">
          <button onClick={handleBack} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-card transition-colors hover:bg-accent">
            <ArrowLeft className="h-4 w-4 text-foreground" />
          </button>
          <h1 className="text-lg font-bold text-foreground">{language === 'pt' ? 'Perfil do Prestador' : 'Provider Profile'}</h1>
        </div>
      </header>

      {/* Hero gradient + avatar */}
      <div className="relative">
        <div className="h-32 bg-gradient-to-b from-primary/20 to-background" />
        <div className="px-5 -mt-12 flex flex-col items-center">
          <div className="rounded-full border-4 border-background">
            <UserAvatar
              firstName={profile.first_name}
              lastName={profile.last_name}
              avatarUrl={profile.avatar_url}
              size="lg"
            />
          </div>
          <h2 className="mt-3 text-xl font-bold text-foreground">{profile.first_name} {profile.last_name}</h2>
          <p className="text-sm text-muted-foreground flex items-center gap-1 mt-1">
            <MapPin className="h-3.5 w-3.5" />
            {profile.country === 'PT' ? '🇵🇹 Portugal' : profile.country === 'CA' ? '🇨🇦 Canada' : '—'}
          </p>
          {/* Rating */}
          <div className="flex items-center gap-1.5 mt-1">
            {reviewCount > 0 ? (
              <>
                <StarRating rating={avgRating} size="sm" variant="provider" />
                <span className="text-sm font-medium text-foreground">{avgRating}</span>
                <span className="text-xs text-muted-foreground">({reviewCount} {language === 'pt' ? 'avaliações' : 'reviews'})</span>
              </>
            ) : (
              <span className="text-xs text-muted-foreground italic">{language === 'pt' ? 'Novo prestador' : 'New provider'}</span>
            )}
          </div>
          <Badge variant="secondary" className="mt-2 text-[10px] uppercase tracking-wider">
            {language === 'pt' ? 'Prestador' : 'Provider'}
          </Badge>
        </div>
      </div>

      <div className="px-5 pt-5 space-y-4">
        {/* Quick stats */}
        <div className="grid grid-cols-3 gap-2">
          {/* Rating stat */}
          <div className="rounded-2xl border border-border bg-card p-3 text-center">
            <Star className="h-5 w-5 mx-auto mb-1 fill-amber-400 text-amber-400" />
            <p className="text-lg font-bold text-foreground">{reviewCount > 0 ? avgRating : '—'}</p>
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider">
              {language === 'pt' ? 'Avaliação' : 'Rating'}
            </p>
          </div>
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

        {/* Details */}
        {detailRows.length > 0 && (
          <div className="rounded-2xl border border-border bg-card overflow-hidden">
            <div className="flex items-center gap-2 px-4 pt-4 pb-2">
              <User className="h-4 w-4 text-muted-foreground" />
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                {language === 'pt' ? 'Detalhes' : 'Details'}
              </h3>
            </div>
            {detailRows.map((row, i) => (
              <div key={row.label}>
                {i > 0 && <Separator className="mx-4" />}
                <div className="flex items-center gap-3 px-4 py-3">
                  <row.icon className="h-4 w-4 shrink-0 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">{row.label}</span>
                  <span className="ml-auto text-sm font-medium text-foreground">{row.value}</span>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Reviews */}
        {userId && (
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Star className="h-4 w-4 text-muted-foreground" />
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                {language === 'pt' ? 'Avaliações' : 'Reviews'}
              </h3>
              {reviewCount > 0 && (
                <span className="text-xs text-muted-foreground">({reviewCount})</span>
              )}
            </div>
            <ReviewList providerId={userId} />
          </div>
        )}
      </div>
    </div>
  );
};

export default ProviderPublicProfile;
