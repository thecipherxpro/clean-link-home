import { useState } from 'react';
import { useLanguage } from '@/i18n/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { MobileAlertSheet } from '@/components/ui/mobile-alert-sheet';
import CardBrandIcon from '@/components/icons/CardBrandIcon';
import { useToast } from '@/hooks/use-toast';
import { cn, getErrorMessage } from '@/lib/utils';
import { supabase } from '@/integrations/supabase/client';
import { CreditCard, Plus, Star, Loader2, Trash2 } from 'lucide-react';

interface PaymentCard {
  id: string;
  brand: string;
  last_four: string;
  exp_month: number;
  exp_year: number;
  cardholder_name: string;
  is_default: boolean;
  created_at: string;
}

interface Props {
  cards: PaymentCard[];
  loading: boolean;
  onAddCard: () => void;
  onReload: () => void;
}

const PaymentCardList = ({ cards, loading, onAddCard, onReload }: Props) => {
  const { language } = useLanguage();
  const { user } = useAuth();
  const { toast } = useToast();
  const pt = language === 'pt';

  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<PaymentCard | null>(null);

  const handleSetDefault = async (cardId: string) => {
    if (!user) return;
    try {
      const { data, error } = await supabase.functions.invoke('setup-payment-method', {
        body: { action: 'set-default-card', cardId },
      });

      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      await onReload();
      toast({ title: pt ? 'Cartão padrão atualizado' : 'Default card updated' });
    } catch (err: unknown) {
      toast({
        title: pt ? 'Erro' : 'Error',
        description: getErrorMessage(err),
        variant: 'destructive',
      });
    }
  };

  const handleDelete = async (cardId: string) => {
    setDeletingId(cardId);
    try {
      const { data, error } = await supabase.functions.invoke('setup-payment-method', {
        body: { action: 'delete-payment-method', cardId },
      });

      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      await onReload();
      toast({ title: pt ? 'Cartão removido' : 'Card removed' });
    } catch (err: unknown) {
      toast({
        title: pt ? 'Erro' : 'Error',
        description: getErrorMessage(err),
        variant: 'destructive',
      });
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <>
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
          {pt ? 'Cartões de pagamento' : 'Payment cards'}
        </h3>
        <Button
          variant="ghost"
          size="sm"
          className="h-8 gap-1.5 text-primary text-xs font-semibold"
          onClick={onAddCard}
        >
          <Plus className="h-3.5 w-3.5" />
          {pt ? 'Adicionar' : 'Add'}
        </Button>
      </div>

      {loading ? (
        <div className="space-y-3 mb-6">
          {[1, 2].map(i => <div key={i} className="h-20 rounded-2xl bg-muted animate-pulse" />)}
        </div>
      ) : cards.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card p-8 text-center mb-6">
          <CreditCard className="mx-auto mb-2 h-10 w-10 text-muted-foreground/40" />
          <p className="text-sm font-medium text-foreground mb-1">
            {pt ? 'Nenhum cartão adicionado' : 'No cards added'}
          </p>
          <p className="text-xs text-muted-foreground mb-4">
            {pt ? 'Adicione um cartão para pagar reservas' : 'Add a card to pay for bookings'}
          </p>
          <Button size="sm" className="gap-2 rounded-xl" onClick={onAddCard}>
            <Plus className="h-4 w-4" />
            {pt ? 'Adicionar cartão' : 'Add card'}
          </Button>
        </div>
      ) : (
        <div className="space-y-2 mb-6">
          {cards.map(card => (
            <div key={card.id} className={cn(
              'flex items-center gap-3 rounded-2xl border bg-card p-4 transition-all',
              card.is_default ? 'border-primary/40 ring-1 ring-primary/20' : 'border-border'
            )}>
              <CardBrandIcon brand={card.brand} className="h-8 w-12 shrink-0 rounded" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-semibold text-foreground capitalize">{card.brand}</p>
                  {card.is_default && (
                    <span className="text-[10px] font-bold text-primary bg-primary/10 px-1.5 py-0.5 rounded-full uppercase">
                      {pt ? 'Padrão' : 'Default'}
                    </span>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">•••• {card.last_four} · {card.exp_month}/{card.exp_year}</p>
              </div>
              <div className="flex items-center gap-1">
                {!card.is_default && (
                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleSetDefault(card.id)}>
                    <Star className="h-4 w-4 text-muted-foreground" />
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  onClick={() => setConfirmDelete(card)}
                  disabled={deletingId === card.id}
                >
                  {deletingId === card.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4 text-muted-foreground" />}
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <MobileAlertSheet
        open={!!confirmDelete}
        onOpenChange={(open) => !open && setConfirmDelete(null)}
        title={pt ? 'Remover cartão?' : 'Remove card?'}
        description={
          confirmDelete
            ? `${confirmDelete.brand.toUpperCase()} •••• ${confirmDelete.last_four}`
            : ''
        }
        cancelLabel={pt ? 'Cancelar' : 'Cancel'}
        actionLabel={pt ? 'Remover' : 'Remove'}
        onAction={() => {
          if (confirmDelete) handleDelete(confirmDelete.id);
          setConfirmDelete(null);
        }}
        destructive
      />
    </>
  );
};

export default PaymentCardList;
