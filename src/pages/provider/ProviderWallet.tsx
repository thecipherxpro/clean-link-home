import { useState, useEffect } from 'react';
import { useLanguage } from '@/i18n/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import PortalHeader from '@/components/PortalHeader';
import BottomNav from '@/components/BottomNav';
import { Wallet, ArrowUpRight, ArrowDownLeft, RotateCcw } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';

interface Transaction {
  id: string;
  amount: number;
  type: 'earning' | 'withdrawal' | 'refund';
  description: string | null;
  created_at: string;
  booking_id: string | null;
}

const typeConfig = {
  earning: { icon: ArrowDownLeft, color: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-100 dark:bg-emerald-900/30', sign: '+' },
  withdrawal: { icon: ArrowUpRight, color: 'text-red-600 dark:text-red-400', bg: 'bg-red-100 dark:bg-red-900/30', sign: '-' },
  refund: { icon: RotateCcw, color: 'text-amber-600 dark:text-amber-400', bg: 'bg-amber-100 dark:bg-amber-900/30', sign: '+' },
};

const ProviderWallet = () => {
  const { t, language } = useLanguage();
  const { user } = useAuth();
  const [balance, setBalance] = useState<number>(0);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      if (!user) return;

      const { data: wallet } = await supabase
        .from('wallets')
        .select('id, balance')
        .eq('user_id', user.id)
        .single();

      if (wallet) {
        setBalance(Number(wallet.balance));

        const { data: txns } = await supabase
          .from('transactions')
          .select('*')
          .eq('wallet_id', wallet.id)
          .order('created_at', { ascending: false })
          .limit(50);

        setTransactions((txns as Transaction[]) || []);
      }
      setLoading(false);
    };
    load();
  }, [user]);

  const typeLabel = (type: string) => {
    if (language === 'pt') {
      return type === 'earning' ? 'Ganho' : type === 'withdrawal' ? 'Levantamento' : 'Reembolso';
    }
    return type === 'earning' ? 'Earning' : type === 'withdrawal' ? 'Withdrawal' : 'Refund';
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      <PortalHeader title={t('wallet')} />
      <div className="px-5 pt-2">
        {/* Balance card */}
        <div className="rounded-2xl border border-border bg-card p-5 mb-5">
          <p className="text-sm text-muted-foreground">{t('total_balance')}</p>
          <p className="text-3xl font-bold text-foreground">€{balance.toFixed(2)}</p>
        </div>

        {/* Transactions */}
        <h3 className="text-lg font-bold text-foreground mb-3">
          {language === 'pt' ? 'Transações' : 'Transactions'}
        </h3>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map(i => <div key={i} className="h-16 rounded-xl bg-muted animate-pulse" />)}
          </div>
        ) : transactions.length === 0 ? (
          <div className="rounded-2xl border border-border bg-card p-8 text-center">
            <Wallet className="mx-auto mb-2 h-10 w-10 text-muted-foreground/40" />
            <p className="text-sm text-muted-foreground">
              {language === 'pt' ? 'Sem transações ainda' : 'No transactions yet'}
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {transactions.map(txn => {
              const cfg = typeConfig[txn.type] || typeConfig.earning;
              const Icon = cfg.icon;
              return (
                <div key={txn.id} className="flex items-center gap-3 rounded-xl border border-border bg-card p-3">
                  <div className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', cfg.bg)}>
                    <Icon className={cn('h-5 w-5', cfg.color)} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground">{typeLabel(txn.type)}</p>
                    <p className="text-xs text-muted-foreground truncate">
                      {txn.description || format(new Date(txn.created_at), 'MMM d, yyyy')}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className={cn('text-sm font-bold', cfg.color)}>
                      {cfg.sign}€{Math.abs(txn.amount).toFixed(2)}
                    </p>
                    <p className="text-[10px] text-muted-foreground">
                      {format(new Date(txn.created_at), 'HH:mm')}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
      <BottomNav />
    </div>
  );
};

export default ProviderWallet;
