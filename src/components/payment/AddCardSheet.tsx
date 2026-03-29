import { getErrorMessage } from '@/lib/utils';
import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/i18n/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { getStripe } from '@/lib/stripe';
import { Elements, CardElement, useStripe, useElements } from '@stripe/react-stripe-js';
import type { Stripe } from '@stripe/stripe-js';
import {
  MobileSheet,
  MobileSheetContent,
  MobileSheetHeader,
  MobileSheetTitle,
  MobileSheetBody,
  MobileSheetFooter,
} from '@/components/ui/mobile-sheet';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { CreditCard, Loader2, ShieldCheck } from 'lucide-react';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCardAdded: () => void;
}

const CardForm = ({ onCardAdded, onClose }: { onCardAdded: () => void; onClose: () => void }) => {
  const stripe = useStripe();
  const elements = useElements();
  const { user } = useAuth();
  const { language } = useLanguage();
  const { toast } = useToast();
  const pt = language === 'pt';

  const [isDefault, setIsDefault] = useState(false);
  const [saving, setSaving] = useState(false);
  const [cardComplete, setCardComplete] = useState(false);

  const handleSave = async () => {
    if (!stripe || !elements || !user) return;
    const cardElement = elements.getElement(CardElement);
    if (!cardElement) return;

    setSaving(true);

    try {
      // 1. Create SetupIntent on backend
      const { data: setupData, error: setupErr } = await supabase.functions.invoke('setup-payment-method', {
        body: { action: 'create-setup-intent' },
      });
      if (setupErr || !setupData?.clientSecret) throw new Error(setupErr?.message || 'Failed to create setup');

      // 2. Confirm SetupIntent with card element
      const { error: confirmErr, setupIntent } = await stripe.confirmCardSetup(setupData.clientSecret, {
        payment_method: { card: cardElement },
      });
      if (confirmErr) throw new Error(confirmErr.message);
      if (!setupIntent?.payment_method) throw new Error('No payment method created');

      // 3. Save payment method to our DB via edge function
      const pmId = typeof setupIntent.payment_method === 'string'
        ? setupIntent.payment_method
        : setupIntent.payment_method.id;

      const { data: saveData, error: saveErr } = await supabase.functions.invoke('setup-payment-method', {
        body: { action: 'save-payment-method', paymentMethodId: pmId, isDefault },
      });
      if (saveErr || saveData?.error) throw new Error(saveErr?.message || saveData?.error);

      toast({ title: pt ? 'Cartão adicionado' : 'Card added' });
      onClose();
      onCardAdded();
    } catch (err: unknown) {
      toast({ title: pt ? 'Erro' : 'Error', description: getErrorMessage(err), variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <MobileSheetBody>
        <div className="space-y-5">
          {/* Stripe Card Element */}
          <div className="rounded-xl border border-border bg-card p-4">
            <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-3">
              {pt ? 'Dados do cartão' : 'Card details'}
            </p>
            <CardElement
              onChange={(e) => setCardComplete(e.complete)}
              options={{
                style: {
                  base: {
                    fontSize: '16px',
                    fontFamily: 'system-ui, sans-serif',
                    color: 'hsl(var(--foreground))',
                    '::placeholder': { color: 'hsl(var(--muted-foreground))' },
                  },
                  invalid: { color: 'hsl(var(--destructive))' },
                },
                hidePostalCode: true,
              }}
            />
          </div>

          {/* Default toggle */}
          <div className="flex items-center justify-between rounded-xl border border-border p-3">
            <Label className="text-sm font-medium">
              {pt ? 'Definir como padrão' : 'Set as default'}
            </Label>
            <Switch checked={isDefault} onCheckedChange={setIsDefault} />
          </div>

          {/* Security badge */}
          <div className="flex items-center justify-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            <p className="text-[10px] text-muted-foreground font-medium">
              {pt ? 'Seguro via Stripe — nunca armazenamos dados do cartão' : 'Secured by Stripe — we never store card data'}
            </p>
          </div>
        </div>
      </MobileSheetBody>

      <MobileSheetFooter>
        <Button
          onClick={handleSave}
          disabled={saving || !cardComplete || !stripe}
          className="w-full gap-2 rounded-xl h-12"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <CreditCard className="h-4 w-4" />}
          {pt ? 'Guardar cartão' : 'Save card'}
        </Button>
      </MobileSheetFooter>
    </>
  );
};

const AddCardSheet = ({ open, onOpenChange, onCardAdded }: Props) => {
  const { language } = useLanguage();
  const pt = language === 'pt';
  const [stripeObj, setStripeObj] = useState<Stripe | null>(null);
  const [loadingStripe, setLoadingStripe] = useState(true);

  useEffect(() => {
    if (open) {
      setLoadingStripe(true);
      getStripe().then((s) => {
        setStripeObj(s);
        setLoadingStripe(false);
      });
    }
  }, [open]);

  return (
    <MobileSheet open={open} onOpenChange={onOpenChange}>
      <MobileSheetContent>
        <MobileSheetHeader>
          <MobileSheetTitle>
            {pt ? 'Adicionar cartão' : 'Add payment card'}
          </MobileSheetTitle>
        </MobileSheetHeader>

        {loadingStripe || !stripeObj ? (
          <MobileSheetBody>
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          </MobileSheetBody>
        ) : (
          <Elements stripe={stripeObj}>
            <CardForm onCardAdded={onCardAdded} onClose={() => onOpenChange(false)} />
          </Elements>
        )}
      </MobileSheetContent>
    </MobileSheet>
  );
};

export default AddCardSheet;
