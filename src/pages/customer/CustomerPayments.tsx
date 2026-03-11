import { useState, useEffect, useCallback } from 'react';
import { useLanguage } from '@/i18n/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useRegisterRefresh } from '@/contexts/RefreshContext';
import PortalHeader from '@/components/PortalHeader';
import BottomNav from '@/components/BottomNav';
import AddCardSheet from '@/components/payment/AddCardSheet';
import PaymentCardList from '@/components/payment/PaymentCardList';
import TransactionList from '@/components/payment/TransactionList';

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

const CustomerPayments = () => {
  const { language } = useLanguage();
  const { user } = useAuth();
  const pt = language === 'pt';

  const [cards, setCards] = useState<PaymentCard[]>([]);
  const [transactions, setTransactions] = useState<CustomerTxn[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddCard, setShowAddCard] = useState(false);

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

  return (
    <div className="min-h-screen bg-background pb-24">
      <PortalHeader title={pt ? 'Pagamentos' : 'Payments'} showBack />
      <div className="px-5 pt-2">
        <PaymentCardList
          cards={cards}
          loading={loading}
          onAddCard={() => setShowAddCard(true)}
          onReload={load}
        />
        <TransactionList transactions={transactions} loading={loading} />
      </div>

      <AddCardSheet open={showAddCard} onOpenChange={setShowAddCard} onCardAdded={load} />
      <BottomNav />
    </div>
  );
};

export default CustomerPayments;
