import { useLanguage } from '@/i18n/LanguageContext';
import PortalHeader from '@/components/PortalHeader';
import BottomNav from '@/components/BottomNav';
import { Wallet } from 'lucide-react';

const ProviderWallet = () => {
  const { t } = useLanguage();

  return (
    <div className="min-h-screen bg-background pb-24">
      <PortalHeader title={t('wallet')} showBack />
      <div className="px-5 pt-2">
        <div className="rounded-2xl border border-border bg-card p-5 mb-4">
          <p className="text-sm text-muted-foreground">{t('total_balance')}</p>
          <p className="text-3xl font-bold text-foreground">€0.00</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-8 text-center">
          <Wallet className="mx-auto mb-2 h-10 w-10 text-muted-foreground/40" />
          <p className="text-sm text-muted-foreground">No transactions yet</p>
        </div>
      </div>
      <BottomNav />
    </div>
  );
};

export default ProviderWallet;
