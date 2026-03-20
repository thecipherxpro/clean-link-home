import { useState, useCallback } from 'react';
import { useLanguage } from '@/i18n/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { usePaymentCards } from '@/hooks/use-payment-cards';
import PortalHeader from '@/components/PortalHeader';
import BottomNav from '@/components/BottomNav';
import AddCardSheet from '@/components/payment/AddCardSheet';
import PaymentCardList from '@/components/payment/PaymentCardList';
import TransactionList from '@/components/payment/TransactionList';
import { useQueryClient } from '@tanstack/react-query';

const CustomerPayments = () => {
  const { language } = useLanguage();
  const { user } = useAuth();
  const pt = language === 'pt';
  const queryClient = useQueryClient();

  const { data, isLoading } = usePaymentCards(user?.id);
  const cards = data?.cards || [];
  const transactions = data?.transactions || [];

  const [showAddCard, setShowAddCard] = useState(false);

  const reload = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['payment-cards', user?.id] });
  }, [queryClient, user?.id]);

  return (
    <div className="min-h-screen bg-background pb-24">
      <PortalHeader title={pt ? 'Pagamentos' : 'Payments'} showBack />
      <div className="px-5 pt-2">
        <PaymentCardList
          cards={cards as any}
          loading={isLoading}
          onAddCard={() => setShowAddCard(true)}
          onReload={reload}
        />
        <TransactionList transactions={transactions as any} loading={isLoading} />
      </div>

      <AddCardSheet open={showAddCard} onOpenChange={setShowAddCard} onCardAdded={reload} />
      <BottomNav />
    </div>
  );
};

export default CustomerPayments;
