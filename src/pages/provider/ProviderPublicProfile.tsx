import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useLanguage } from '@/i18n/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { ArrowLeft, MapPin, Star } from 'lucide-react';

interface ProviderProfile {
  first_name: string;
  last_name: string;
  bio: string | null;
  avatar_url: string | null;
  country: string | null;
  phone: string | null;
}

const ProviderPublicProfile = () => {
  const { t } = useLanguage();
  const { userId } = useParams();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<ProviderProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      if (!userId) return;
      const { data } = await supabase
        .from('profiles')
        .select('first_name, last_name, bio, avatar_url, country, phone')
        .eq('user_id', userId)
        .single();
      setProfile(data);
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

        {profile.bio && (
          <div className="rounded-2xl border border-border bg-card p-4 mb-4">
            <h3 className="text-sm font-semibold text-muted-foreground mb-2 uppercase tracking-wide">About</h3>
            <p className="text-foreground">{profile.bio}</p>
          </div>
        )}

        <div className="rounded-2xl border border-border bg-card p-4">
          <h3 className="text-sm font-semibold text-muted-foreground mb-2 uppercase tracking-wide">Details</h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">{t('phone')}</span>
              <span className="text-foreground">{profile.phone || '—'}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProviderPublicProfile;
