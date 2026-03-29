import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/i18n/LanguageContext';
import { updateProfile } from '@/services/profile-service';
import PortalHeader from '@/components/PortalHeader';
import BottomNav from '@/components/BottomNav';
import { FloatingInput } from '@/components/ui/FloatingInput';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { ArrowLeft, Save, Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const CustomerSettings = () => {
  const { profile, refreshProfile } = useAuth();
  const { t } = useLanguage();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [firstName, setFirstName] = useState(profile?.first_name || '');
  const [lastName, setLastName] = useState(profile?.last_name || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [lang, setLang] = useState(profile?.language || 'en');
  const [saving, setSaving] = useState(false);

  // # Uses service layer for profile updates
  const handleSave = async () => {
    if (!profile) return;
    setSaving(true);
    const { error } = await updateProfile(profile.user_id, {
      first_name: firstName.trim(),
      last_name: lastName.trim(),
      phone: phone.trim() || null,
      language: lang,
    });

    setSaving(false);
    if (error) {
      toast({ title: t('error'), description: error.message, variant: 'destructive' });
    } else {
      toast({ title: t('success') });
      await refreshProfile();
    }
  };

  return (
    <div className="min-h-[100dvh] pb-nav bg-background">
      <PortalHeader title={t('settings')} showBack />
      <div className="px-5 pt-2">

        <div className="space-y-4">
          <FloatingInput label={t('first_name')} value={firstName} onChange={e => setFirstName(e.target.value)} maxLength={50} />
          <FloatingInput label={t('last_name')} value={lastName} onChange={e => setLastName(e.target.value)} maxLength={50} />
          <FloatingInput label={t('phone')} type="tel" value={phone} onChange={e => setPhone(e.target.value)} maxLength={20} />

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

export default CustomerSettings;
