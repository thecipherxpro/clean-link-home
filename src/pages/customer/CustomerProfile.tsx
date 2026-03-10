import { useState, useRef } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/i18n/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import PortalHeader from '@/components/PortalHeader';
import BottomNav from '@/components/BottomNav';
import UserAvatar from '@/components/UserAvatar';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Settings, MapPin, Mail, Phone, Globe, Camera, CreditCard } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '@/hooks/use-toast';

const CustomerProfile = () => {
  const { profile, user, refreshProfile } = useAuth();
  const { t, language } = useLanguage();
  const navigate = useNavigate();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState(profile?.avatar_url || '');

  const countryLabel = profile?.country === 'PT' ? (language === 'pt' ? 'Portugal' : 'Portugal') : profile?.country === 'CA' ? (language === 'pt' ? 'Canadá' : 'Canada') : null;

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

  return (
    <div className="min-h-screen bg-background pb-24">
      <PortalHeader title={t('profile')} />
      <div className="px-5 pt-2">
        {/* Avatar & name */}
        <div className="flex flex-col items-center mb-6">
          <button
            onClick={() => fileInputRef.current?.click()}
            className="relative group mb-3"
            disabled={uploading}
          >
            <Avatar className="h-24 w-24 border-4 border-primary/20">
              <AvatarImage src={avatarUrl} />
              <AvatarFallback className="bg-primary/10 text-primary font-bold text-2xl">{initials}</AvatarFallback>
            </Avatar>
            <div className="absolute inset-0 flex items-center justify-center rounded-full bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity">
              <Camera className="h-6 w-6 text-white" />
            </div>
          </button>
          <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarUpload} />
          <p className="text-xs text-muted-foreground mb-1">
            {uploading
              ? (language === 'pt' ? 'A carregar...' : 'Uploading...')
              : (language === 'pt' ? 'Toque para alterar foto' : 'Tap to change photo')}
          </p>
          <h2 className="text-xl font-bold text-foreground">{profile?.first_name} {profile?.last_name}</h2>
          <p className="text-sm text-muted-foreground">{t('customer')}</p>
        </div>

        {/* Info cards */}
        <div className="space-y-2 mb-5">
          {user?.email && (
            <div className="flex items-center gap-3 rounded-xl border border-border bg-card p-4">
              <Mail className="h-5 w-5 text-muted-foreground" />
              <div className="min-w-0 flex-1">
                <p className="text-xs text-muted-foreground">{t('email')}</p>
                <p className="text-sm font-medium text-foreground truncate">{user.email}</p>
              </div>
            </div>
          )}
          {profile?.phone && (
            <div className="flex items-center gap-3 rounded-xl border border-border bg-card p-4">
              <Phone className="h-5 w-5 text-muted-foreground" />
              <div className="min-w-0 flex-1">
                <p className="text-xs text-muted-foreground">{t('phone')}</p>
                <p className="text-sm font-medium text-foreground">{profile.phone}</p>
              </div>
            </div>
          )}
          {countryLabel && (
            <div className="flex items-center gap-3 rounded-xl border border-border bg-card p-4">
              <Globe className="h-5 w-5 text-muted-foreground" />
              <div className="min-w-0 flex-1">
                <p className="text-xs text-muted-foreground">{t('country')}</p>
                <p className="text-sm font-medium text-foreground">{countryLabel}</p>
              </div>
            </div>
          )}
        </div>

        {/* Menu */}
        <div className="space-y-2">
          <button
            onClick={() => navigate('/customer/payments')}
            className="flex w-full items-center gap-3 rounded-xl border border-border bg-card p-4 text-left hover:bg-accent"
          >
            <CreditCard className="h-5 w-5 text-muted-foreground" />
            <span className="font-medium text-foreground">{t('payments')}</span>
          </button>
          <button
            onClick={() => navigate('/customer/settings')}
            className="flex w-full items-center gap-3 rounded-xl border border-border bg-card p-4 text-left hover:bg-accent"
          >
            <Settings className="h-5 w-5 text-muted-foreground" />
            <span className="font-medium text-foreground">{t('settings')}</span>
          </button>
          <button
            onClick={() => navigate('/customer/addresses')}
            className="flex w-full items-center gap-3 rounded-xl border border-border bg-card p-4 text-left hover:bg-accent"
          >
            <MapPin className="h-5 w-5 text-muted-foreground" />
            <span className="font-medium text-foreground">{t('my_addresses')}</span>
          </button>
        </div>
      </div>
      <BottomNav />
    </div>
  );
};

export default CustomerProfile;
