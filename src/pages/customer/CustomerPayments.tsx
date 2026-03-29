import { useState } from 'react';
import { useLanguage } from '@/i18n/LanguageContext';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { useCustomerPayments, queryKeys } from '@/hooks/use-queries';
import PortalHeader from '@/components/PortalHeader';
import BottomNav from '@/components/BottomNav';
import AddCardSheet from '@/components/payment/AddCardSheet';
import PaymentCardList from '@/components/payment/PaymentCardList';
import TransactionList from '@/components/payment/TransactionList';

const CustomerPayments = () => {
  const { language } = useLanguage();
  const { user } = useAuth();
  const pt = language === 'pt';
  const queryClient = useQueryClient();

  const { data, isLoading: loading } = useCustomerPayments();
  const cards = data?.cards ?? [];
  const transactions = data?.transactions ?? [];
  const [showAddCard, setShowAddCard] = useState(false);

  const reload = () => queryClient.invalidateQueries({ queryKey: queryKeys.customerPayments(user?.id ?? '') });

  return (
    <div className="min-h-[100dvh] bg-background pb-nav">
      <PortalHeader title={pt ? 'Pagamentos' : 'Payments'} showBack />
      <div className="px-5 pt-2">
        <PaymentCardList
          cards={cards}
          loading={loading}
          onAddCard={() => setShowAddCard(true)}
          onReload={reload}
        />
        <TransactionList transactions={transactions} loading={loading} />
      </div>

      <AddCardSheet open={showAddCard} onOpenChange={setShowAddCard} onCardAdded={reload} />
      <BottomNav />
    </div>
  );
};

export default CustomerPayments;
