import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/i18n/LanguageContext';
import UserAvatar from '@/components/UserAvatar';
import { Shield, Mail, Globe, Phone, Pencil, Check, X } from 'lucide-react';
import { FloatingInput } from '@/components/ui/FloatingInput';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

const AdminProfile = () => {
  const { user, profile, refreshProfile } = useAuth();
  const { t, language } = useLanguage();
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [firstName, setFirstName] = useState(profile?.first_name ?? '');
  const [lastName, setLastName] = useState(profile?.last_name ?? '');
  const [phone, setPhone] = useState(profile?.phone ?? '');

  const handleEdit = () => {
    setFirstName(profile?.first_name ?? '');
    setLastName(profile?.last_name ?? '');
    setPhone(profile?.phone ?? '');
    setEditing(true);
  };

  const handleCancel = () => setEditing(false);

  const handleSave = async () => {
    if (!firstName.trim() || !lastName.trim()) {
      toast.error(language === 'pt' ? 'Nome é obrigatório' : 'Name is required');
      return;
    }
    setSaving(true);
    const { error } = await supabase
      .from('profiles')
      .update({
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        phone: phone.trim() || null,
      })
      .eq('user_id', user!.id);

    if (error) {
      toast.error(language === 'pt' ? 'Erro ao salvar' : 'Failed to save');
    } else {
      toast.success(language === 'pt' ? 'Perfil atualizado' : 'Profile updated');
      await refreshProfile();
      setEditing(false);
    }
    setSaving(false);
  };

  return (
    <div className="px-1 pt-2">
      {/* Avatar & name */}
      <div className="flex flex-col items-center mb-8">
        <UserAvatar
          firstName={profile?.first_name}
          lastName={profile?.last_name}
          avatarUrl={profile?.avatar_url}
          size="lg"
          className="mb-3"
        />
        <h2 className="text-xl font-bold text-foreground">
          {profile?.first_name} {profile?.last_name}
        </h2>
        <div className="mt-1 flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1">
          <Shield className="h-3.5 w-3.5 text-primary" />
          <span className="text-xs font-semibold text-primary uppercase tracking-wide">
            {t('admin')}
          </span>
        </div>
      </div>

      {/* Edit / Save buttons */}
      <div className="flex justify-end mb-3 gap-2">
        {editing ? (
          <>
            <Button variant="ghost" size="sm" onClick={handleCancel} disabled={saving}>
              <X className="h-4 w-4 mr-1" />
              {language === 'pt' ? 'Cancelar' : 'Cancel'}
            </Button>
            <Button size="sm" onClick={handleSave} disabled={saving}>
              <Check className="h-4 w-4 mr-1" />
              {language === 'pt' ? 'Salvar' : 'Save'}
            </Button>
          </>
        ) : (
          <Button variant="outline" size="sm" onClick={handleEdit}>
            <Pencil className="h-4 w-4 mr-1" />
            {language === 'pt' ? 'Editar' : 'Edit'}
          </Button>
        )}
      </div>

      {/* Info cards / Edit form */}
      {editing ? (
        <div className="space-y-4">
          <FloatingInput
            label={language === 'pt' ? 'Primeiro Nome' : 'First Name'}
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
          />
          <FloatingInput
            label={language === 'pt' ? 'Último Nome' : 'Last Name'}
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
          />
          <FloatingInput
            label={language === 'pt' ? 'Telefone' : 'Phone'}
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
        </div>
      ) : (
        <div className="space-y-2">
          <div className="flex items-center gap-3 rounded-xl border border-border bg-card p-4">
            <Mail className="h-5 w-5 text-muted-foreground" />
            <div className="min-w-0 flex-1">
              <p className="text-xs text-muted-foreground">{t('email')}</p>
              <p className="truncate text-sm font-medium text-foreground">{user?.email}</p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-xl border border-border bg-card p-4">
            <Phone className="h-5 w-5 text-muted-foreground" />
            <div className="min-w-0 flex-1">
              <p className="text-xs text-muted-foreground">{language === 'pt' ? 'Telefone' : 'Phone'}</p>
              <p className="text-sm font-medium text-foreground">
                {profile?.phone || (language === 'pt' ? 'Não definido' : 'Not set')}
              </p>
            </div>
          </div>

          {profile?.country && (
            <div className="flex items-center gap-3 rounded-xl border border-border bg-card p-4">
              <Globe className="h-5 w-5 text-muted-foreground" />
              <div className="min-w-0 flex-1">
                <p className="text-xs text-muted-foreground">{t('country')}</p>
                <p className="text-sm font-medium text-foreground">
                  {profile.country === 'PT' ? t('portugal') : t('canada')}
                </p>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default AdminProfile;
