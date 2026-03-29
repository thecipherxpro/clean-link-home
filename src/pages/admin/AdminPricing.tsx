import { useState } from 'react';
import { useLanguage } from '@/i18n/LanguageContext';
import { useQueryClient } from '@tanstack/react-query';
import { useAdminPricing, queryKeys } from '@/hooks/use-queries';
import { updatePackagePrice, updateExtraPrice } from '@/services/admin-service';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  MobileSheet, MobileSheetContent, MobileSheetHeader, MobileSheetTitle,
  MobileSheetBody, MobileSheetFooter,
} from '@/components/ui/mobile-sheet';
import { useToast } from '@/hooks/use-toast';
import { Pencil } from 'lucide-react';
import type { Tables } from '@/integrations/supabase/types';

type PackageRow = Tables<'packages'>;
type ExtraRow = Tables<'extras'>;

const AdminPricing = () => {
  const { t, language } = useLanguage();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data, isLoading: loading } = useAdminPricing();
  const packages = data?.packages ?? [];
  const extras = data?.extras ?? [];

  const [editType, setEditType] = useState<'package' | 'extra'>('package');
  const [editItem, setEditItem] = useState<PackageRow | ExtraRow | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [price, setPrice] = useState('');
  const [time, setTime] = useState('');
  const [saving, setSaving] = useState(false);

  const openEdit = (type: 'package' | 'extra', item: PackageRow | ExtraRow) => {
    setEditType(type);
    setEditItem(item);
    setPrice(type === 'package' ? String((item as PackageRow).base_price) : String((item as ExtraRow).price));
    setTime(type === 'package' ? String((item as PackageRow).base_time_minutes) : String((item as ExtraRow).time_minutes));
    setDialogOpen(true);
  };

  // # Uses service layer instead of calling supabase directly
  const handleSave = async () => {
    if (!editItem) return;
    setSaving(true);
    if (editType === 'package') {
      await updatePackagePrice(editItem.id, Number(price), Number(time));
    } else {
      await updateExtraPrice(editItem.id, Number(price), Number(time));
    }
    setSaving(false);
    setDialogOpen(false);
    toast({ title: t('success') });
    queryClient.invalidateQueries({ queryKey: queryKeys.adminPricing });
  };

  const countries = ['PT', 'CA'];

  return (
    <div>
      

      {loading ? (
        <div className="space-y-3">
          {[1,2,3].map(i => <div key={i} className="h-16 rounded-xl bg-muted animate-pulse" />)}
        </div>
      ) : (
        <>
          {countries.map(country => (
            <div key={country} className="mb-8">
              <h2 className="text-lg font-semibold text-foreground mb-3 flex items-center gap-2">
                {country === 'PT' ? '🇵🇹' : '🇨🇦'} {country === 'PT' ? t('portugal') : t('canada')}
              </h2>

              <h3 className="text-sm font-medium text-muted-foreground mb-2 uppercase tracking-wide">{t('cleaning_package')}</h3>
              <div className="space-y-2 mb-4">
                {packages.filter(p => p.country === country).map(pkg => {
                  const name = language === 'pt' ? pkg.name_pt : pkg.name_en;
                  return (
                    <div key={pkg.id} className="flex items-center justify-between rounded-xl border border-border bg-card p-3">
                      <div>
                        <p className="font-medium text-foreground">{name}</p>
                        <p className="text-sm text-muted-foreground">€{Number(pkg.base_price).toFixed(2)} · {pkg.base_time_minutes}{t('minutes')}</p>
                      </div>
                      <Button variant="ghost" size="icon" onClick={() => openEdit('package', pkg)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                    </div>
                  );
                })}
              </div>

              <h3 className="text-sm font-medium text-muted-foreground mb-2 uppercase tracking-wide">{t('extras')}</h3>
              <div className="space-y-2">
                {extras.filter(e => e.country === country).map(extra => {
                  const name = language === 'pt' ? extra.name_pt : extra.name_en;
                  return (
                    <div key={extra.id} className="flex items-center justify-between rounded-xl border border-border bg-card p-3">
                      <div>
                        <p className="font-medium text-foreground">{name}</p>
                        <p className="text-sm text-muted-foreground">€{Number(extra.price).toFixed(2)} · {extra.time_minutes}{t('minutes')}</p>
                      </div>
                      <Button variant="ghost" size="icon" onClick={() => openEdit('extra', extra)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </>
      )}

      <MobileSheet open={dialogOpen} onOpenChange={setDialogOpen}>
        <MobileSheetContent>
          <MobileSheetHeader>
            <MobileSheetTitle>{t('edit')} {t('pricing')}</MobileSheetTitle>
          </MobileSheetHeader>
          <MobileSheetBody>
            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label>{t('total_price')} (€)</Label>
                <Input type="number" step="0.01" value={price} onChange={e => setPrice(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>{t('base_time')} ({t('minutes')})</Label>
                <Input type="number" value={time} onChange={e => setTime(e.target.value)} />
              </div>
            </div>
          </MobileSheetBody>
          <MobileSheetFooter>
            <Button onClick={handleSave} disabled={saving} className="w-full rounded-xl">
              {saving ? t('loading') : t('save')}
            </Button>
          </MobileSheetFooter>
        </MobileSheetContent>
      </MobileSheet>
    </div>
  );
};

export default AdminPricing;
