import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/i18n/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import {
  MobileSheet,
  MobileSheetContent,
  MobileSheetHeader,
  MobileSheetTitle,
  MobileSheetBody,
  MobileSheetFooter,
} from '@/components/ui/mobile-sheet';
import { FloatingInput } from '@/components/ui/FloatingInput';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Building2, Loader2, Save, ShieldCheck } from 'lucide-react';

interface PayoutInfo {
  id: string;
  iban: string;
  legal_full_name: string;
  street: string;
  city: string;
  postal_code: string;
  country: string;
  date_of_birth: string;
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  existingInfo: PayoutInfo | null;
  onSaved: () => void;
}

const PayoutSetupSheet = ({ open, onOpenChange, existingInfo, onSaved }: Props) => {
  const { user } = useAuth();
  const { language } = useLanguage();
  const { toast } = useToast();
  const pt = language === 'pt';

  const [iban, setIban] = useState('');
  const [legalName, setLegalName] = useState('');
  const [street, setStreet] = useState('');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [country, setCountry] = useState('PT');
  const [dob, setDob] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (existingInfo) {
      setIban(existingInfo.iban);
      setLegalName(existingInfo.legal_full_name);
      setStreet(existingInfo.street);
      setCity(existingInfo.city);
      setPostalCode(existingInfo.postal_code);
      setCountry(existingInfo.country);
      setDob(existingInfo.date_of_birth);
    }
  }, [existingInfo]);

  const formatIban = (value: string) => {
    const clean = value.replace(/\s/g, '').toUpperCase().slice(0, 34);
    return clean.replace(/(.{4})/g, '$1 ').trim();
  };

  const handleSave = async () => {
    if (!user) return;
    if (!iban.replace(/\s/g, '') || !legalName.trim() || !street.trim() || !city.trim() || !postalCode.trim() || !dob) {
      toast({ title: pt ? 'Preencha todos os campos' : 'Fill all fields', variant: 'destructive' });
      return;
    }

    setSaving(true);
    const payload = {
      user_id: user.id,
      iban: iban.replace(/\s/g, ''),
      legal_full_name: legalName.trim(),
      street: street.trim(),
      city: city.trim(),
      postal_code: postalCode.trim(),
      country,
      date_of_birth: dob,
    };

    let error;
    if (existingInfo) {
      ({ error } = await supabase.from('provider_payout_info').update(payload).eq('id', existingInfo.id));
    } else {
      ({ error } = await supabase.from('provider_payout_info').insert(payload));
    }

    setSaving(false);
    if (error) {
      toast({ title: pt ? 'Erro' : 'Error', description: error.message, variant: 'destructive' });
    } else {
      toast({ title: pt ? 'Dados guardados' : 'Payout info saved' });
      onOpenChange(false);
      onSaved();
    }
  };

  return (
    <MobileSheet open={open} onOpenChange={onOpenChange}>
      <MobileSheetContent>
        <MobileSheetHeader>
          <MobileSheetTitle className="flex items-center gap-2">
            <Building2 className="h-5 w-5 text-primary" />
            {pt ? 'Dados de pagamento' : 'Payout details'}
          </MobileSheetTitle>
        </MobileSheetHeader>

        <MobileSheetBody>
          <div className="space-y-4">
            <FloatingInput
              label="IBAN"
              value={iban}
              onChange={e => setIban(formatIban(e.target.value))}
              maxLength={42}
              placeholder="PT50 0000 0000 0000 0000 0000 0"
            />

            <FloatingInput
              label={pt ? 'Nome legal completo' : 'Legal full name'}
              value={legalName}
              onChange={e => setLegalName(e.target.value)}
              maxLength={100}
            />

            <FloatingInput
              label={pt ? 'Data de nascimento' : 'Date of birth'}
              type="date"
              value={dob}
              onChange={e => setDob(e.target.value)}
            />

            <div className="pt-2">
              <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-3">
                {pt ? 'Morada residencial' : 'Residential address'}
              </p>
              <div className="space-y-3">
                <FloatingInput
                  label={pt ? 'Rua' : 'Street'}
                  value={street}
                  onChange={e => setStreet(e.target.value)}
                  maxLength={200}
                />
                <div className="grid grid-cols-2 gap-3">
                  <FloatingInput
                    label={pt ? 'Cidade' : 'City'}
                    value={city}
                    onChange={e => setCity(e.target.value)}
                    maxLength={100}
                  />
                  <FloatingInput
                    label={pt ? 'Código postal' : 'Postal code'}
                    value={postalCode}
                    onChange={e => setPostalCode(e.target.value)}
                    maxLength={20}
                  />
                </div>
                <FloatingInput
                  label={pt ? 'País' : 'Country'}
                  value={country}
                  onChange={e => setCountry(e.target.value)}
                  maxLength={50}
                />
              </div>
            </div>

            <div className="flex items-center justify-center gap-1.5 pt-2">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
              <p className="text-[10px] text-muted-foreground font-medium">
                {pt ? 'Dados encriptados e seguros' : 'Encrypted & secure data'}
              </p>
            </div>
          </div>
        </MobileSheetBody>

        <MobileSheetFooter>
          <Button onClick={handleSave} disabled={saving} className="w-full gap-2 rounded-xl h-12">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            {pt ? 'Guardar' : 'Save'}
          </Button>
        </MobileSheetFooter>
      </MobileSheetContent>
    </MobileSheet>
  );
};

export default PayoutSetupSheet;
