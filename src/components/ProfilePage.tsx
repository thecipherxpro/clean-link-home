import { useState, useRef } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/i18n/LanguageContext';
import { useProviderRating } from '@/hooks/use-provider-rating';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useQuery } from '@tanstack/react-query';
import BottomNav from '@/components/BottomNav';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  Star, ChevronRight, CreditCard, MapPin, Settings, Bell,
  Clock, Globe, Wallet, ShieldCheck, Camera,
} from 'lucide-react';

const ProfilePage = () => {
  const { profile, user, role, refreshProfile } = useAuth();
  const { t, language } = useLanguage();
  const navigate = useNavigate();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState(profile?.avatar_url || '');

  const isProvider = role === 'provider';
  const { avgRating, reviewCount } = useProviderRating(isProvider ? user?.id : undefined);

  // Provider stats
  const { data: providerStats } = useQuery({
    queryKey: ['provider-profile-stats', user?.id],
    queryFn: async () => {
      if (!user?.id) return { totalJobs: 0, completed: 0 };
      const [totalRes, completedRes] = await Promise.all([
        supabase.from('bookings').select('id', { count: 'exact', head: true }).eq('provider_id', user.id),
        supabase.from('bookings').select('id', { count: 'exact', head: true }).eq('provider_id', user.id).eq('status', 'completed'),
      ]);
      return { totalJobs: totalRes.count || 0, completed: completedRes.count || 0 };
    },
    enabled: isProvider && !!user?.id,
    staleTime: 60_000,
  });

  const initials = `${(profile?.first_name?.[0] || '').toUpperCase()}${(profile?.last_name?.[0] || '').toUpperCase()}` || '?';

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    setUploading(true);
    const ext = file.name.split('.').pop();
    const path = `${user.id}/avatar.${ext}`;
    const { error } = await supabase.storage.from('avatars').upload(path, file, { upsert: true });
    if (error) {
      toast({ title: t('error'), description: error.message, variant: 'destructive' });
      setUploading(false);
      return;
    }
    const { data: { publicUrl } } = supabase.storage.from('avatars').getPublicUrl(path);
    const newUrl = `${publicUrl}?t=${Date.now()}`;
    setAvatarUrl(newUrl);
    await supabase.from('profiles').update({ avatar_url: newUrl }).eq('user_id', user.id);
    await refreshProfile();
    setUploading(false);
    toast({ title: t('success') });
  };

  const basePath = isProvider ? '/provider' : '/customer';

  // Menu sections based on role
  const accountItems = isProvider
    ? [
        { icon: Wallet, label: language === 'pt' ? 'Detalhes de Pagamento' : 'Payout Details', path: '/provider/wallet' },
        { icon: ShieldCheck, label: language === 'pt' ? 'Verificação' : 'Verification', path: '/provider/settings' },
      ]
    : [
        { icon: CreditCard, label: t('payments'), path: '/customer/payments' },
        { icon: MapPin, label: t('my_addresses'), path: '/customer/addresses' },
      ];

  const preferenceItems = isProvider
    ? [
        { icon: Bell, label: t('notifications'), path: '/provider/settings' },
        { icon: Clock, label: language === 'pt' ? 'Disponibilidade' : 'Availability', path: '/provider/settings' },
        { icon: Globe, label: t('language'), path: '/provider/settings' },
      ]
    : [
        { icon: Bell, label: t('notifications'), path: '/customer/settings' },
        { icon: Globe, label: t('language'), path: '/customer/settings' },
        { icon: Settings, label: t('settings'), path: '/customer/settings' },
      ];

  return (
    <div className="min-h-[100dvh] bg-background pb-nav">
      {/* Avatar section */}
      <div className="flex flex-col items-center pt-12 pb-2 px-5">
        <button
          onClick={() => fileInputRef.current?.click()}
          className="relative group mb-3"
          disabled={uploading}
        >
          <Avatar className="h-24 w-24 border-[3px] border-foreground">
            <AvatarImage src={avatarUrl || profile?.avatar_url || ''} />
            <AvatarFallback className="bg-foreground text-background font-bold text-2xl">
              {initials}
            </AvatarFallback>
          </Avatar>
          <div className="absolute inset-0 flex items-center justify-center rounded-full bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity">
            <Camera className="h-6 w-6 text-white" />
          </div>
        </button>
        <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarUpload} />

        <h1 className="text-xl font-bold text-foreground">
          {profile?.first_name} {profile?.last_name}
        </h1>
        <p className="text-sm text-muted-foreground mt-0.5">{user?.email}</p>

        {/* Rating - provider only */}
        {isProvider && (
          <div className="flex items-center gap-1.5 mt-2">
            <Star className="h-4 w-4 fill-[hsl(var(--purple-icon))] text-[hsl(var(--purple-icon))]" />
            <span className="text-sm font-semibold text-foreground">
              {reviewCount > 0 ? avgRating.toFixed(1) : '—'}
            </span>
            <span className="text-sm text-muted-foreground">
              ({reviewCount} {language === 'pt' ? 'avaliações' : 'reviews'})
            </span>
          </div>
        )}
      </div>

      {/* Provider stat cards */}
      {isProvider && (
        <div className="grid grid-cols-3 gap-3 px-5 mt-4 mb-6">
          <div className="rounded-2xl border border-border bg-card p-4 text-center">
            <p className="text-2xl font-bold text-foreground">{providerStats?.totalJobs ?? 0}</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              {language === 'pt' ? 'Total Jobs' : 'Total Jobs'}
            </p>
          </div>
          <div className="rounded-2xl border border-border bg-card p-4 text-center">
            <p className="text-2xl font-bold text-foreground">{providerStats?.completed ?? 0}</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              {language === 'pt' ? 'Concluídos' : 'Completed'}
            </p>
          </div>
          <div className="rounded-2xl border border-border bg-card p-4 text-center">
            <p className="text-2xl font-bold text-foreground">
              {providerStats?.totalJobs
                ? `${Math.round(((providerStats.completed || 0) / providerStats.totalJobs) * 100)}%`
                : '—'}
            </p>
            <p className="text-xs text-muted-foreground mt-0.5">
              {language === 'pt' ? 'Taxa de Resposta' : 'Response Rate'}
            </p>
          </div>
        </div>
      )}

      {/* Account section */}
      <div className="px-5 mt-2">
        <h2 className="text-sm font-semibold text-muted-foreground mb-2">
          {language === 'pt' ? 'Conta' : 'Account'}
        </h2>
        <div className="rounded-2xl border border-border bg-card overflow-hidden">
          {accountItems.map((item, i) => (
            <button
              key={item.label}
              onClick={() => navigate(item.path)}
              className={`flex w-full items-center gap-3 px-4 py-4 text-left active:bg-muted/60 transition-colors ${
                i < accountItems.length - 1 ? 'border-b border-border' : ''
              }`}
            >
              <item.icon className="h-5 w-5 text-muted-foreground" />
              <span className="flex-1 font-medium text-foreground text-[15px]">{item.label}</span>
              <ChevronRight className="h-4 w-4 text-muted-foreground/50" />
            </button>
          ))}
        </div>
      </div>

      {/* Preferences section */}
      <div className="px-5 mt-5">
        <h2 className="text-sm font-semibold text-muted-foreground mb-2">
          {language === 'pt' ? 'Preferências' : 'Preferences'}
        </h2>
        <div className="rounded-2xl border border-border bg-card overflow-hidden">
          {preferenceItems.map((item, i) => (
            <button
              key={item.label}
              onClick={() => navigate(item.path)}
              className={`flex w-full items-center gap-3 px-4 py-4 text-left active:bg-muted/60 transition-colors ${
                i < preferenceItems.length - 1 ? 'border-b border-border' : ''
              }`}
            >
              <item.icon className="h-5 w-5 text-muted-foreground" />
              <span className="flex-1 font-medium text-foreground text-[15px]">{item.label}</span>
              <ChevronRight className="h-4 w-4 text-muted-foreground/50" />
            </button>
          ))}
        </div>
      </div>

      <div className="h-8" />
      <BottomNav />
    </div>
  );
};

export default ProfilePage;
