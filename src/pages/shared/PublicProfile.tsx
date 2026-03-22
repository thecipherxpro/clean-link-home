import { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { useLanguage } from '@/i18n/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import UserAvatar from '@/components/UserAvatar';
import StarRating from '@/components/StarRating';
import ReviewList from '@/components/ReviewList';
import CustomerReviewList from '@/components/CustomerReviewList';
import ProfileBadge from '@/components/ProfileBadge';
import StickyTabBar from '@/components/StickyTabBar';
import { useProviderRating } from '@/hooks/use-provider-rating';
import { useCustomerRating } from '@/hooks/use-customer-rating';
import { useProfileStats } from '@/hooks/use-profile-stats';
import { getProfileBadges } from '@/lib/profile-badges';
import {
  ArrowLeft, Share2, Star, Car, Bus, Bike, Footprints,
  PawPrint, Briefcase, FileText, User, Globe, CalendarDays,
  XCircle, CheckCircle2, ClipboardList,
} from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { toast } from 'sonner';
import { format, parseISO } from 'date-fns';
import { pt as ptLocale } from 'date-fns/locale';

interface ProfileData {
  first_name: string;
  last_name: string;
  bio: string | null;
  avatar_url: string | null;
  country: string | null;
  phone: string | null;
  transport: string | null;
  ok_with_pets: boolean | null;
  years_experience: number | null;
  gender: string | null;
  language: string | null;
  created_at: string;
}

const transportIcons: Record<string, React.ElementType> = {
  car: Car, bus: Bus, bicycle: Bike, walk: Footprints,
};

const PublicProfile = () => {
  const { language } = useLanguage();
  const pt = language === 'pt';
  const { userId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [role, setRole] = useState<'customer' | 'provider' | null>(null);
  const [isVerified, setIsVerified] = useState(false);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('reviews');

  const handleBack = () => {
    if (location.key !== 'default') navigate(-1);
    else navigate('/');
  };

  const handleShare = async () => {
    const url = `${window.location.origin}/profile/${userId}`;
    const title = profile ? `${profile.first_name} ${profile.last_name}` : 'Profile';
    if (navigator.share) {
      try { await navigator.share({ title, url }); } catch {}
    } else {
      await navigator.clipboard.writeText(url);
      toast.success(pt ? 'Link copiado!' : 'Link copied!');
    }
  };

  useEffect(() => {
    if (!userId) return;
    const load = async () => {
      // Profile
      const { data: profileData } = await supabase
        .from('profiles')
        .select('first_name, last_name, bio, avatar_url, country, phone, transport, ok_with_pets, years_experience, gender, language, created_at')
        .eq('user_id', userId)
        .single();
      setProfile(profileData as ProfileData | null);

      // Role
      const { data: roleData } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', userId)
        .limit(1)
        .single();
      if (roleData) setRole(roleData.role as 'customer' | 'provider');

      // Verified (has payout info = verified provider)
      if (roleData?.role === 'provider') {
        const { count } = await supabase
          .from('provider_payout_info')
          .select('id', { count: 'exact', head: true })
          .eq('user_id', userId);
        setIsVerified((count || 0) > 0);
      }

      setLoading(false);
    };
    load();
  }, [userId]);

  const providerRating = useProviderRating(role === 'provider' ? userId : undefined);
  const customerRating = useCustomerRating(role === 'customer' ? userId : undefined);
  const avgRating = role === 'provider' ? providerRating.avgRating : customerRating.avgRating;
  const reviewCount = role === 'provider' ? providerRating.reviewCount : customerRating.reviewCount;

  const stats = useProfileStats(userId, role || 'customer');

  const badges = useMemo(() => {
    if (!profile || !role) return [];
    return getProfileBadges({
      role,
      createdAt: profile.created_at,
      bookingCount: stats.totalBookings,
      avgRating,
      reviewCount,
      isVerified,
    });
  }, [profile, role, stats.totalBookings, avgRating, reviewCount, isVerified]);

  const tabs = useMemo(() => {
    if (role === 'provider') {
      return [
        { key: 'reviews', label: pt ? 'Avaliações' : 'Reviews' },
        { key: 'info', label: pt ? 'Informações' : 'Info' },
      ];
    }
    return [
      { key: 'reviews', label: pt ? 'Avaliações' : 'Reviews' },
      { key: 'stats', label: pt ? 'Estatísticas' : 'Stats' },
    ];
  }, [role, pt]);

  // Transport
  const TransportIcon = profile?.transport ? transportIcons[profile.transport] || Car : null;
  const transportLabel = profile?.transport
    ? pt
      ? ({ car: 'Carro', bus: 'Autocarro', bicycle: 'Bicicleta', walk: 'A pé' }[profile.transport] || profile.transport)
      : ({ car: 'Car', bus: 'Bus', bicycle: 'Bicycle', walk: 'Walk' }[profile.transport] || profile.transport)
    : null;

  const genderLabel = profile?.gender
    ? pt
      ? ({ male: 'Masculino', female: 'Feminino', other: 'Outro' }[profile.gender] || profile.gender)
      : ({ male: 'Male', female: 'Female', other: 'Other' }[profile.gender] || profile.gender)
    : null;

  const langLabel = profile?.language
    ? profile.language === 'pt' ? 'Português' : 'English'
    : null;

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-lg">
          <div className="flex items-center justify-between px-5 py-3">
            <button onClick={handleBack} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-card">
              <ArrowLeft className="h-4 w-4 text-foreground" />
            </button>
            <Skeleton className="h-5 w-32" />
            <div className="w-9" />
          </div>
        </header>
        <div className="relative">
          <div className="h-28 bg-gradient-to-b from-primary/15 to-background" />
          <div className="px-5 -mt-12 flex flex-col items-center gap-3">
            <Skeleton className="h-24 w-24 rounded-full border-4 border-background" />
            <Skeleton className="h-6 w-40" />
            <Skeleton className="h-4 w-24" />
          </div>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-background">
        <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-lg">
          <div className="flex items-center gap-3 px-5 py-3">
            <button onClick={handleBack} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-card">
              <ArrowLeft className="h-4 w-4 text-foreground" />
            </button>
            <h1 className="text-lg font-bold text-foreground">{pt ? 'Perfil' : 'Profile'}</h1>
          </div>
        </header>
        <div className="px-5 pt-8 text-center">
          <p className="text-muted-foreground">{pt ? 'Perfil não encontrado' : 'Profile not found'}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-lg">
        <div className="flex items-center justify-between px-5 py-3">
          <button onClick={handleBack} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-card active:scale-95 transition-transform">
            <ArrowLeft className="h-4 w-4 text-foreground" />
          </button>
          <h1 className="text-lg font-bold text-foreground">
            {role === 'provider' ? (pt ? 'Perfil do Prestador' : 'Provider Profile') : (pt ? 'Perfil do Cliente' : 'Customer Profile')}
          </h1>
          <button onClick={handleShare} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-card active:scale-95 transition-transform">
            <Share2 className="h-4 w-4 text-foreground" />
          </button>
        </div>
      </header>

      {/* Hero */}
      <div className="relative">
        <div className="h-28 bg-gradient-to-b from-primary/15 to-background" />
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

          {/* Badges */}
          {badges.length > 0 && (
            <div className="flex flex-wrap justify-center gap-1.5 mt-2">
              {badges.map((b, i) => (
                <ProfileBadge key={i} icon={b.icon} label={pt ? b.labelPt : b.label} colorClass={b.colorClass} />
              ))}
            </div>
          )}

          {/* Rating */}
          <div className="flex items-center gap-1.5 mt-2">
            {reviewCount > 0 ? (
              <>
                <StarRating rating={avgRating} size="sm" variant={role === 'provider' ? 'provider' : 'customer'} />
                <span className="text-sm font-medium text-foreground">{avgRating}</span>
                <span className="text-xs text-muted-foreground">({reviewCount} {pt ? 'avaliações' : 'reviews'})</span>
              </>
            ) : (
              <span className="text-xs text-muted-foreground italic">
                {role === 'provider' ? (pt ? 'Novo prestador' : 'New provider') : (pt ? 'Novo cliente' : 'New customer')}
              </span>
            )}
          </div>

          <Badge variant="secondary" className="mt-2 text-[10px] uppercase tracking-wider">
            {role === 'provider' ? (pt ? 'Prestador' : 'Provider') : (pt ? 'Cliente' : 'Customer')}
          </Badge>
        </div>
      </div>

      {/* Tabs */}
      <StickyTabBar tabs={tabs} activeTab={activeTab} onTabChange={setActiveTab} className="mt-4" />

      <div className="px-5 pt-4 space-y-4">
        {/* Reviews Tab */}
        {activeTab === 'reviews' && userId && (
          role === 'provider' ? (
            <ReviewList providerId={userId} />
          ) : (
            <CustomerReviewList customerId={userId} />
          )
        )}

        {/* Info Tab (Provider) */}
        {activeTab === 'info' && role === 'provider' && (
          <>
            {/* Bio */}
            {profile.bio && (
              <div className="rounded-2xl border border-border bg-card p-4">
                <div className="flex items-center gap-2 mb-2">
                  <FileText className="h-4 w-4 text-muted-foreground" />
                  <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                    {pt ? 'Sobre' : 'About'}
                  </h3>
                </div>
                <p className="text-sm text-foreground leading-relaxed">{profile.bio}</p>
              </div>
            )}

            {/* Detail rows */}
            <div className="rounded-2xl border border-border bg-card overflow-hidden">
              {[
                genderLabel ? { icon: User, label: pt ? 'Género' : 'Gender', value: genderLabel } : null,
                langLabel ? { icon: Globe, label: pt ? 'Idioma' : 'Language', value: langLabel } : null,
                profile.years_experience != null ? { icon: Briefcase, label: pt ? 'Experiência' : 'Experience', value: `${profile.years_experience}+ ${pt ? 'anos' : 'years'}` } : null,
                { icon: PawPrint, label: pt ? 'Animais' : 'Pet Friendly', value: profile.ok_with_pets ? (pt ? 'Sim' : 'Yes') : (pt ? 'Não' : 'No') },
                TransportIcon && transportLabel ? { icon: TransportIcon, label: pt ? 'Transporte' : 'Commute', value: transportLabel } : null,
              ].filter(Boolean).map((row: any, i: number) => (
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

            {/* Stats card */}
            <div className="rounded-2xl border border-border bg-card p-4 space-y-3">
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                {pt ? 'Estatísticas' : 'Statistics'}
              </h3>
              <div className="grid grid-cols-2 gap-3">
                <StatItem icon={ClipboardList} label={pt ? 'Reservas' : 'Bookings'} value={stats.totalBookings} />
                <StatItem icon={XCircle} label={pt ? 'Cancelamentos' : 'Cancellations'} value={stats.cancellations} />
                {stats.acceptanceRate !== null && (
                  <StatItem icon={CheckCircle2} label={pt ? 'Taxa de aceite' : 'Accept Rate'} value={`${stats.acceptanceRate}%`} />
                )}
                <StatItem icon={CalendarDays} label={pt ? 'Membro desde' : 'Member since'} value={format(parseISO(profile.created_at), 'MMM yyyy', { locale: pt ? ptLocale : undefined })} />
              </div>
            </div>
          </>
        )}

        {/* Stats Tab (Customer) */}
        {activeTab === 'stats' && role === 'customer' && (
          <div className="rounded-2xl border border-border bg-card p-4 space-y-3">
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
              {pt ? 'Estatísticas' : 'Statistics'}
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <StatItem icon={ClipboardList} label={pt ? 'Reservas' : 'Bookings'} value={stats.totalBookings} />
              <StatItem icon={XCircle} label={pt ? 'Cancelamentos' : 'Cancellations'} value={stats.cancellations} />
              <StatItem icon={CalendarDays} label={pt ? 'Membro desde' : 'Member since'} value={format(parseISO(profile.created_at), 'MMM yyyy', { locale: pt ? ptLocale : undefined })} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const StatItem = ({ icon: Icon, label, value }: { icon: React.ElementType; label: string; value: string | number }) => (
  <div className="rounded-xl bg-muted/50 p-3 text-center">
    <Icon className="h-5 w-5 mx-auto mb-1 text-primary" />
    <p className="text-lg font-bold text-foreground">{value}</p>
    <p className="text-[10px] text-muted-foreground uppercase tracking-wider">{label}</p>
  </div>
);

export default PublicProfile;
