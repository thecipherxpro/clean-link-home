import { useState, useEffect } from 'react';
import { useLanguage } from '@/i18n/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import PortalHeader from '@/components/PortalHeader';
import BottomNav from '@/components/BottomNav';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { useToast } from '@/hooks/use-toast';
import { Plus, MapPin, Home, Building2, PawPrint, Pencil, Trash2, ArrowLeft, User } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import type { Tables } from '@/integrations/supabase/types';

type Address = Tables<'addresses'>;

const bedroomOptions = [
  { value: 0, labelKey: 'bachelor_studio' as const },
  { value: 1, labelKey: '1bed' as const },
  { value: 2, labelKey: '2bed' as const },
  { value: 3, labelKey: '3bed' as const },
  { value: 4, labelKey: '4bed' as const },
];

const emptyForm = {
  label: '',
  street: '',
  city: '',
  postal_code: '',
  state_province: '',
  country: '' as 'PT' | 'CA',
  property_type: 'apartment' as 'apartment' | 'house',
  num_bedrooms: 1,
  has_pets: false,
  pet_type: '',
  pet_caged: false,
  instructions: '',
  is_self: true,
  contact_name: '',
  contact_phone: '',
};

const CustomerAddresses = () => {
  const { t } = useLanguage();
  const { user, profile } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ ...emptyForm });
  const [saving, setSaving] = useState(false);

  const fetchAddresses = async () => {
    if (!user) return;
    const { data } = await supabase
      .from('addresses')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: true });
    setAddresses(data || []);
    setLoading(false);
  };

  useEffect(() => { fetchAddresses(); }, [user]);

  const openNew = () => {
    if (addresses.length >= 5) {
      toast({ title: t('max_addresses'), variant: 'destructive' });
      return;
    }
    setEditingId(null);
    setForm({ ...emptyForm, country: profile?.country || 'PT' });
    setDialogOpen(true);
  };

  const openEdit = (addr: Address) => {
    setEditingId(addr.id);
    setForm({
      label: addr.label,
      street: addr.street,
      city: addr.city,
      postal_code: addr.postal_code,
      state_province: addr.state_province || '',
      country: addr.country as 'PT' | 'CA',
      property_type: addr.property_type as 'apartment' | 'house',
      num_bedrooms: addr.num_bedrooms,
      has_pets: addr.has_pets,
      pet_type: (addr as any).pet_type || '',
      pet_caged: (addr as any).pet_caged || false,
      instructions: addr.instructions || '',
      is_self: addr.is_self,
      contact_name: addr.contact_name || '',
      contact_phone: addr.contact_phone || '',
    });
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (!user) return;
    if (!form.label.trim() || !form.street.trim() || !form.city.trim() || !form.postal_code.trim()) {
      toast({ title: t('required'), variant: 'destructive' });
      return;
    }
    if (!form.is_self && (!form.contact_name.trim() || !form.contact_phone.trim())) {
      toast({ title: t('contact_details') + ' ' + t('required'), variant: 'destructive' });
      return;
    }

    setSaving(true);
    const payload = {
      user_id: user.id,
      label: form.label.trim(),
      street: form.street.trim(),
      city: form.city.trim(),
      postal_code: form.postal_code.trim(),
      state_province: form.state_province.trim() || null,
      country: form.country,
      property_type: form.property_type,
      num_bedrooms: form.num_bedrooms,
      has_pets: form.has_pets,
      pet_type: form.has_pets ? form.pet_type || null : null,
      pet_caged: form.has_pets ? form.pet_caged : false,
      instructions: form.instructions.trim() || null,
      is_self: form.is_self,
      contact_name: form.is_self ? null : form.contact_name.trim(),
      contact_phone: form.is_self ? null : form.contact_phone.trim(),
    };

    let error;
    if (editingId) {
      ({ error } = await supabase.from('addresses').update(payload).eq('id', editingId));
    } else {
      ({ error } = await supabase.from('addresses').insert(payload));
    }

    setSaving(false);
    if (error) {
      toast({ title: t('error'), description: error.message, variant: 'destructive' });
    } else {
      toast({ title: t('address_saved') });
      setDialogOpen(false);
      fetchAddresses();
    }
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from('addresses').delete().eq('id', id);
    if (!error) {
      toast({ title: t('address_deleted') });
      fetchAddresses();
    }
  };

  const getBedroomLabel = (num: number) => {
    const opt = bedroomOptions.find(o => o.value === num);
    return opt ? t(opt.labelKey) : `${num}`;
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      <div className="px-5 pt-12">
        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <button onClick={() => navigate(-1)} className="flex h-9 w-9 items-center justify-center rounded-xl bg-card border border-border">
            <ArrowLeft className="h-4 w-4" />
          </button>
          <h1 className="text-2xl font-bold text-foreground">{t('my_addresses')}</h1>
        </div>

        {/* Address Cards */}
        {loading ? (
          <div className="space-y-3">
            {[1,2].map(i => <div key={i} className="h-24 rounded-2xl bg-muted animate-pulse" />)}
          </div>
        ) : addresses.length === 0 ? (
          <div className="rounded-2xl border border-border bg-card p-8 text-center">
            <MapPin className="mx-auto mb-2 h-10 w-10 text-muted-foreground/40" />
            <p className="text-sm text-muted-foreground">{t('no_addresses')}</p>
          </div>
        ) : (
          <div className="space-y-3">
            {addresses.map(addr => (
              <div key={addr.id} className="rounded-2xl border border-border bg-card p-4">
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 mt-0.5">
                      {addr.property_type === 'house' ? <Home className="h-5 w-5 text-primary" /> : <Building2 className="h-5 w-5 text-primary" />}
                    </div>
                    <div>
                      <p className="font-semibold text-foreground">{addr.label}</p>
                      <p className="text-sm text-muted-foreground">{addr.street}, {addr.city}</p>
                      <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                        <span>{getBedroomLabel(addr.num_bedrooms)}</span>
                        {addr.has_pets && <PawPrint className="h-3.5 w-3.5 text-warning" />}
                        {!addr.is_self && <User className="h-3.5 w-3.5 text-primary" />}
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => openEdit(addr)} className="p-2 rounded-lg hover:bg-accent"><Pencil className="h-4 w-4 text-muted-foreground" /></button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <button className="p-2 rounded-lg hover:bg-destructive/10"><Trash2 className="h-4 w-4 text-destructive" /></button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>{t('delete')} "{addr.label}"?</AlertDialogTitle>
                          <AlertDialogDescription>{t('delete_address_confirm')}</AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>{t('cancel')}</AlertDialogCancel>
                          <AlertDialogAction onClick={() => handleDelete(addr.id)} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">{t('delete')}</AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Add Button */}
        {addresses.length < 5 && (
          <Button onClick={openNew} className="mt-4 w-full gap-2 rounded-xl">
            <Plus className="h-4 w-4" /> {t('add_address')}
          </Button>
        )}
      </div>

      {/* Address Form Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editingId ? t('edit_address') : t('add_address')}</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2">
            {/* Label */}
            <div className="space-y-1.5">
              <Label>{t('address_label')}</Label>
              <Input placeholder={t('label_placeholder')} value={form.label} onChange={e => setForm(f => ({ ...f, label: e.target.value }))} maxLength={50} />
            </div>

            {/* Country */}
            <div className="space-y-1.5">
              <Label>{t('country')}</Label>
              <Select value={form.country} onValueChange={(v: 'PT' | 'CA') => setForm(f => ({ ...f, country: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="PT">🇵🇹 {t('portugal')}</SelectItem>
                  <SelectItem value="CA">🇨🇦 {t('canada')}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Street */}
            <div className="space-y-1.5">
              <Label>{t('street')}</Label>
              <Input value={form.street} onChange={e => setForm(f => ({ ...f, street: e.target.value }))} maxLength={200} />
            </div>

            {/* City + Postal Code */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>{t('city')}</Label>
                <Input value={form.city} onChange={e => setForm(f => ({ ...f, city: e.target.value }))} maxLength={100} />
              </div>
              <div className="space-y-1.5">
                <Label>{t('postal_code')}</Label>
                <Input
                  value={form.postal_code}
                  onChange={e => setForm(f => ({ ...f, postal_code: e.target.value }))}
                  placeholder={form.country === 'PT' ? '1000-001' : 'A1A 1A1'}
                  maxLength={10}
                />
              </div>
            </div>

            {/* State/Province (Canada only) */}
            {form.country === 'CA' && (
              <div className="space-y-1.5">
                <Label>{t('state_province')}</Label>
                <Input value={form.state_province} onChange={e => setForm(f => ({ ...f, state_province: e.target.value }))} maxLength={50} />
              </div>
            )}

            {/* Property Details Section */}
            <div className="border-t border-border pt-4">
              <h3 className="text-sm font-semibold text-foreground mb-3">{t('property_details')}</h3>
              
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>{t('property_type')}</Label>
                  <Select value={form.property_type} onValueChange={(v: 'apartment' | 'house') => setForm(f => ({ ...f, property_type: v }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="apartment">{t('apartment')}</SelectItem>
                      <SelectItem value="house">{t('house')}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>{t('num_bedrooms')}</Label>
                  <Select value={String(form.num_bedrooms)} onValueChange={v => setForm(f => ({ ...f, num_bedrooms: Number(v) }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {bedroomOptions.map(o => (
                        <SelectItem key={o.value} value={String(o.value)}>{t(o.labelKey)}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="flex items-center justify-between mt-3 rounded-xl border border-border p-3">
                <div className="flex items-center gap-2">
                  <PawPrint className="h-4 w-4 text-muted-foreground" />
                  <Label className="cursor-pointer">{t('has_pets')}</Label>
                </div>
                <Switch checked={form.has_pets} onCheckedChange={v => setForm(f => ({ ...f, has_pets: v }))} />
              </div>

              {form.has_pets && (
                <div className="mt-3 rounded-xl bg-accent/50 p-3 space-y-3">
                  <div className="space-y-1.5">
                    <Label>{t('pet_type')}</Label>
                    <Select value={form.pet_type} onValueChange={v => setForm(f => ({ ...f, pet_type: v }))}>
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
                      <span className={!form.pet_caged ? 'text-primary font-medium' : ''}>{t('pet_free')}</span>
                      <Switch checked={form.pet_caged} onCheckedChange={v => setForm(f => ({ ...f, pet_caged: v }))} />
                      <span className={form.pet_caged ? 'text-primary font-medium' : ''}>{t('pet_caged')}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* For someone else */}
            <div className="border-t border-border pt-4">
              <div className="flex items-center justify-between rounded-xl border border-border p-3">
                <Label className="cursor-pointer text-sm">{t('for_someone_else')}</Label>
                <Switch checked={!form.is_self} onCheckedChange={v => setForm(f => ({ ...f, is_self: !v }))} />
              </div>

              {!form.is_self && (
                <div className="mt-3 space-y-3 rounded-xl bg-accent/50 p-3">
                  <div className="space-y-1.5">
                    <Label>{t('contact_name')}</Label>
                    <Input value={form.contact_name} onChange={e => setForm(f => ({ ...f, contact_name: e.target.value }))} maxLength={100} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>{t('contact_phone')}</Label>
                    <Input value={form.contact_phone} onChange={e => setForm(f => ({ ...f, contact_phone: e.target.value }))} maxLength={20} />
                  </div>
                </div>
              )}
            </div>

            {/* Instructions */}
            <div className="space-y-1.5">
              <Label>{t('instructions')} ({t('optional')})</Label>
              <Textarea
                value={form.instructions}
                onChange={e => setForm(f => ({ ...f, instructions: e.target.value }))}
                placeholder={t('notes_placeholder')}
                maxLength={500}
                rows={3}
              />
            </div>

            <Button onClick={handleSave} disabled={saving} className="w-full rounded-xl">
              {saving ? t('loading') : t('save')}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <BottomNav />
    </div>
  );
};

export default CustomerAddresses;
