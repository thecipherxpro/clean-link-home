import { useState, useEffect, useCallback } from 'react';
import { useLanguage } from '@/i18n/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useRegisterRefresh } from '@/contexts/RefreshContext';
import PortalHeader from '@/components/PortalHeader';
import BottomNav from '@/components/BottomNav';
import { Wallet, ArrowUpRight, ArrowDownLeft, RotateCcw, Briefcase, TrendingUp } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { calcProviderEarnings } from '@/lib/earnings';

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
  withdrawal: { icon: ArrowUpRight, color: 'text-destructive', bg: 'bg-red-100 dark:bg-red-900/30', sign: '-' },
  refund: { icon: RotateCcw, color: 'text-amber-600 dark:text-amber-400', bg: 'bg-amber-100 dark:bg-amber-900/30', sign: '+' },
};

const ProviderWallet = () => {
  const { language } = useLanguage();
  const { user } = useAuth();
  const [balance, setBalance] = useState<number>(0);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [completedCount, setCompletedCount] = useState(0);
  const [totalGrossEarned, setTotalGrossEarned] = useState(0);

  const pt = language === 'pt';

  const load = useCallback(async () => {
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

    const { data: completed } = await supabase
      .from('bookings')
      .select('total_price')
      .eq('provider_id', user.id)
      .eq('status', 'completed');

    if (completed) {
      setCompletedCount(completed.length);
      setTotalGrossEarned(completed.reduce((s, b) => s + Number(b.total_price), 0));
    }

    setLoading(false);
  }, [user]);

  useEffect(() => { load(); }, [load]);
  useRegisterRefresh(load);

  const totalNetEarned = calcProviderEarnings(totalGrossEarned);
  const avgPerJob = completedCount > 0 ? totalNetEarned / completedCount : 0;

  const typeLabel = (type: string) => {
    if (pt) return type === 'earning' ? 'Ganho' : type === 'withdrawal' ? 'Levantamento' : 'Reembolso';
    return type === 'earning' ? 'Earning' : type === 'withdrawal' ? 'Withdrawal' : 'Refund';
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      <PortalHeader title={pt ? 'Carteira' : 'Wallet'} showBack />
      <div className="px-5 pt-2">
        {/* Balance card */}
        <div className="rounded-2xl border border-border bg-card p-6 mb-5">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">
            {pt ? 'Saldo disponível' : 'Available balance'}
          </p>
          <p className="text-4xl font-black text-foreground tracking-tight">€{balance.toFixed(2)}</p>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-3 gap-3 mb-6">
          <div className="rounded-2xl border border-border bg-card p-3 text-center">
            <TrendingUp className="h-4 w-4 text-emerald-500 mx-auto mb-1" />
            <p className="text-lg font-black text-foreground">€{totalNetEarned.toFixed(0)}</p>
            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
              {pt ? 'Ganho' : 'Earned'}
            </p>
          </div>
          <div className="rounded-2xl border border-border bg-card p-3 text-center">
            <Briefcase className="h-4 w-4 text-primary mx-auto mb-1" />
            <p className="text-lg font-black text-foreground">{completedCount}</p>
            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
              {pt ? 'Trabalhos' : 'Jobs'}
            </p>
          </div>
          <div className="rounded-2xl border border-border bg-card p-3 text-center">
            <Wallet className="h-4 w-4 text-primary mx-auto mb-1" />
            <p className="text-lg font-black text-foreground">€{avgPerJob.toFixed(0)}</p>
            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
              {pt ? 'Média' : 'Avg/Job'}
            </p>
          </div>
        </div>

        {/* Transactions */}
        <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-3">
          {pt ? 'Transações recentes' : 'Recent transactions'}
        </h3>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map(i => <div key={i} className="h-16 rounded-xl bg-muted animate-pulse" />)}
          </div>
        ) : transactions.length === 0 ? (
          <div className="rounded-2xl border border-border bg-card p-8 text-center">
            <Wallet className="mx-auto mb-2 h-10 w-10 text-muted-foreground/40" />
            <p className="text-sm font-medium text-foreground mb-1">
              {pt ? 'Sem transações ainda' : 'No transactions yet'}
            </p>
            <p className="text-xs text-muted-foreground">
              {pt ? 'Os seus ganhos aparecerão aqui quando concluir trabalhos' : 'Your earnings will appear here when you complete jobs'}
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
                      {format(new Date(txn.created_at), 'h:mm a')}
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
