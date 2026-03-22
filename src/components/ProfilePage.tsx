import { useState, useRef, useMemo } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/i18n/LanguageContext';
import { useProviderRating } from '@/hooks/use-provider-rating';
import { useCustomerRating } from '@/hooks/use-customer-rating';
import { useProfileStats } from '@/hooks/use-profile-stats';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { getProfileBadges } from '@/lib/profile-badges';
import BottomNav from '@/components/BottomNav';
import ProfileBadge from '@/components/ProfileBadge';
import ProfileCompletionBanner from '@/components/ProfileCompletionBanner';
import StarRating from '@/components/StarRating';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { FloatingInput } from '@/components/ui/FloatingInput';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Star, ChevronRight, CreditCard, MapPin, Settings, Bell,
  Clock, Globe, Wallet, ShieldCheck, Camera, Pencil, Check, X,
  LogOut, Loader2,
} from 'lucide-react';

const ProfilePage = () => {
  const { profile, user, role, refreshProfile, signOut } = useAuth();
  const { t, language } = useLanguage();
  const navigate = useNavigate();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState(profile?.avatar_url || '');
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [firstName, setFirstName] = useState(profile?.first_name ?? '');
  const [lastName, setLastName] = useState(profile?.last_name ?? '');
  const [phone, setPhone] = useState(profile?.phone ?? '');

  const pt = language === 'pt';
  const isProvider = role === 'provider';

  // Rating
  const providerRating = useProviderRating(isProvider ? user?.id : undefined);
  const customerRating = useCustomerRating(!isProvider ? user?.id : undefined);
  const avgRating = isProvider ? providerRating.avgRating : customerRating.avgRating;
  const reviewCount = isProvider ? providerRating.reviewCount : customerRating.reviewCount;

  // Stats
  const stats = useProfileStats(user?.id, (role === 'provider' ? 'provider' : 'customer'));

  // Badges
  const badges = useMemo(() => {
    if (!profile || !role || role === 'admin') return [];
    return getProfileBadges({
      role: role as 'customer' | 'provider',
      createdAt: new Date().toISOString(), // profile doesn't expose created_at
      bookingCount: stats.totalBookings,
      avgRating,
      reviewCount,
      isVerified: false,
    });
  }, [profile, role, stats.totalBookings, avgRating, reviewCount]);

  // Profile completion %
  const completionPercent = useMemo(() => {
    if (!profile) return 0;
    const fields = [
      profile.first_name, profile.last_name, profile.phone, profile.avatar_url,
    ];
    if (isProvider) {
      fields.push(profile.bio, profile.transport, profile.gender);
    }
    const filled = fields.filter(Boolean).length;
    return Math.round((filled / fields.length) * 100);
  }, [profile, isProvider]);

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

  const handleEdit = () => {
    setFirstName(profile?.first_name ?? '');
    setLastName(profile?.last_name ?? '');
    setPhone(profile?.phone ?? '');
    setEditing(true);
  };

  const handleSave = async () => {
    if (!firstName.trim() || !lastName.trim()) {
      toast({ title: pt ? 'Nome é obrigatório' : 'Name is required', variant: 'destructive' });
      return;
    }
    setSaving(true);
    const { error } = await supabase.from('profiles').update({
      first_name: firstName.trim(),
      last_name: lastName.trim(),
      phone: phone.trim() || null,
    }).eq('user_id', user!.id);

    if (error) {
      toast({ title: t('error'), description: error.message, variant: 'destructive' });
    } else {
      toast({ title: t('success') });
      await refreshProfile();
      setEditing(false);
    }
    setSaving(false);
  };

  const basePath = isProvider ? '/provider' : '/customer';

  const accountItems = isProvider
    ? [
        { icon: Wallet, label: pt ? 'Detalhes de Pagamento' : 'Payout Details', path: '/provider/wallet' },
        { icon: ShieldCheck, label: pt ? 'Verificação' : 'Verification', path: '/provider/settings' },
      ]
    : [
        { icon: CreditCard, label: t('payments'), path: '/customer/payments' },
        { icon: MapPin, label: t('my_addresses'), path: '/customer/addresses' },
      ];

  const preferenceItems = isProvider
    ? [
        { icon: Settings, label: pt ? 'Editar Perfil Completo' : 'Edit Full Profile', path: '/provider/settings' },
        { icon: Bell, label: t('notifications'), path: '/provider/notifications' },
        { icon: Globe, label: t('language'), path: '/provider/settings' },
      ]
    : [
        { icon: Settings, label: t('settings'), path: '/customer/settings' },
        { icon: Bell, label: t('notifications'), path: '/customer/notifications' },
        { icon: Globe, label: t('language'), path: '/customer/settings' },
      ];

  return (
    <div className="min-h-[100dvh] bg-background pb-nav">
      {/* Avatar section */}
      <div className="flex flex-col items-center pt-10 pb-2 px-5">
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

        {/* Name + Edit */}
        {editing ? (
          <div className="w-full space-y-3 mt-2">
            <FloatingInput label={t('first_name')} value={firstName} onChange={e => setFirstName(e.target.value)} maxLength={50} />
            <FloatingInput label={t('last_name')} value={lastName} onChange={e => setLastName(e.target.value)} maxLength={50} />
            <FloatingInput label={t('phone')} type="tel" value={phone} onChange={e => setPhone(e.target.value)} maxLength={20} />
            <div className="flex gap-2">
              <Button variant="ghost" className="flex-1 rounded-xl" onClick={() => setEditing(false)} disabled={saving}>
                <X className="h-4 w-4 mr-1" />
                {pt ? 'Cancelar' : 'Cancel'}
              </Button>
              <Button className="flex-1 rounded-xl" onClick={handleSave} disabled={saving}>
                {saving ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Check className="h-4 w-4 mr-1" />}
                {pt ? 'Salvar' : 'Save'}
              </Button>
            </div>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold text-foreground">
                {profile?.first_name} {profile?.last_name}
              </h1>
              <button onClick={handleEdit} className="p-1 rounded-full hover:bg-muted transition-colors">
                <Pencil className="h-3.5 w-3.5 text-muted-foreground" />
              </button>
            </div>
            <p className="text-sm text-muted-foreground mt-0.5">{user?.email}</p>

            {/* Rating */}
            <div className="flex items-center gap-1.5 mt-2">
              {reviewCount > 0 ? (
                <>
                  <StarRating rating={avgRating} size="sm" variant={isProvider ? 'provider' : 'customer'} />
                  <span className="text-xs text-muted-foreground">({reviewCount})</span>
                </>
              ) : (
                <span className="text-xs text-muted-foreground italic">
                  {isProvider ? (pt ? 'Sem avaliações ainda' : 'No reviews yet') : (pt ? 'Sem avaliações ainda' : 'No reviews yet')}
                </span>
              )}
            </div>

            {/* Badges */}
            {badges.length > 0 && (
              <div className="flex flex-wrap justify-center gap-1.5 mt-2">
                {badges.map((b, i) => (
                  <ProfileBadge key={i} icon={b.icon} label={pt ? b.labelPt : b.label} colorClass={b.colorClass} />
                ))}
              </div>
            )}

            {/* Role badge */}
            <Badge variant="secondary" className="mt-2 text-[10px] uppercase tracking-wider">
              {isProvider ? (pt ? 'Prestador' : 'Provider') : (pt ? 'Cliente' : 'Customer')}
            </Badge>
          </>
        )}
      </div>

      {/* Public Profile Banner */}
      <div className="px-5 mt-4">
        <ProfileCompletionBanner percent={completionPercent} />
      </div>

      {/* Account section */}
      <div className="px-5 mt-5">
        <h2 className="text-sm font-semibold text-muted-foreground mb-2">
          {pt ? 'Conta' : 'Account'}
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
          {pt ? 'Preferências' : 'Preferences'}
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

      {/* Sign out */}
      <div className="px-5 mt-5">
        <button
          onClick={() => signOut()}
          className="flex w-full items-center gap-3 rounded-2xl border border-destructive/20 bg-destructive/5 px-4 py-4 text-left active:bg-destructive/10 transition-colors"
        >
          <LogOut className="h-5 w-5 text-destructive" />
          <span className="flex-1 font-medium text-destructive text-[15px]">
            {pt ? 'Sair' : 'Sign Out'}
          </span>
        </button>
      </div>

      <div className="h-8" />
      <BottomNav />
    </div>
  );
};

export default ProfilePage;
