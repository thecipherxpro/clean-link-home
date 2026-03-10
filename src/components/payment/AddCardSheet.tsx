import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/i18n/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { FloatingInput } from '@/components/ui/FloatingInput';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { CreditCard, Loader2 } from 'lucide-react';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCardAdded: () => void;
}

const AddCardSheet = ({ open, onOpenChange, onCardAdded }: Props) => {
  const { user } = useAuth();
  const { language } = useLanguage();
  const { toast } = useToast();
  const pt = language === 'pt';

  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [name, setName] = useState('');
  const [isDefault, setIsDefault] = useState(false);
  const [saving, setSaving] = useState(false);

  const formatCardNumber = (value: string) => {
    const digits = value.replace(/\D/g, '').slice(0, 16);
    return digits.replace(/(.{4})/g, '$1 ').trim();
  };

  const formatExpiry = (value: string) => {
    const digits = value.replace(/\D/g, '').slice(0, 4);
    if (digits.length >= 3) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
    return digits;
  };

  const detectBrand = (num: string): string => {
    const d = num.replace(/\D/g, '');
    if (d.startsWith('4')) return 'visa';
    if (/^5[1-5]/.test(d) || /^2[2-7]/.test(d)) return 'mastercard';
    if (d.startsWith('34') || d.startsWith('37')) return 'amex';
    return 'visa';
  };

  const handleSave = async () => {
    if (!user) return;
    const digits = cardNumber.replace(/\D/g, '');
    if (digits.length < 13) {
      toast({ title: pt ? 'Número de cartão inválido' : 'Invalid card number', variant: 'destructive' });
      return;
    }
    const [m, y] = expiry.split('/');
    if (!m || !y || parseInt(m) < 1 || parseInt(m) > 12) {
      toast({ title: pt ? 'Data de validade inválida' : 'Invalid expiry date', variant: 'destructive' });
      return;
    }
    if (!name.trim()) {
      toast({ title: pt ? 'Nome do titular obrigatório' : 'Cardholder name required', variant: 'destructive' });
      return;
    }

    setSaving(true);

    // If setting as default, unset others first
    if (isDefault) {
      await supabase.from('payment_cards').update({ is_default: false }).eq('user_id', user.id);
    }

    const { error } = await supabase.from('payment_cards').insert({
      user_id: user.id,
      brand: detectBrand(digits),
      last_four: digits.slice(-4),
      exp_month: parseInt(m),
      exp_year: 2000 + parseInt(y),
      cardholder_name: name.trim(),
      is_default: isDefault,
    });

    setSaving(false);
    if (error) {
      toast({ title: pt ? 'Erro' : 'Error', description: error.message, variant: 'destructive' });
    } else {
      toast({ title: pt ? 'Cartão adicionado' : 'Card added' });
      setCardNumber('');
      setExpiry('');
      setName('');
      setIsDefault(false);
      onOpenChange(false);
      onCardAdded();
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="rounded-t-3xl px-5 pb-8 pt-4">
        <SheetHeader className="mb-5">
          <div className="mx-auto mb-2 h-1 w-10 rounded-full bg-muted-foreground/20" />
          <SheetTitle className="text-lg font-bold text-foreground">
            {pt ? 'Adicionar cartão' : 'Add payment card'}
          </SheetTitle>
        </SheetHeader>

        <div className="space-y-4">
          {/* Card number */}
          <div className="relative">
            <FloatingInput
              label={pt ? 'Número do cartão' : 'Card number'}
              value={cardNumber}
              onChange={e => setCardNumber(formatCardNumber(e.target.value))}
              maxLength={19}
              inputMode="numeric"
            />
            <CreditCard className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground/40" />
          </div>

          {/* Row: expiry + name */}
          <div className="grid grid-cols-2 gap-3">
            <FloatingInput
              label={pt ? 'Validade' : 'MM/YY'}
              value={expiry}
              onChange={e => setExpiry(formatExpiry(e.target.value))}
              maxLength={5}
              inputMode="numeric"
            />
            <FloatingInput
              label={pt ? 'Nome do titular' : 'Name on card'}
              value={name}
              onChange={e => setName(e.target.value)}
              maxLength={50}
            />
          </div>

          {/* Default toggle */}
          <div className="flex items-center justify-between rounded-xl border border-border p-3">
            <Label className="text-sm font-medium">
              {pt ? 'Definir como padrão' : 'Set as default'}
            </Label>
            <Switch checked={isDefault} onCheckedChange={setIsDefault} />
          </div>

          <Button
            onClick={handleSave}
            disabled={saving}
            className="w-full gap-2 rounded-xl h-12"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <CreditCard className="h-4 w-4" />}
            {pt ? 'Guardar cartão' : 'Save card'}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
};

export default AddCardSheet;
