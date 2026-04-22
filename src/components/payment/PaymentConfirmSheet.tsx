import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/i18n/LanguageContext';
import { getStripe } from '@/lib/stripe';
import { useCustomerPayments } from '@/hooks/use-queries';
import { supabase } from '@/integrations/supabase/client';
import {
  MobileSheet,
  MobileSheetContent,
  MobileSheetHeader,
  MobileSheetTitle,
  MobileSheetBody,
  MobileSheetFooter,
} from '@/components/ui/mobile-sheet';
import { Button } from '@/components/ui/button';
import { cn, getErrorMessage } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { CreditCard, ShieldCheck, Loader2, Plus, AlertCircle } from 'lucide-react';
import AddCardSheet from './AddCardSheet';

interface PaymentCard {
  id: string;
  brand: string;
  last_four: string;
  exp_month: number;
  exp_year: number;
  cardholder_name: string;
  is_default: boolean;
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  amount: number;
  bookingId: string;
  onPaymentConfirmed: () => void;
}

const PaymentConfirmSheet = ({ open, onOpenChange, amount, bookingId, onPaymentConfirmed }: Props) => {
  const { user } = useAuth();
  const { language } = useLanguage();
  const { toast } = useToast();
  const { data: paymentsData, isLoading: loadingCards, refetch: refetchPayments } = useCustomerPayments();
  const pt = language === 'pt';

  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  const [showAddCard, setShowAddCard] = useState(false);
  const cards = paymentsData?.cards ?? [];

  const loadCards = async () => {
    const { data } = await refetchPayments();
    const list = (data?.cards as PaymentCard[] | undefined) || [];
    const def = list.find(c => c.is_default);
    setSelectedCardId(def?.id || list[0]?.id || null);
  };

  useEffect(() => {
    if (open) {
      void loadCards();
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const def = cards.find(c => c.is_default);
    setSelectedCardId(current => current && cards.some(card => card.id === current) ? current : def?.id || cards[0]?.id || null);
  }, [cards, open]);

  const handleConfirm = async () => {
    if (!user || !selectedCardId) return;
    setProcessing(true);

    try {
      const { data, error } = await supabase.functions.invoke('create-payment', {
        body: { bookingId, paymentCardId: selectedCardId, amount },
      });

      if (error) throw new Error(error.message);
      if (data?.error) throw new Error(data.error);

      if (data?.status === 'succeeded') {
        toast({ title: pt ? 'Pagamento confirmado' : 'Payment confirmed' });
        onOpenChange(false);
        onPaymentConfirmed();
      } else if (data?.status === 'pending' && data?.clientSecret) {
        // Handle 3D Secure / requires_action
        const stripe = await getStripe();
        if (!stripe) throw new Error('Stripe not available');

        const { error: confirmErr, paymentIntent } = await stripe.confirmCardPayment(data.clientSecret);
        if (confirmErr) throw new Error(confirmErr.message);

        if (paymentIntent?.status === 'succeeded') {
          // Update transaction status in DB
          const adminUpdate = await supabase.functions.invoke('create-payment', {
            body: { action: 'update-status', paymentIntentId: data.paymentIntentId, status: 'succeeded' },
          });

          toast({ title: pt ? 'Pagamento confirmado' : 'Payment confirmed' });
          onOpenChange(false);
          onPaymentConfirmed();
        } else {
          throw new Error(pt ? 'Verificação falhou' : 'Verification failed');
        }
      } else {
        throw new Error(pt ? 'Pagamento falhou' : 'Payment failed');
      }
    } catch (err: unknown) {
      toast({
        title: pt ? 'Erro no pagamento' : 'Payment error',
        description: getErrorMessage(err),
        variant: 'destructive',
      });
    } finally {
      setProcessing(false);
    }
  };

  const noCards = !loadingCards && cards.length === 0;

  return (
    <>
      <MobileSheet open={open && !showAddCard} onOpenChange={onOpenChange}>
        <MobileSheetContent>
          <MobileSheetHeader>
            <MobileSheetTitle>
              {pt ? 'Confirmar pagamento' : 'Confirm payment'}
            </MobileSheetTitle>
          </MobileSheetHeader>

          <MobileSheetBody>
            {/* Amount */}
            <div className="rounded-2xl border border-border bg-card p-4 mb-4 text-center">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">
                {pt ? 'Valor a cobrar' : 'Amount to charge'}
              </p>
              <p className="text-3xl font-black text-foreground tracking-tight">€{amount.toFixed(2)}</p>
            </div>

            {loadingCards ? (
              <div className="h-20 rounded-2xl bg-muted animate-pulse mb-4" />
            ) : noCards ? (
              <div className="rounded-2xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-900/20 p-4 mb-4">
                <div className="flex items-start gap-3">
                  <AlertCircle className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-foreground">
                      {pt ? 'Nenhum cartão registrado' : 'No payment card on file'}
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {pt ? 'Adicione um cartão para continuar' : 'Add a card to continue'}
                    </p>
                  </div>
                </div>
                <Button
                  size="sm"
                  className="w-full mt-3 gap-2 rounded-xl"
                  onClick={() => setShowAddCard(true)}
                >
                  <Plus className="h-4 w-4" />
                  {pt ? 'Adicionar cartão' : 'Add card'}
                </Button>
              </div>
            ) : (
              <div className="space-y-2 mb-4">
                <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">
                  {pt ? 'Pagar com' : 'Pay with'}
                </p>
                {cards.map(card => (
                  <button
                    key={card.id}
                    onClick={() => setSelectedCardId(card.id)}
                    className={cn(
                      'flex items-center gap-3 w-full rounded-xl border p-3 transition-all text-left',
                      selectedCardId === card.id
                        ? 'border-primary bg-primary/5 ring-1 ring-primary/20'
                        : 'border-border bg-card'
                    )}
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted">
                      <CreditCard className="h-4 w-4 text-foreground" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-semibold text-foreground capitalize">{card.brand} •••• {card.last_four}</p>
                      <p className="text-xs text-muted-foreground">{card.exp_month}/{card.exp_year}</p>
                    </div>
                    {selectedCardId === card.id && (
                      <div className="h-5 w-5 rounded-full bg-primary flex items-center justify-center">
                        <div className="h-2 w-2 rounded-full bg-primary-foreground" />
                      </div>
                    )}
                  </button>
                ))}
                <button
                  onClick={() => setShowAddCard(true)}
                  className="flex items-center gap-3 w-full rounded-xl border border-dashed border-border p-3 text-muted-foreground hover:text-foreground transition-colors"
                >
                  <Plus className="h-4 w-4" />
                  <span className="text-sm font-medium">{pt ? 'Usar outro cartão' : 'Use different card'}</span>
                </button>
              </div>
            )}

            {/* Secure badge */}
            <div className="flex items-center justify-center gap-1.5 mb-4">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
              <p className="text-[10px] text-muted-foreground font-medium">
                {pt ? 'Pagamento seguro e encriptado' : 'Secure & encrypted payment'}
              </p>
            </div>
          </MobileSheetBody>

          <MobileSheetFooter>
            <Button
              onClick={handleConfirm}
              disabled={processing || noCards || !selectedCardId}
              className="w-full gap-2 rounded-xl h-12"
            >
              {processing ? <Loader2 className="h-4 w-4 animate-spin" /> : <CreditCard className="h-4 w-4" />}
              {pt ? `Pagar €${amount.toFixed(2)}` : `Pay €${amount.toFixed(2)}`}
            </Button>
          </MobileSheetFooter>
        </MobileSheetContent>
      </MobileSheet>

      <AddCardSheet
        open={showAddCard}
        onOpenChange={setShowAddCard}
        onCardAdded={() => {
          setShowAddCard(false);
          loadCards();
        }}
      />
    </>
  );
};

export default PaymentConfirmSheet;
