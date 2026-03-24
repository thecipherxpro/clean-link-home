import { useState } from 'react';
import { useLanguage } from '@/i18n/LanguageContext';
import { useAdminCtaBanners, useUpsertBanner, useDeleteBanner, type CTABannerRow } from '@/hooks/use-cta-banners';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Plus, Pencil, Trash2, GripVertical, Image as ImageIcon } from 'lucide-react';
import { toast } from 'sonner';
import CTABanner from '@/components/CTABanner';

const empty: Partial<CTABannerRow> = {
  title: '', title_pt: '', image_url: '', image_alt: '',
  button_text: '', button_text_pt: '', button_link: '#',
  bg_color: '#8AD79B', text_color: '#000000',
  button_bg_color: '#F1F1F1', button_text_color: '#000000',
  sort_order: 0, is_active: true,
};

export default function AdminBanners() {
  const { t } = useLanguage();
  const { data: banners = [], isLoading } = useAdminCtaBanners();
  const upsert = useUpsertBanner();
  const deleteBanner = useDeleteBanner();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<Partial<CTABannerRow>>(empty);
  const [uploading, setUploading] = useState(false);

  const openNew = () => { setForm({ ...empty }); setOpen(true); };
  const openEdit = (b: CTABannerRow) => { setForm({ ...b }); setOpen(true); };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const ext = file.name.split('.').pop();
    const path = `${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from('banners').upload(path, file);
    if (error) { toast.error(error.message); setUploading(false); return; }
    const { data: urlData } = supabase.storage.from('banners').getPublicUrl(path);
    setForm(f => ({ ...f, image_url: urlData.publicUrl }));
    setUploading(false);
  };

  const handleSave = async () => {
    if (!form.title || !form.image_url || !form.button_text) {
      toast.error('Title, image, and button text are required');
      return;
    }
    try {
      await upsert.mutateAsync(form as any);
      toast.success(form.id ? 'Banner updated' : 'Banner created');
      setOpen(false);
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this banner?')) return;
    try {
      await deleteBanner.mutateAsync(id);
      toast.success('Deleted');
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleToggle = async (b: CTABannerRow) => {
    await upsert.mutateAsync({ ...b, is_active: !b.is_active });
  };

  const set = (key: string, val: any) => setForm(f => ({ ...f, [key]: val }));

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-foreground">CTA Banners</h2>
        <Button size="sm" onClick={openNew}><Plus className="h-4 w-4 mr-1" /> Add</Button>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1,2].map(i => <div key={i} className="h-24 rounded-2xl bg-muted animate-pulse" />)}
        </div>
      ) : banners.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card p-8 text-center">
          <ImageIcon className="mx-auto mb-2 h-10 w-10 text-muted-foreground/30" />
          <p className="text-sm text-muted-foreground">No banners yet</p>
        </div>
      ) : (
        <div className="space-y-3">
          {banners.map(b => (
            <div key={b.id} className="rounded-2xl border border-border bg-card overflow-hidden">
              <CTABanner banner={b} />
              <div className="flex items-center justify-between px-4 py-3 border-t border-border">
                <div className="flex items-center gap-3">
                  <GripVertical className="h-4 w-4 text-muted-foreground" />
                  <span className="text-xs text-muted-foreground">Order: {b.sort_order}</span>
                  <div className="flex items-center gap-1.5">
                    <Switch checked={b.is_active} onCheckedChange={() => handleToggle(b)} />
                    <span className="text-xs text-muted-foreground">{b.is_active ? 'Active' : 'Off'}</span>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button size="icon" variant="ghost" onClick={() => openEdit(b)}><Pencil className="h-4 w-4" /></Button>
                  <Button size="icon" variant="ghost" className="text-destructive" onClick={() => handleDelete(b.id)}><Trash2 className="h-4 w-4" /></Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="bottom" className="max-h-[85dvh] overflow-y-auto rounded-t-3xl">
          <SheetHeader>
            <SheetTitle>{form.id ? 'Edit Banner' : 'New Banner'}</SheetTitle>
          </SheetHeader>
          <div className="mt-4 space-y-4">
            <div>
              <label className="text-xs font-medium text-muted-foreground">Title (EN) *</label>
              <Input value={form.title || ''} onChange={e => set('title', e.target.value)} placeholder="Your promo title" />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">Title (PT)</label>
              <Input value={form.title_pt || ''} onChange={e => set('title_pt', e.target.value)} placeholder="Título em português" />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">Image *</label>
              {form.image_url && (
                <img src={form.image_url} alt="Preview" className="mb-2 h-20 w-full rounded-xl object-cover" />
              )}
              <Input type="file" accept="image/*" onChange={handleImageUpload} disabled={uploading} />
              <p className="text-[10px] text-muted-foreground mt-1">Or paste URL:</p>
              <Input value={form.image_url || ''} onChange={e => set('image_url', e.target.value)} placeholder="https://..." className="mt-1" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-muted-foreground">Button Text (EN) *</label>
                <Input value={form.button_text || ''} onChange={e => set('button_text', e.target.value)} />
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground">Button Text (PT)</label>
                <Input value={form.button_text_pt || ''} onChange={e => set('button_text_pt', e.target.value)} />
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">Button Link</label>
              <Input value={form.button_link || ''} onChange={e => set('button_link', e.target.value)} placeholder="/customer/book" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-muted-foreground">Background</label>
                <div className="flex items-center gap-2">
                  <input type="color" value={form.bg_color || '#8AD79B'} onChange={e => set('bg_color', e.target.value)} className="h-8 w-8 rounded border-0 cursor-pointer" />
                  <Input value={form.bg_color || ''} onChange={e => set('bg_color', e.target.value)} className="flex-1" />
                </div>
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground">Text Color</label>
                <div className="flex items-center gap-2">
                  <input type="color" value={form.text_color || '#000000'} onChange={e => set('text_color', e.target.value)} className="h-8 w-8 rounded border-0 cursor-pointer" />
                  <Input value={form.text_color || ''} onChange={e => set('text_color', e.target.value)} className="flex-1" />
                </div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-muted-foreground">Button BG</label>
                <div className="flex items-center gap-2">
                  <input type="color" value={form.button_bg_color || '#F1F1F1'} onChange={e => set('button_bg_color', e.target.value)} className="h-8 w-8 rounded border-0 cursor-pointer" />
                  <Input value={form.button_bg_color || ''} onChange={e => set('button_bg_color', e.target.value)} className="flex-1" />
                </div>
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground">Button Text</label>
                <div className="flex items-center gap-2">
                  <input type="color" value={form.button_text_color || '#000000'} onChange={e => set('button_text_color', e.target.value)} className="h-8 w-8 rounded border-0 cursor-pointer" />
                  <Input value={form.button_text_color || ''} onChange={e => set('button_text_color', e.target.value)} className="flex-1" />
                </div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-muted-foreground">Sort Order</label>
                <Input type="number" value={form.sort_order ?? 0} onChange={e => set('sort_order', parseInt(e.target.value) || 0)} />
              </div>
              <div className="flex items-end gap-2 pb-1">
                <Switch checked={form.is_active ?? true} onCheckedChange={v => set('is_active', v)} />
                <span className="text-xs font-medium">{form.is_active ? 'Active' : 'Inactive'}</span>
              </div>
            </div>
            <Button className="w-full" onClick={handleSave} disabled={upsert.isPending}>
              {upsert.isPending ? 'Saving...' : 'Save Banner'}
            </Button>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
