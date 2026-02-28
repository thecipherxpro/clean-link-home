import { useState, useRef } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/i18n/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import PortalHeader from '@/components/PortalHeader';
import BottomNav from '@/components/BottomNav';
import { FloatingInput } from '@/components/ui/FloatingInput';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useToast } from '@/hooks/use-toast';
import { Save, Loader2, Camera, Car, Bus, Bike, Footprints, PawPrint } from 'lucide-react';
import { cn } from '@/lib/utils';

const transportOptions = [
  { value: 'car', icon: Car },
  { value: 'bus', icon: Bus },
  { value: 'bicycle', icon: Bike },
  { value: 'walk', icon: Footprints },
] as const;

const ProviderSettings = () => {
  const { user, profile, refreshProfile } = useAuth();
  const { t, language } = useLanguage();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [firstName, setFirstName] = useState(profile?.first_name || '');
  const [lastName, setLastName] = useState(profile?.last_name || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [bio, setBio] = useState(profile?.bio || '');
  const [lang, setLang] = useState(profile?.language || 'en');
  const [transport, setTransport] = useState(profile?.transport || '');
  const [okWithPets, setOkWithPets] = useState(profile?.ok_with_pets ?? true);
  const [yearsExperience, setYearsExperience] = useState(profile?.years_experience?.toString() || '');
  const [avatarUrl, setAvatarUrl] = useState(profile?.avatar_url || '');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const initials = `${(firstName[0] || '').toUpperCase()}${(lastName[0] || '').toUpperCase()}` || '?';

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
    setAvatarUrl(`${publicUrl}?t=${Date.now()}`);
    setUploading(false);
  };

  const transportLabel = (value: string) => {
    if (language === 'pt') {
      return value === 'car' ? 'Carro' : value === 'bus' ? 'Autocarro' : value === 'bicycle' ? 'Bicicleta' : 'A pé';
    }
    return value === 'car' ? 'Car' : value === 'bus' ? 'Bus' : value === 'bicycle' ? 'Bicycle' : 'Walk';
  };

  const handleSave = async () => {
    if (!profile) return;
    setSaving(true);
    const { error } = await supabase.from('profiles').update({
      first_name: firstName.trim(),
      last_name: lastName.trim(),
      phone: phone.trim() || null,
      bio: bio.trim() || null,
      language: lang,
      transport: transport || null,
      ok_with_pets: okWithPets,
      years_experience: yearsExperience ? parseInt(yearsExperience) : null,
      avatar_url: avatarUrl || null,
    }).eq('user_id', profile.user_id);

    setSaving(false);
    if (error) {
      toast({ title: t('error'), description: error.message, variant: 'destructive' });
    } else {
      toast({ title: t('success') });
      await refreshProfile();
    }
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      <PortalHeader title={t('settings')} showBack />
      <div className="px-5 pt-2">
        {/* Avatar */}
        <div className="flex flex-col items-center mb-6">
          <button
            onClick={() => fileInputRef.current?.click()}
            className="relative group"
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
          <p className="text-xs text-muted-foreground mt-2">
            {uploading
              ? (language === 'pt' ? 'A carregar...' : 'Uploading...')
              : (language === 'pt' ? 'Toque para alterar foto' : 'Tap to change photo')}
          </p>
        </div>

        <div className="space-y-4">
          <FloatingInput label={t('first_name')} value={firstName} onChange={e => setFirstName(e.target.value)} maxLength={50} />
          <FloatingInput label={t('last_name')} value={lastName} onChange={e => setLastName(e.target.value)} maxLength={50} />
          <FloatingInput label={t('phone')} type="tel" value={phone} onChange={e => setPhone(e.target.value)} maxLength={20} />

          <div className="space-y-1.5">
            <Label>Bio</Label>
            <Textarea value={bio} onChange={e => setBio(e.target.value)} placeholder={language === 'pt' ? 'Conte sobre a sua experiência...' : 'Tell customers about yourself...'} maxLength={500} rows={4} className="rounded-xl" />
            <p className="text-xs text-muted-foreground text-right">{bio.length}/500</p>
          </div>

          {/* Transport */}
          <div className="space-y-2">
            <Label>{language === 'pt' ? 'Transporte' : 'Transport'}</Label>
            <div className="grid grid-cols-2 gap-2">
              {transportOptions.map(opt => {
                const Icon = opt.icon;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setTransport(opt.value)}
                    className={cn(
                      'flex items-center gap-3 rounded-xl border p-3 text-sm font-medium transition-colors',
                      transport === opt.value
                        ? 'border-primary bg-primary/10 text-primary'
                        : 'border-border bg-card text-foreground hover:bg-accent'
                    )}
                  >
                    <Icon className="h-5 w-5" />
                    {transportLabel(opt.value)}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Pets toggle */}
          <div className="flex items-center justify-between rounded-xl border border-border p-4">
            <div className="flex items-center gap-3">
              <PawPrint className="h-5 w-5 text-muted-foreground" />
              <div>
                <p className="text-sm font-medium text-foreground">
                  {language === 'pt' ? 'OK com animais?' : 'OK with pets?'}
                </p>
              </div>
            </div>
            <Switch checked={okWithPets} onCheckedChange={setOkWithPets} />
          </div>

          {/* Years experience */}
          <div className="space-y-1.5">
            <Label>{language === 'pt' ? 'Anos de Experiência' : 'Years of Experience'}</Label>
            <Select value={yearsExperience} onValueChange={setYearsExperience}>
              <SelectTrigger className="rounded-xl"><SelectValue placeholder={t('select')} /></SelectTrigger>
              <SelectContent>
                <SelectItem value="0">{language === 'pt' ? 'Sem experiência' : 'No experience'}</SelectItem>
                <SelectItem value="1">1 {language === 'pt' ? 'ano' : 'year'}</SelectItem>
                <SelectItem value="2">2 {language === 'pt' ? 'anos' : 'years'}</SelectItem>
                <SelectItem value="3">3 {language === 'pt' ? 'anos' : 'years'}</SelectItem>
                <SelectItem value="5">5+ {language === 'pt' ? 'anos' : 'years'}</SelectItem>
                <SelectItem value="10">10+ {language === 'pt' ? 'anos' : 'years'}</SelectItem>
                <SelectItem value="20">20+ {language === 'pt' ? 'anos' : 'years'}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Language */}
          <div className="space-y-1.5">
            <Label>{t('language')}</Label>
            <Select value={lang} onValueChange={setLang}>
              <SelectTrigger className="rounded-xl"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="en">English</SelectItem>
                <SelectItem value="pt">Português</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Button onClick={handleSave} disabled={saving} className="w-full gap-2 rounded-xl h-12">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            {t('save')}
          </Button>
        </div>
      </div>
      <BottomNav />
    </div>
  );
};

export default ProviderSettings;
