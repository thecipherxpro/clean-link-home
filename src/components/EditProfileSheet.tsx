import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/i18n/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { X, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

const genderOptions = [
  { value: 'female', en: 'Female', pt: 'Feminino' },
  { value: 'male', en: 'Male', pt: 'Masculino' },
  { value: 'other', en: 'Non-binary', pt: 'Não-binário' },
  { value: 'prefer_not', en: 'Prefer not to say', pt: 'Prefiro não dizer' },
];

const languageOptions = [
  { value: 'english', en: 'English', pt: 'Inglês' },
  { value: 'portuguese', en: 'Portuguese', pt: 'Português' },
  { value: 'french', en: 'French', pt: 'Francês' },
  { value: 'spanish', en: 'Spanish', pt: 'Espanhol' },
];

const cleaningTypeOptions = [
  { value: 'residential', en: 'Residential', pt: 'Residencial' },
  { value: 'commercial', en: 'Commercial', pt: 'Comercial' },
  { value: 'deep_clean', en: 'Deep Clean', pt: 'Limpeza Profunda' },
  { value: 'move_out', en: 'Move-out / Move-in', pt: 'Mudança' },
  { value: 'post_construction', en: 'Post-construction', pt: 'Pós-obra' },
];

const commuteOptions = [
  { value: 'car', en: 'Car', pt: 'Carro' },
  { value: 'bus', en: 'Bus', pt: 'Autocarro' },
  { value: 'bicycle', en: 'Bicycle', pt: 'Bicicleta' },
  { value: 'walk', en: 'Walk', pt: 'A pé' },
];

interface EditProfileSheetProps {
  onClose: () => void;
}

const ChipToggle = ({
  label,
  selected,
  onToggle,
}: {
  label: string;
  selected: boolean;
  onToggle: () => void;
}) => (
  <button
    type="button"
    onClick={onToggle}
    className={cn(
      'rounded-full px-4 py-2 text-sm font-medium border transition-colors',
      selected
        ? 'bg-foreground text-background border-foreground'
        : 'bg-background text-foreground border-border'
    )}
  >
    {label}
  </button>
);

const EditProfileSheet = ({ onClose }: EditProfileSheetProps) => {
  const { profile, refreshProfile } = useAuth();
  const { language } = useLanguage();
  const { toast } = useToast();
  const pt = language === 'pt';

  const [bio, setBio] = useState(profile?.bio || '');
  const [gender, setGender] = useState<string>(profile?.gender || '');
  const [languagesSpoken, setLanguagesSpoken] = useState<string[]>(
    (profile as any)?.languages_spoken || []
  );
  const [yearsExperience, setYearsExperience] = useState(
    profile?.years_experience?.toString() || '0'
  );
  const [okWithPets, setOkWithPets] = useState(profile?.ok_with_pets ?? true);
  const [cleaningTypes, setCleaningTypes] = useState<string[]>(
    (profile as any)?.cleaning_types || []
  );
  const [transport, setTransport] = useState<string[]>(
    profile?.transport ? profile.transport.split(',') : []
  );
  const [saving, setSaving] = useState(false);

  const toggleArray = (arr: string[], value: string) =>
    arr.includes(value) ? arr.filter((v) => v !== value) : [...arr, value];

  const handleSave = async () => {
    if (!profile) return;
    setSaving(true);
    const { error } = await supabase
      .from('profiles')
      .update({
        bio: bio.trim() || null,
        gender: gender === 'prefer_not' ? null : (gender as any) || null,
        languages_spoken: languagesSpoken,
        years_experience: yearsExperience ? parseInt(yearsExperience) : null,
        ok_with_pets: okWithPets,
        cleaning_types: cleaningTypes,
        transport: transport.length > 0 ? transport.join(',') : null,
      })
      .eq('user_id', profile.user_id);

    setSaving(false);
    if (error) {
      toast({ title: pt ? 'Erro' : 'Error', description: error.message, variant: 'destructive' });
    } else {
      toast({ title: pt ? 'Guardado' : 'Saved' });
      await refreshProfile();
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-background overflow-y-auto">
      {/* Header */}
      <div className="sticky top-0 z-10 flex items-center justify-between px-5 py-4 bg-background border-b border-border">
        <button onClick={onClose} className="p-1">
          <X className="h-5 w-5 text-foreground" />
        </button>
        <h2 className="text-base font-bold text-foreground">
          {pt ? 'Editar Perfil' : 'Edit Profile'}
        </h2>
        <button
          onClick={handleSave}
          disabled={saving}
          className="text-sm font-semibold text-primary"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : pt ? 'Guardar' : 'Save'}
        </button>
      </div>

      <div className="px-5 py-6 space-y-7 pb-20">
        {/* Bio */}
        <div className="space-y-2">
          <Label className="text-sm font-medium text-foreground">Bio</Label>
          <Textarea
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder={pt ? 'Conte sobre a sua experiência...' : 'Tell customers about yourself...'}
            maxLength={500}
            rows={4}
            className="rounded-xl border-border bg-muted/30"
          />
        </div>

        {/* Gender */}
        <div className="space-y-2.5">
          <Label className="text-sm font-medium text-foreground">
            {pt ? 'Género' : 'Gender'}
          </Label>
          <div className="flex flex-wrap gap-2">
            {genderOptions.map((opt) => (
              <ChipToggle
                key={opt.value}
                label={pt ? opt.pt : opt.en}
                selected={gender === opt.value}
                onToggle={() => setGender(gender === opt.value ? '' : opt.value)}
              />
            ))}
          </div>
        </div>

        {/* Languages Spoken */}
        <div className="space-y-2.5">
          <Label className="text-sm font-medium text-foreground">
            {pt ? 'Idiomas Falados' : 'Languages Spoken'}
          </Label>
          <div className="flex flex-wrap gap-2">
            {languageOptions.map((opt) => (
              <ChipToggle
                key={opt.value}
                label={pt ? opt.pt : opt.en}
                selected={languagesSpoken.includes(opt.value)}
                onToggle={() => setLanguagesSpoken(toggleArray(languagesSpoken, opt.value))}
              />
            ))}
          </div>
        </div>

        {/* Years of Experience */}
        <div className="space-y-2">
          <Label className="text-sm font-medium text-foreground">
            {pt ? 'Anos de Experiência' : 'Years of Experience'}
          </Label>
          <div className="flex items-center gap-3">
            <input
              type="number"
              min="0"
              max="50"
              value={yearsExperience}
              onChange={(e) => setYearsExperience(e.target.value)}
              className="w-20 rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
            <span className="text-sm text-muted-foreground">
              {pt ? 'anos' : 'years'}
            </span>
          </div>
        </div>

        {/* Pet Friendly */}
        <div className="flex items-center justify-between">
          <Label className="text-sm font-medium text-foreground">
            {pt ? 'Pet Friendly' : 'Pet Friendly'}
          </Label>
          <Switch checked={okWithPets} onCheckedChange={setOkWithPets} />
        </div>

        {/* Cleaning Types */}
        <div className="space-y-2.5">
          <Label className="text-sm font-medium text-foreground">
            {pt ? 'Tipos de Limpeza' : 'Cleaning Types'}
          </Label>
          <div className="flex flex-wrap gap-2">
            {cleaningTypeOptions.map((opt) => (
              <ChipToggle
                key={opt.value}
                label={pt ? opt.pt : opt.en}
                selected={cleaningTypes.includes(opt.value)}
                onToggle={() => setCleaningTypes(toggleArray(cleaningTypes, opt.value))}
              />
            ))}
          </div>
        </div>

        {/* Commute Methods */}
        <div className="space-y-2.5">
          <Label className="text-sm font-medium text-foreground">
            {pt ? 'Meios de Transporte' : 'Commute Methods'}
          </Label>
          <div className="flex flex-wrap gap-2">
            {commuteOptions.map((opt) => (
              <ChipToggle
                key={opt.value}
                label={pt ? opt.pt : opt.en}
                selected={transport.includes(opt.value)}
                onToggle={() => setTransport(toggleArray(transport, opt.value))}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default EditProfileSheet;
