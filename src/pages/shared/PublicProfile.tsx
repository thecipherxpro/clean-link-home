import { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { useLanguage } from '@/i18n/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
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
  ArrowLeft, Share2, User, Globe, Heart, Star,
  Briefcase, CalendarDays, XCircle, CheckCircle2, ClipboardList,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import { toast } from 'sonner';
import { format, parseISO } from 'date-fns';
import { pt as ptLocale } from 'date-fns/locale';
import { cn } from '@/lib/utils';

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
  cleaning_types: string[] | null;
  languages_spoken: string[] | null;
}

const languageLabelMap: Record<string, { en: string; pt: string }> = {
  english: { en: 'English', pt: 'Inglês' },
  portuguese: { en: 'Portuguese', pt: 'Português' },
  french: { en: 'French', pt: 'Francês' },
  spanish: { en: 'Spanish', pt: 'Espanhol' },
};

const cleaningTypeLabelMap: Record<string, { en: string; pt: string }> = {
  residential: { en: 'Residential', pt: 'Residencial' },
  commercial: { en: 'Commercial', pt: 'Comercial' },
  deep_clean: { en: 'Deep Clean', pt: 'Limpeza Profunda' },
  move_out: { en: 'Move-out / Move-in', pt: 'Mudança' },
  post_construction: { en: 'Post-construction', pt: 'Pós-obra' },
};

