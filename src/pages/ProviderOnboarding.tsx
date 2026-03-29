import { getErrorMessage } from '@/lib/utils';
import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/i18n/LanguageContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { supabase } from '@/integrations/supabase/client';
import { Camera, User, MapPin, ArrowLeft, Briefcase, Car, Bus, Bike, Footprints, PawPrint } from 'lucide-react';
import { cn } from '@/lib/utils';
import { getErrorMessage } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

const STEPS = [
  { icon: Camera, labelKey: 'profile_photo' },
  { icon: User, labelKey: 'personal_details' },
  { icon: Briefcase, labelKey: 'work_preferences' },
  { icon: MapPin, labelKey: 'your_address' },
] as const;

const transportOptions = [
  { value: 'car', icon: Car, labelKey: 'transport_car' },
  { value: 'bus', icon: Bus, labelKey: 'transport_bus' },
  { value: 'bicycle', icon: Bike, labelKey: 'transport_bicycle' },
  { value: 'walk', icon: Footprints, labelKey: 'transport_walk' },
] as const;

const ProviderOnboarding = () => {
  const [step, setStep] = useState(0);
  const { user, profile, refreshProfile } = useAuth();
  const { t, language } = useLanguage();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Step 0: Avatar + Bio
  const [avatarUrl, setAvatarUrl] = useState(profile?.avatar_url || '');
  const [uploading, setUploading] = useState(false);
  const [bio, setBio] = useState(profile?.bio || '');

  // Step 1: Personal details
  const [firstName, setFirstName] = useState(profile?.first_name || '');
  const [lastName, setLastName] = useState(profile?.last_name || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [gender, setGender] = useState<string>('');

  // Step 2: Work preferences
  const [transport, setTransport] = useState<string>('');
  const [okWithPets, setOkWithPets] = useState(true);
  const [yearsExperience, setYearsExperience] = useState<string>('');

  // Step 3: Address
  const [address, setAddress] = useState({
    label: language === 'pt' ? 'O Meu Endereço' : 'My Address',
    street: '',
    city: '',
    postal_code: '',
    state_province: '',
    country: (profile?.country || 'PT') as 'PT' | 'CA',
    property_type: 'apartment' as 'apartment' | 'house',
    num_bedrooms: 1,
    has_pets: false,
    pet_type: '',
    pet_caged: false,
    instructions: '',
  });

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

  const canStep0 = true; // avatar + bio are optional
  const canStep1 = firstName.trim().length >= 1 && lastName.trim().length >= 1 && phone.trim().length >= 5 && gender;
  const canStep2 = transport !== '';
  const canStep3 = address.street.trim() && address.city.trim() && address.postal_code.trim();

  const canNext = [canStep0, canStep1, canStep2, canStep3][step];

  const handleComplete = async () => {
    if (!user) return;
    setSaving(true);

    try {
      const { error: profileError } = await supabase
        .from('profiles')
        .update({
          first_name: firstName.trim(),
          last_name: lastName.trim(),
          phone: phone.trim(),
          gender: gender as any,
          bio: bio.trim() || null,
          avatar_url: avatarUrl || null,
          transport,
          ok_with_pets: okWithPets,
          years_experience: yearsExperience ? parseInt(yearsExperience) : null,
          onboarding_completed: true,
        })
        .eq('user_id', user.id);

      if (profileError) throw profileError;

      const { error: addressError } = await supabase.from('addresses').insert({
        user_id: user.id,
        label: address.label.trim() || 'My Address',
        street: address.street.trim(),
        city: address.city.trim(),
        postal_code: address.postal_code.trim(),
        state_province: address.state_province.trim() || null,
        country: address.country,
        property_type: address.property_type,
        num_bedrooms: address.num_bedrooms,
        has_pets: address.has_pets,
        pet_type: address.has_pets ? address.pet_type || null : null,
        pet_caged: address.has_pets ? address.pet_caged : false,
        instructions: address.instructions.trim() || null,
        is_self: true,
      });

      if (addressError) throw addressError;

      await refreshProfile();
      navigate('/provider');
    } catch (err: unknown) {
      toast({ title: t('error'), description: getErrorMessage(err), variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  const initials = `${(firstName[0] || '').toUpperCase()}${(lastName[0] || '').toUpperCase()}` || '?';

  return (
    <div className="flex min-h-screen flex-col bg-background px-6 py-12">
      <div className="mx-auto w-full max-w-md">
        {/* Progress */}
        <div className="mb-2 flex items-center justify-between">
          {step > 0 && (
            <button onClick={() => setStep(s => s - 1)} className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
              <ArrowLeft className="h-4 w-4" /> {t('back')}
            </button>
          )}
          <span className="ml-auto text-sm text-muted-foreground">
            {t('step')} {step + 1} {t('of')} 4
          </span>
        </div>

        <div className="mb-6 flex gap-2">
          {STEPS.map((_, i) => (
            <div key={i} className={cn('h-1.5 flex-1 rounded-full transition-colors', step >= i ? 'bg-primary' : 'bg-border')} />
          ))}
        </div>

        {/* Step 0: Avatar + Bio */}
        {step === 0 && (
          <div className="space-y-6">
            <div>
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 mb-4">
                <Camera className="h-7 w-7 text-primary" />
              </div>
              <h2 className="text-2xl font-bold text-foreground">
                {language === 'pt' ? 'Foto de Perfil e Bio' : 'Profile Photo & Bio'}
              </h2>
              <p className="text-sm text-muted-foreground mt-1">
                {language === 'pt' ? 'Ajude os clientes a conhecê-lo melhor' : 'Help customers get to know you'}
              </p>
            </div>

            <div className="flex flex-col items-center gap-4">
              <button
                onClick={() => fileInputRef.current?.click()}
                className="relative group"
                disabled={uploading}
              >
                <Avatar className="h-28 w-28 border-4 border-primary/20">
                  <AvatarImage src={avatarUrl} />
                  <AvatarFallback className="bg-primary/10 text-primary font-bold text-3xl">{initials}</AvatarFallback>
                </Avatar>
                <div className="absolute inset-0 flex items-center justify-center rounded-full bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Camera className="h-8 w-8 text-white" />
                </div>
              </button>
              <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarUpload} />
              <p className="text-xs text-muted-foreground">
                {uploading
                  ? (language === 'pt' ? 'A carregar...' : 'Uploading...')
                  : (language === 'pt' ? 'Toque para adicionar foto' : 'Tap to add photo')}
              </p>
            </div>

            <div className="space-y-1.5">
              <Label>Bio ({language === 'pt' ? 'opcional' : 'optional'})</Label>
              <Textarea
                value={bio}
                onChange={e => setBio(e.target.value)}
                placeholder={language === 'pt' ? 'Conte um pouco sobre a sua experiência...' : 'Tell us about your experience...'}
                maxLength={500}
                rows={4}
                className="rounded-xl"
              />
              <p className="text-xs text-muted-foreground text-right">{bio.length}/500</p>
            </div>

            <Button className="w-full rounded-xl py-6 text-base font-semibold" onClick={() => setStep(1)}>
              {t('next')}
            </Button>
          </div>
        )}

        {/* Step 1: Personal Details */}
        {step === 1 && (
          <div className="space-y-6">
            <div>
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 mb-4">
                <User className="h-7 w-7 text-primary" />
              </div>
              <h2 className="text-2xl font-bold text-foreground">{t('personal_details')}</h2>
              <p className="text-sm text-muted-foreground mt-1">{t('personal_details_desc')}</p>
            </div>

            <div className="space-y-1.5">
              <Label>{t('first_name')} *</Label>
              <Input value={firstName} onChange={e => setFirstName(e.target.value)} placeholder={t('first_name')} maxLength={50} />
            </div>
            <div className="space-y-1.5">
              <Label>{t('last_name')} *</Label>
              <Input value={lastName} onChange={e => setLastName(e.target.value)} placeholder={t('last_name')} maxLength={50} />
            </div>
            <div className="space-y-1.5">
              <Label>{t('phone')} *</Label>
              <Input type="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder="+351 912 345 678" maxLength={20} />
            </div>
            <div className="space-y-2">
              <Label>{t('gender')} *</Label>
              <div className="grid grid-cols-3 gap-2">
                {(['male', 'female', 'other'] as const).map(g => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setGender(g)}
                    className={cn(
                      'rounded-xl border p-3 text-sm font-medium transition-colors',
                      gender === g ? 'border-primary bg-primary/10 text-primary' : 'border-border bg-card text-foreground hover:bg-accent'
                    )}
                  >
                    {t(g)}
                  </button>
                ))}
              </div>
            </div>

            <Button className="w-full rounded-xl py-6 text-base font-semibold" disabled={!canStep1} onClick={() => setStep(2)}>
              {t('next')}
            </Button>
          </div>
        )}

        {/* Step 2: Work Preferences */}
        {step === 2 && (
          <div className="space-y-6">
            <div>
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 mb-4">
                <Briefcase className="h-7 w-7 text-primary" />
              </div>
              <h2 className="text-2xl font-bold text-foreground">
                {language === 'pt' ? 'Preferências de Trabalho' : 'Work Preferences'}
              </h2>
              <p className="text-sm text-muted-foreground mt-1">
                {language === 'pt' ? 'Diga-nos como trabalha' : 'Tell us how you work'}
              </p>
            </div>

            <div className="space-y-2">
              <Label>{language === 'pt' ? 'Transporte' : 'Transport'} *</Label>
              <div className="grid grid-cols-2 gap-2">
                {transportOptions.map(opt => {
                  const Icon = opt.icon;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setTransport(opt.value)}
                      className={cn(
                        'flex items-center gap-3 rounded-xl border p-4 text-sm font-medium transition-colors',
                        transport === opt.value
                          ? 'border-primary bg-primary/10 text-primary'
                          : 'border-border bg-card text-foreground hover:bg-accent'
                      )}
                    >
                      <Icon className="h-5 w-5" />
                      {language === 'pt'
                        ? opt.value === 'car' ? 'Carro' : opt.value === 'bus' ? 'Autocarro' : opt.value === 'bicycle' ? 'Bicicleta' : 'A pé'
                        : opt.value === 'car' ? 'Car' : opt.value === 'bus' ? 'Bus' : opt.value === 'bicycle' ? 'Bicycle' : 'Walk'}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-border p-4">
              <div className="flex items-center gap-3">
                <PawPrint className="h-5 w-5 text-muted-foreground" />
                <div>
                  <p className="text-sm font-medium text-foreground">
                    {language === 'pt' ? 'OK com animais de estimação?' : 'OK with pets?'}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {language === 'pt' ? 'Trabalha em casas com animais' : 'Work in homes with pets'}
                  </p>
                </div>
              </div>
              <Switch checked={okWithPets} onCheckedChange={setOkWithPets} />
            </div>

            <div className="space-y-1.5">
              <Label>{language === 'pt' ? 'Anos de Experiência' : 'Years of Experience'}</Label>
              <Select value={yearsExperience} onValueChange={setYearsExperience}>
                <SelectTrigger><SelectValue placeholder={t('select')} /></SelectTrigger>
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

            <Button className="w-full rounded-xl py-6 text-base font-semibold" disabled={!canStep2} onClick={() => setStep(3)}>
              {t('next')}
            </Button>
          </div>
        )}

        {/* Step 3: Address */}
        {step === 3 && (
          <div className="space-y-5">
            <div>
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 mb-4">
                <MapPin className="h-7 w-7 text-primary" />
              </div>
              <h2 className="text-2xl font-bold text-foreground">{t('your_address')}</h2>
              <p className="text-sm text-muted-foreground mt-1">
                {language === 'pt' ? 'Para verificação e segurança (não partilhado com clientes)' : 'For verification and security (not shared with customers)'}
              </p>
            </div>

            <div className="space-y-1.5">
              <Label>{t('country')}</Label>
              <Select value={address.country} onValueChange={(v: 'PT' | 'CA') => setAddress(a => ({ ...a, country: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="PT">🇵🇹 {t('portugal')}</SelectItem>
                  <SelectItem value="CA">🇨🇦 {t('canada')}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>{t('street')} *</Label>
              <Input value={address.street} onChange={e => setAddress(a => ({ ...a, street: e.target.value }))} maxLength={200} />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>{t('city')} *</Label>
                <Input value={address.city} onChange={e => setAddress(a => ({ ...a, city: e.target.value }))} maxLength={100} />
              </div>
              <div className="space-y-1.5">
                <Label>{t('postal_code')} *</Label>
                <Input
                  value={address.postal_code}
                  onChange={e => setAddress(a => ({ ...a, postal_code: e.target.value }))}
                  placeholder={address.country === 'PT' ? '1000-001' : 'A1A 1A1'}
                  maxLength={10}
                />
              </div>
            </div>

            {address.country === 'CA' && (
              <div className="space-y-1.5">
                <Label>{t('state_province')}</Label>
                <Input value={address.state_province} onChange={e => setAddress(a => ({ ...a, state_province: e.target.value }))} maxLength={50} />
              </div>
            )}

            <Button
              className="w-full rounded-xl py-6 text-base font-semibold"
              disabled={!canStep3 || saving}
              onClick={handleComplete}
            >
              {saving ? t('loading') : t('get_started')}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};

export default ProviderOnboarding;
