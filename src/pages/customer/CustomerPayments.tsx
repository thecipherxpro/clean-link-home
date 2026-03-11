import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '@/i18n/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useRegisterRefresh } from '@/contexts/RefreshContext';
import PortalHeader from '@/components/PortalHeader';
import BottomNav from '@/components/BottomNav';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import {
  CreditCard, Plus, CheckCircle2, XCircle, Clock, RotateCcw,
  Trash2, Star, Loader2,
} from 'lucide-react';
import AddCardSheet from '@/components/payment/AddCardSheet';
import { useToast } from '@/hooks/use-toast';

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

interface CustomerTxn {
  id: string;
  amount: number;
  status: 'succeeded' | 'failed' | 'pending' | 'refunded';
  description: string | null;
  failure_reason: string | null;
  created_at: string;
  booking_id: string | null;
}

const statusConfig = {
  succeeded: { icon: CheckCircle2, color: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-100 dark:bg-emerald-900/30', label: { en: 'Succeeded', pt: 'Aprovado' } },
  failed: { icon: XCircle, color: 'text-destructive', bg: 'bg-red-100 dark:bg-red-900/30', label: { en: 'Failed', pt: 'Falhou' } },
  pending: { icon: Clock, color: 'text-amber-600 dark:text-amber-400', bg: 'bg-amber-100 dark:bg-amber-900/30', label: { en: 'Pending', pt: 'Pendente' } },
  refunded: { icon: RotateCcw, color: 'text-blue-600 dark:text-blue-400', bg: 'bg-blue-100 dark:bg-blue-900/30', label: { en: 'Refunded', pt: 'Reembolsado' } },
};

const brandLogo: Record<string, string> = {
  visa: '💳',
  mastercard: '💳',
  amex: '💳',
};

const CustomerPayments = () => {
  const { language } = useLanguage();
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const pt = language === 'pt';

  const [cards, setCards] = useState<PaymentCard[]>([]);
  const [transactions, setTransactions] = useState<CustomerTxn[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddCard, setShowAddCard] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!user) return;
    const [cardsRes, txnsRes] = await Promise.all([
      supabase.from('payment_cards').select('*').eq('user_id', user.id).order('is_default', { ascending: false }).order('created_at', { ascending: false }),
      supabase.from('customer_transactions').select('*').eq('customer_id', user.id).order('created_at', { ascending: false }).limit(50),
    ]);
    setCards((cardsRes.data as PaymentCard[]) || []);
    setTransactions((txnsRes.data as CustomerTxn[]) || []);
    setLoading(false);
  }, [user]);

  useEffect(() => { load(); }, [load]);
  useRegisterRefresh(load);

  const handleSetDefault = async (cardId: string) => {
    if (!user) return;
    // Unset all defaults, then set selected
    await supabase.from('payment_cards').update({ is_default: false }).eq('user_id', user.id);
    await supabase.from('payment_cards').update({ is_default: true }).eq('id', cardId);
    await load();
    toast({ title: pt ? 'Cartão padrão atualizado' : 'Default card updated' });
  };

  const handleDelete = async (cardId: string) => {
    setDeletingId(cardId);
    await supabase.from('payment_cards').delete().eq('id', cardId);
    await load();
    setDeletingId(null);
    toast({ title: pt ? 'Cartão removido' : 'Card removed' });
  };

  const defaultCard = cards.find(c => c.is_default);

  return (
    <div className="min-h-screen bg-background pb-24">
      <PortalHeader title={pt ? 'Pagamentos' : 'Payments'} showBack />
      <div className="px-5 pt-2">

        {/* Payment Cards Section */}
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
            {pt ? 'Cartões de pagamento' : 'Payment cards'}
          </h3>
          <Button
            variant="ghost"
            size="sm"
            className="h-8 gap-1.5 text-primary text-xs font-semibold"
            onClick={() => setShowAddCard(true)}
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
            <Button size="sm" className="gap-2 rounded-xl" onClick={() => setShowAddCard(true)}>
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
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-muted">
                  <CreditCard className="h-5 w-5 text-foreground" />
                </div>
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
                    onClick={() => handleDelete(card.id)}
                    disabled={deletingId === card.id}
                  >
                    {deletingId === card.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4 text-muted-foreground" />}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Transaction History */}
        <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-3">
          {pt ? 'Histórico de transações' : 'Transaction history'}
        </h3>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map(i => <div key={i} className="h-16 rounded-xl bg-muted animate-pulse" />)}
          </div>
        ) : transactions.length === 0 ? (
          <div className="rounded-2xl border border-border bg-card p-8 text-center">
            <Clock className="mx-auto mb-2 h-10 w-10 text-muted-foreground/40" />
            <p className="text-sm font-medium text-foreground mb-1">
              {pt ? 'Sem transações' : 'No transactions'}
            </p>
            <p className="text-xs text-muted-foreground">
              {pt ? 'As suas transações aparecerão aqui' : 'Your transactions will appear here'}
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {transactions.map(txn => {
              const cfg = statusConfig[txn.status] || statusConfig.pending;
              const Icon = cfg.icon;
              return (
                <button
                  key={txn.id}
                  onClick={() => txn.booking_id && navigate(`/customer/booking/${txn.booking_id}`)}
                  disabled={!txn.booking_id}
                  className={cn(
                    'flex items-center gap-3 rounded-xl border border-border bg-card p-3 w-full text-left transition-all',
                    txn.booking_id && 'active:scale-[0.98]'
                  )}
                >
                  <div className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', cfg.bg)}>
                    <Icon className={cn('h-5 w-5', cfg.color)} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground">
                      {txn.description || cfg.label[pt ? 'pt' : 'en']}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">
                      {txn.failure_reason || format(new Date(txn.created_at), 'MMM d, yyyy')}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className={cn('text-sm font-bold', txn.status === 'refunded' ? 'text-blue-600 dark:text-blue-400' : 'text-foreground')}>
                      {txn.status === 'refunded' ? '-' : ''}€{Math.abs(txn.amount).toFixed(2)}
                    </p>
                    <p className="text-[10px] text-muted-foreground">
                      {format(new Date(txn.created_at), 'h:mm a')}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <AddCardSheet open={showAddCard} onOpenChange={setShowAddCard} onCardAdded={load} />
      <BottomNav />
    </div>
  );
};

export default CustomerPayments;
