import { useState, useMemo } from 'react';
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
import ProfileHeader from '@/components/ProfileHeader';
import ProfileCompletionBanner from '@/components/ProfileCompletionBanner';
import EditProfileSheet from '@/components/EditProfileSheet';
import { FloatingInput } from '@/components/ui/FloatingInput';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  ChevronRight, CreditCard, MapPin, Settings, Bell,
  Globe, Wallet, ShieldCheck, Pencil, Check, X,
  LogOut, Loader2, Eye,
} from 'lucide-react';

const ProfilePage = () => {
  const { profile, user, role, refreshProfile, signOut } = useAuth();
  const { t, language } = useLanguage();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [firstName, setFirstName] = useState(profile?.first_name ?? '');
  const [lastName, setLastName] = useState(profile?.last_name ?? '');
  const [phone, setPhone] = useState(profile?.phone ?? '');
  const [showEditProfile, setShowEditProfile] = useState(false);

  const pt = language === 'pt';
  const isProvider = role === 'provider';

  const providerRating = useProviderRating(isProvider ? user?.id : undefined);
  const customerRating = useCustomerRating(!isProvider ? user?.id : undefined);
  const avgRating = isProvider ? providerRating.avgRating : customerRating.avgRating;
  const reviewCount = isProvider ? providerRating.reviewCount : customerRating.reviewCount;

  const stats = useProfileStats(user?.id, (role === 'provider' ? 'provider' : 'customer'));

  const badges = useMemo(() => {
    if (!profile || !role || role === 'admin') return [];
    return getProfileBadges({
      role: role as 'customer' | 'provider',
      createdAt: new Date().toISOString(),
      bookingCount: stats.totalBookings,
      avgRating,
      reviewCount,
      isVerified: false,
    });
  }, [profile, role, stats.totalBookings, avgRating, reviewCount]);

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

  const headerStats = useMemo(() => {
    if (isProvider) {
      return [
        { value: stats.totalBookings, label: pt ? 'Total de Trabalhos' : 'Total Jobs' },
        { value: stats.totalBookings - stats.cancellations, label: pt ? 'Completos' : 'Completed' },
        { value: stats.acceptanceRate !== null ? `${stats.acceptanceRate}%` : '—', label: pt ? 'Taxa de Resposta' : 'Response Rate' },
      ];
    }
    return [
      { value: stats.totalBookings, label: pt ? 'Reservas' : 'Bookings' },
      { value: stats.cancellations, label: pt ? 'Cancelamentos' : 'Cancellations' },
    ];
  }, [isProvider, stats, pt]);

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
        { icon: Settings, label: pt ? 'Editar Perfil Completo' : 'Edit Full Profile', action: () => setShowEditProfile(true) },
        { icon: Bell, label: t('notifications'), path: '/provider/notifications' },
        { icon: Globe, label: t('language'), path: '/provider/settings' },
      ]
    : [
        { icon: Settings, label: t('settings'), path: '/customer/settings' },
        { icon: Bell, label: t('notifications'), path: '/customer/notifications' },
        { icon: Globe, label: t('language'), path: '/customer/settings' },
      ];

  if (showEditProfile) {
    return <EditProfileSheet onClose={() => setShowEditProfile(false)} />;
  }

  return (
    <div className="min-h-[100dvh] bg-background pb-nav">
      {!editing && (
        <ProfileHeader
          userId={user?.id}
          firstName={profile?.first_name}
          lastName={profile?.last_name}
          email={user?.email}
          avatarUrl={profile?.avatar_url}
          role={isProvider ? 'provider' : 'customer'}
          avgRating={avgRating}
          reviewCount={reviewCount}
          badges={badges}
          stats={headerStats}
          editable
          onAvatarChange={async () => { await refreshProfile(); }}
        />
      )}

      {editing && (
        <div className="flex flex-col items-center pt-10 pb-4 px-5">
          <div className="w-full space-y-3">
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
        </div>
      )}

      {!editing && (
        <div className="flex items-center justify-center gap-2 -mt-2 mb-2">
          <Badge variant="secondary" className="text-[10px] uppercase tracking-wider">
            {isProvider ? (pt ? 'Prestador' : 'Provider') : (pt ? 'Cliente' : 'Customer')}
          </Badge>
          <button onClick={handleEdit} className="p-1.5 rounded-full hover:bg-muted transition-colors">
            <Pencil className="h-3.5 w-3.5 text-muted-foreground" />
          </button>
        </div>
      )}

      {/* View Public Profile – separate button */}
      <div className="px-5 mt-3">
        <button
          onClick={() => navigate(`/profile/${user?.id}`)}
          className="flex w-full items-center justify-center gap-2 rounded-2xl border border-border bg-card py-3.5 active:scale-[0.98] transition-transform"
        >
          <Eye className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm font-semibold text-foreground">
            {pt ? 'Ver Perfil Público' : 'View Public Profile'}
          </span>
        </button>
      </div>

      {/* Complete your profile – amber banner */}
      {completionPercent < 100 && (
        <div className="px-5 mt-3">
          <ProfileCompletionBanner
            percent={completionPercent}
            onEditNow={() => isProvider ? setShowEditProfile(true) : handleEdit()}
            role={isProvider ? 'provider' : 'customer'}
          />
        </div>
      )}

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
              onClick={() => 'action' in item && item.action ? item.action() : navigate((item as any).path)}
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