const commuteLabelMap: Record<string, { en: string; pt: string }> = {
  car: { en: 'Car', pt: 'Carro' },
  bus: { en: 'Bus', pt: 'Autocarro' },
  bicycle: { en: 'Bicycle', pt: 'Bicicleta' },
  walk: { en: 'Walk', pt: 'A pé' },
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
  const [activeTab, setActiveTab] = useState('about');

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
      const { data: profileData } = await supabase
        .from('profiles')
        .select('first_name, last_name, bio, avatar_url, country, phone, transport, ok_with_pets, years_experience, gender, language, created_at, cleaning_types, languages_spoken')
        .eq('user_id', userId)
        .single();
      setProfile(profileData as ProfileData | null);

      const { data: roleData } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', userId)
        .limit(1)
        .single();
      if (roleData) setRole(roleData.role as 'customer' | 'provider');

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

  const topBadge = badges.length > 0 ? badges[0] : null;

  const tabs = useMemo(() => {
    if (role === 'provider') {
      return [
        { key: 'about', label: pt ? 'Sobre' : 'About' },
        { key: 'stats', label: pt ? 'Estatísticas' : 'Stats' },
        { key: 'reviews', label: pt ? 'Avaliações' : 'Reviews' },
      ];
    }
    return [];
  }, [role, pt]);

  const initials = profile
    ? `${(profile.first_name[0] || '').toUpperCase()}${(profile.last_name[0] || '').toUpperCase()}` || '?'
    : '?';

  const genderLabel = profile?.gender
    ? pt
      ? ({ male: 'Masculino', female: 'Feminino', other: 'Outro' }[profile.gender] || profile.gender)
      : ({ male: 'Male', female: 'Female', other: 'Other' }[profile.gender] || profile.gender)
    : null;

  const spokenLanguages = (profile?.languages_spoken || [])
    .map(l => pt ? (languageLabelMap[l]?.pt || l) : (languageLabelMap[l]?.en || l))
    .join(', ');

  const commuteLabels = profile?.transport
    ? profile.transport.split(',').map(t => pt ? (commuteLabelMap[t.trim()]?.pt || t) : (commuteLabelMap[t.trim()]?.en || t)).join(', ')
    : null;

  if (loading) {
    return (
      <div className="min-h-[100dvh] bg-background">
        <header className="flex items-center justify-between px-5 py-3">
          <button onClick={handleBack} className="p-2"><ArrowLeft className="h-5 w-5" /></button>
          <div className="w-9" />
        </header>
        <div className="flex flex-col items-center gap-3 pt-4">
          <Skeleton className="h-24 w-24 rounded-full" />
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-4 w-24" />
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-[100dvh] bg-background">
        <header className="flex items-center gap-3 px-5 py-3">
          <button onClick={handleBack} className="p-2"><ArrowLeft className="h-5 w-5 text-foreground" /></button>
          <h1 className="text-lg font-bold text-foreground">{pt ? 'Perfil' : 'Profile'}</h1>
        </header>
        <div className="px-5 pt-8 text-center">
          <p className="text-muted-foreground">{pt ? 'Perfil não encontrado' : 'Profile not found'}</p>
        </div>
      </div>
    );
  }

  // Customer: single scrollable page, no tabs
  if (role === 'customer') {
    return (
      <div className="min-h-[100dvh] bg-background pb-20">
        <header className="flex items-center justify-between px-5 py-3">
          <button onClick={handleBack} className="p-1 active:scale-95 transition-transform">
            <ArrowLeft className="h-5 w-5 text-foreground" />
          </button>
          <button onClick={handleShare} className="p-1 active:scale-95 transition-transform">
            <Share2 className="h-5 w-5 text-foreground" />
          </button>
        </header>

        {/* Avatar + Badge */}
        <div className="flex flex-col items-center px-5 pb-2">
          <div className="relative">
            <Avatar className="h-[96px] w-[96px] border-[3px] border-white">
              <AvatarImage src={profile.avatar_url || ''} />
              <AvatarFallback className="bg-foreground text-background font-bold text-3xl">
                {initials}
              </AvatarFallback>
            </Avatar>
            {topBadge && (() => {
              const BadgeIcon: LucideIcon = topBadge.icon;
              return (
                <div className={cn(
                  'absolute bottom-0 right-0 h-[30px] w-[30px] rounded-full border-[3px] border-white flex items-center justify-center shadow-md',
                  topBadge.overlayColor
                )}>
                  <BadgeIcon className="h-4 w-4 text-white" />
                </div>
              );
            })()}
          </div>
          {topBadge && (
            <div className={cn(
              'flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold mt-2',
              topBadge.colorClass
            )}>
              <topBadge.icon className="h-3 w-3" />
              {pt ? topBadge.labelPt : topBadge.label}
            </div>
          )}
        </div>

        {/* Name */}
        <div className="px-5 pt-3 pb-1">
          <h2 className="text-xl font-bold text-foreground text-center">{profile.first_name} {profile.last_name}</h2>
        </div>

        {/* Rating row — single star + number + count */}
        <div className="flex items-center justify-center gap-1.5 pb-1">
          <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
          <span className="text-sm font-semibold text-foreground">{avgRating > 0 ? avgRating.toFixed(1) : '—'}</span>
          <span className="text-xs text-muted-foreground">
            ({reviewCount} {reviewCount === 1 ? (pt ? 'avaliação' : 'review') : (pt ? 'avaliações' : 'reviews')})
          </span>
        </div>

        {/* Member since */}
        <p className="text-xs text-muted-foreground text-center pb-4">
          {pt ? 'Membro desde' : 'Member since'} {format(parseISO(profile.created_at), 'MMM yyyy', { locale: pt ? ptLocale : undefined })}
        </p>

        <Separator className="mx-5" />

        {/* Stats grid */}
        <div className="px-5 pt-4 pb-4">
          <div className="grid grid-cols-2 gap-3">
            <CustomerStatCard icon={ClipboardList} label={pt ? 'Reservas' : 'Bookings'} value={stats.totalBookings} />
            <CustomerStatCard icon={XCircle} label={pt ? 'Cancelamentos' : 'Cancellations'} value={stats.cancellations} />
          </div>
        </div>

        <Separator className="mx-5" />

        {/* Reviews from Providers */}
        <div className="px-5 pt-4 space-y-3">
          <h3 className="text-sm font-semibold text-foreground">
            {pt ? 'Avaliações de Profissionais' : 'Reviews from Providers'}
          </h3>
          {userId && <CustomerReviewList customerId={userId} />}
        </div>
      </div>
    );
  }

  // Provider: tabbed layout (unchanged)
  return (
    <div className="min-h-[100dvh] bg-background pb-20">
      <header className="flex items-center justify-between px-5 py-3">
        <button onClick={handleBack} className="p-1 active:scale-95 transition-transform">
          <ArrowLeft className="h-5 w-5 text-foreground" />
        </button>
        <button onClick={handleShare} className="p-1 active:scale-95 transition-transform">
          <Share2 className="h-5 w-5 text-foreground" />
        </button>
      </header>

      <div className="flex flex-col items-center px-5 pb-2">
        <div className="relative">
          <Avatar className="h-[96px] w-[96px] border-[3px] border-white">
            <AvatarImage src={profile.avatar_url || ''} />
            <AvatarFallback className="bg-foreground text-background font-bold text-3xl">
              {initials}
            </AvatarFallback>
          </Avatar>
          {topBadge && (() => {
            const BadgeIcon: LucideIcon = topBadge.icon;
            return (
              <div className={cn(
                'absolute bottom-0 right-0 h-[30px] w-[30px] rounded-full border-[3px] border-white flex items-center justify-center shadow-md',
                topBadge.overlayColor
              )}>
                <BadgeIcon className="h-4 w-4 text-white" />
              </div>
            );
          })()}
        </div>
        {topBadge && (
          <div className={cn(
            'flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold mt-2',
            topBadge.colorClass
          )}>
            <topBadge.icon className="h-3 w-3" />
            {pt ? topBadge.labelPt : topBadge.label}
          </div>
        )}
      </div>

      <StickyTabBar tabs={tabs} activeTab={activeTab} onTabChange={setActiveTab} className="mt-1" />

      <div className="px-5 pt-3 pb-1">
        <h2 className="text-xl font-bold text-foreground text-center">{profile.first_name} {profile.last_name}</h2>
      </div>

      <div className="px-5 pt-2 space-y-5">
        {activeTab === 'about' && (
          <>
            {profile.bio && (
              <div>
                <p className="text-xs font-medium text-muted-foreground mb-1">Bio</p>
                <p className="text-sm text-foreground leading-relaxed">{profile.bio}</p>
              </div>
            )}
            <Separator />
            <div className="space-y-0">
              {genderLabel && <InfoRow icon={User} label={pt ? 'Género' : 'Gender'} value={genderLabel} />}
              {spokenLanguages && <InfoRow icon={Globe} label={pt ? 'Idiomas' : 'Languages'} value={spokenLanguages} />}
              <InfoRow icon={Briefcase} label={pt ? 'Experiência' : 'Experience'} value={`${profile.years_experience ?? 0} ${pt ? 'anos' : 'years'}`} />
              <InfoRow icon={Heart} label="Pet Friendly" value={profile.ok_with_pets ? (pt ? 'Sim' : 'Yes') : (pt ? 'Não' : 'No')} valueColor={profile.ok_with_pets ? 'text-emerald-500' : 'text-destructive'} />
            </div>
            <Separator />
            {(profile.cleaning_types || []).length > 0 && (
              <div>
                <p className="text-xs font-medium text-muted-foreground mb-2">{pt ? 'Tipos de Limpeza' : 'Cleaning Types'}</p>
                <div className="flex flex-wrap gap-2">
                  {(profile.cleaning_types || []).map(ct => (
                    <span key={ct} className="rounded-full border border-border px-3 py-1 text-xs font-medium text-foreground">
                      {pt ? (cleaningTypeLabelMap[ct]?.pt || ct) : (cleaningTypeLabelMap[ct]?.en || ct)}
                    </span>
                  ))}
                </div>
              </div>
            )}
            {commuteLabels && (
              <div>
                <p className="text-xs font-medium text-muted-foreground mb-2">{pt ? 'Transporte' : 'Commute'}</p>
                <div className="flex flex-wrap gap-2">
                  {profile.transport!.split(',').map(t => (
                    <span key={t} className="rounded-full border border-border px-3 py-1 text-xs font-medium text-foreground">
                      {pt ? (commuteLabelMap[t.trim()]?.pt || t) : (commuteLabelMap[t.trim()]?.en || t)}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        {activeTab === 'reviews' && userId && (
          <ReviewList providerId={userId} />
        )}

        {activeTab === 'stats' && (
          <div className="grid grid-cols-2 gap-3">
            <StatItem icon={ClipboardList} label={pt ? 'Reservas' : 'Bookings'} value={stats.totalBookings} />
            <StatItem icon={XCircle} label={pt ? 'Cancelamentos' : 'Cancellations'} value={stats.cancellations} />
            {stats.acceptanceRate !== null && (
              <StatItem icon={CheckCircle2} label={pt ? 'Taxa de aceite' : 'Accept Rate'} value={`${stats.acceptanceRate}%`} />
            )}
            <StatItem icon={CalendarDays} label={pt ? 'Membro desde' : 'Member since'} value={format(parseISO(profile.created_at), 'MMM yyyy', { locale: pt ? ptLocale : undefined })} />
          </div>
        )}
      </div>
    </div>
  );
};

const InfoRow = ({
  icon: Icon,
  label,
  value,
  valueColor,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  valueColor?: string;
}) => (
  <div className="flex items-center gap-3 py-3.5">
    <Icon className="h-5 w-5 shrink-0 text-muted-foreground" />
    <span className="text-sm text-muted-foreground">{label}</span>
    <span className={cn('ml-auto text-sm font-medium', valueColor || 'text-foreground')}>{value}</span>
  </div>
);

const StatItem = ({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: string | number }) => (
  <div className="rounded-xl bg-muted/50 p-3 text-center">
    <Icon className="h-5 w-5 mx-auto mb-1 text-primary" />
    <p className="text-lg font-bold text-foreground">{value}</p>
    <p className="text-[10px] text-muted-foreground uppercase tracking-wider">{label}</p>
  </div>
);

const CustomerStatCard = ({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: string | number }) => (
  <div className="rounded-2xl bg-muted/50 p-4">
    <Icon className="h-5 w-5 text-primary mb-3" />
    <p className="text-2xl font-bold text-foreground">{value}</p>
    <p className="text-xs text-muted-foreground mt-0.5">{label}</p>
  </div>
);

export default PublicProfile;
