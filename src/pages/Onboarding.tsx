import { getErrorMessage } from '@/lib/utils';
import { useState } from 'react';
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
import { Phone, User, MapPin, ArrowLeft } from 'lucide-react';
import { cn } from '@/lib/utils';
import { getErrorMessage } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { PawPrint } from 'lucide-react';

const bedroomOptions = [
  { value: 0, labelKey: 'bachelor_studio' as const },
  { value: 1, labelKey: '1bed' as const },
  { value: 2, labelKey: '2bed' as const },
  { value: 3, labelKey: '3bed' as const },
  { value: 4, labelKey: '4bed' as const },
];

const Onboarding = () => {
  const [step, setStep] = useState(0);
  const { role, user, profile, refreshProfile } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [saving, setSaving] = useState(false);

  // Step 1: Personal details
  const [firstName, setFirstName] = useState(profile?.first_name || '');
  const [lastName, setLastName] = useState(profile?.last_name || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [gender, setGender] = useState<string>('');

  // Step 2: Address
  const [address, setAddress] = useState({
    label: role === 'provider' ? t('your_address') : t('home'),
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

  const canProceedStep1 = firstName.trim().length >= 1 && lastName.trim().length >= 1 && phone.trim().length >= 5 && gender;
  const canProceedStep2 = address.street.trim() && address.city.trim() && address.postal_code.trim();

  const handleComplete = async () => {
    if (!user) return;
    setSaving(true);

    try {
      // Save phone + gender to profile
      const { error: profileError } = await supabase
        .from('profiles')
        .update({ first_name: firstName.trim(), last_name: lastName.trim(), phone: phone.trim(), gender: gender as any })
        .eq('user_id', user.id);

      if (profileError) throw profileError;

      // Save address
      const { error: addressError } = await supabase.from('addresses').insert({
        user_id: user.id,
        label: address.label.trim() || (role === 'provider' ? 'My Address' : 'Home'),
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

      // Mark onboarding complete
      await supabase.from('profiles').update({ onboarding_completed: true }).eq('user_id', user.id);
      await refreshProfile();
      navigate(role === 'provider' ? '/provider' : '/customer');
    } catch (err: unknown) {
      toast({ title: t('error'), description: getErrorMessage(err), variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-background px-6 py-12">
      <div className="mx-auto w-full max-w-md">
        {/* Progress */}
        <div className="mb-2 flex items-center justify-between">
          {step > 0 && (
            <button onClick={() => setStep(0)} className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
              <ArrowLeft className="h-4 w-4" /> {t('back')}
            </button>
          )}
          <span className="ml-auto text-sm text-muted-foreground">
            {t('step')} {step + 1} {t('of')} 2
          </span>
        </div>

        <div className="mb-6 flex gap-2">
          <div className={cn('h-1.5 flex-1 rounded-full transition-colors', step >= 0 ? 'bg-primary' : 'bg-border')} />
          <div className={cn('h-1.5 flex-1 rounded-full transition-colors', step >= 1 ? 'bg-primary' : 'bg-border')} />
        </div>

        {/* Step 1: Personal Details */}
        {step === 0 && (
          <div className="space-y-6">
            <div>
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 mb-4">
                <User className="h-7 w-7 text-primary" />
              </div>
              <h2 className="text-2xl font-bold text-foreground">{t('personal_details')}</h2>
              <p className="text-sm text-muted-foreground mt-1">{t('personal_details_desc')}</p>
            </div>

            {/* First Name */}
            <div className="space-y-1.5">
              <Label>{t('first_name')} *</Label>
              <Input
                value={firstName}
                onChange={e => setFirstName(e.target.value)}
                placeholder={t('first_name')}
                maxLength={50}
              />
            </div>

            {/* Last Name */}
            <div className="space-y-1.5">
              <Label>{t('last_name')} *</Label>
              <Input
                value={lastName}
                onChange={e => setLastName(e.target.value)}
                placeholder={t('last_name')}
                maxLength={50}
              />
            </div>

            <div className="space-y-1.5">
              <Label>{t('phone')} *</Label>
              <div className="relative">
                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  type="tel"
                  value={phone}
                  onChange={e => setPhone(e.target.value)}
                  className="pl-10"
                  placeholder="+351 912 345 678"
                  maxLength={20}
                />
              </div>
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
                      gender === g
                        ? 'border-primary bg-primary/10 text-primary'
                        : 'border-border bg-card text-foreground hover:bg-accent'
                    )}
                  >
                    {t(g)}
                  </button>
                ))}
              </div>
            </div>

            <Button
              className="w-full rounded-xl py-6 text-base font-semibold"
              disabled={!canProceedStep1}
              onClick={() => setStep(1)}
            >
              {t('next')}
            </Button>
          </div>
        )}

        {/* Step 2: Address */}
        {step === 1 && (
          <div className="space-y-5">
            <div>
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 mb-4">
                <MapPin className="h-7 w-7 text-primary" />
              </div>
              <h2 className="text-2xl font-bold text-foreground">
                {role === 'provider' ? t('your_address') : t('home_address')}
              </h2>
              <p className="text-sm text-muted-foreground mt-1">{t('address_onboarding_desc')}</p>
            </div>

            {/* Label */}
            <div className="space-y-1.5">
              <Label>{t('address_label')}</Label>
              <Input
                value={address.label}
                onChange={e => setAddress(a => ({ ...a, label: e.target.value }))}
                placeholder={t('label_placeholder')}
                maxLength={50}
              />
            </div>

            {/* Country */}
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

            {/* Street */}
            <div className="space-y-1.5">
              <Label>{t('street')} *</Label>
              <Input value={address.street} onChange={e => setAddress(a => ({ ...a, street: e.target.value }))} maxLength={200} />
            </div>

            {/* City + Postal */}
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

            {/* Province (Canada) */}
            {address.country === 'CA' && (
              <div className="space-y-1.5">
                <Label>{t('state_province')}</Label>
                <Input value={address.state_province} onChange={e => setAddress(a => ({ ...a, state_province: e.target.value }))} maxLength={50} />
              </div>
            )}

            {/* Property details */}
            <div className="border-t border-border pt-4">
              <h3 className="text-sm font-semibold text-foreground mb-3">{t('property_details')}</h3>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>{t('property_type')}</Label>
                  <Select value={address.property_type} onValueChange={(v: 'apartment' | 'house') => setAddress(a => ({ ...a, property_type: v }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="apartment">{t('apartment')}</SelectItem>
                      <SelectItem value="house">{t('house')}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>{t('num_bedrooms')}</Label>
                  <Select value={String(address.num_bedrooms)} onValueChange={v => setAddress(a => ({ ...a, num_bedrooms: Number(v) }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {bedroomOptions.map(o => (
                        <SelectItem key={o.value} value={String(o.value)}>{t(o.labelKey)}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Pets */}
              <div className="mt-3 space-y-3">
                <div className="flex items-center justify-between rounded-xl border border-border p-3">
                  <div className="flex items-center gap-2">
                    <PawPrint className="h-4 w-4 text-muted-foreground" />
                    <Label className="cursor-pointer">{t('has_pets')}</Label>
                  </div>
                  <Switch checked={address.has_pets} onCheckedChange={v => setAddress(a => ({ ...a, has_pets: v }))} />
                </div>

                {address.has_pets && (
                  <div className="rounded-xl bg-accent/50 p-3 space-y-3">
                    <div className="space-y-1.5">
                      <Label>{t('pet_type')}</Label>
                      <Select value={address.pet_type} onValueChange={v => setAddress(a => ({ ...a, pet_type: v }))}>
                        <SelectTrigger><SelectValue placeholder={t('select')} /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="dog">{t('dog')}</SelectItem>
                          <SelectItem value="cat">{t('cat')}</SelectItem>
                          <SelectItem value="bird">{t('bird')}</SelectItem>
                          <SelectItem value="other">{t('other')}</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="flex items-center justify-between">
                      <Label className="cursor-pointer">{t('caged_or_free')}</Label>
                      <div className="flex items-center gap-2 text-sm">
                        <span className={cn(!address.pet_caged && 'text-primary font-medium')}>{t('pet_free')}</span>
                        <Switch checked={address.pet_caged} onCheckedChange={v => setAddress(a => ({ ...a, pet_caged: v }))} />
                        <span className={cn(address.pet_caged && 'text-primary font-medium')}>{t('pet_caged')}</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Instructions */}
            <div className="space-y-1.5">
              <Label>{t('instructions')} ({t('optional')})</Label>
              <Textarea
                value={address.instructions}
                onChange={e => setAddress(a => ({ ...a, instructions: e.target.value }))}
                placeholder={t('notes_placeholder')}
                maxLength={500}
                rows={3}
              />
            </div>

            <Button
              className="w-full rounded-xl py-6 text-base font-semibold"
              disabled={!canProceedStep2 || saving}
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

export default Onboarding;
