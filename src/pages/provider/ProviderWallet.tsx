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
import { format, startOfWeek, endOfWeek, subWeeks } from 'date-fns';
import { calcProviderEarnings, PLATFORM_FEE_PERCENT } from '@/lib/earnings';
import {
  Wallet, ArrowUpRight, ArrowDownLeft, RotateCcw, Briefcase, TrendingUp,
  FileText, Building2, ChevronRight, CheckCircle2, Clock, Loader2,
} from 'lucide-react';
import PayoutSetupSheet from '@/components/payment/PayoutSetupSheet';

interface Transaction {
  id: string;
  amount: number;
  type: 'earning' | 'withdrawal' | 'refund';
  description: string | null;
  created_at: string;
  booking_id: string | null;
}

interface Invoice {
  id: string;
  period_start: string;
  period_end: string;
  gross_amount: number;
  platform_fee: number;
  net_amount: number;
  jobs_count: number;
  status: 'pending' | 'paid' | 'cancelled';
  paid_at: string | null;
  created_at: string;
}

interface PayoutInfo {
  id: string;
  iban: string;
  legal_full_name: string;
  street: string;
  city: string;
  postal_code: string;
  country: string;
  date_of_birth: string;
}

const typeConfig = {
  earning: { icon: ArrowDownLeft, color: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-100 dark:bg-emerald-900/30', sign: '+' },
  withdrawal: { icon: ArrowUpRight, color: 'text-destructive', bg: 'bg-red-100 dark:bg-red-900/30', sign: '-' },
  refund: { icon: RotateCcw, color: 'text-amber-600 dark:text-amber-400', bg: 'bg-amber-100 dark:bg-amber-900/30', sign: '+' },
};

const ProviderWallet = () => {
  const { language } = useLanguage();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [balance, setBalance] = useState<number>(0);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [payoutInfo, setPayoutInfo] = useState<PayoutInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [completedCount, setCompletedCount] = useState(0);
  const [totalGrossEarned, setTotalGrossEarned] = useState(0);
  const [showPayoutSetup, setShowPayoutSetup] = useState(false);
  const [activeTab, setActiveTab] = useState<'transactions' | 'invoices'>('transactions');

  const pt = language === 'pt';

  const load = useCallback(async () => {
    if (!user) return;

    const [walletRes, completedRes, payoutRes, invoiceRes] = await Promise.all([
      supabase.from('wallets').select('id, balance').eq('user_id', user.id).single(),
      supabase.from('bookings').select('total_price').eq('provider_id', user.id).eq('status', 'completed'),
      supabase.from('provider_payout_info').select('*').eq('user_id', user.id).single(),
      supabase.from('provider_invoices').select('*').eq('provider_id', user.id).order('period_end', { ascending: false }).limit(20),
    ]);

    if (walletRes.data) {
      setBalance(Number(walletRes.data.balance));
      const { data: txns } = await supabase
        .from('transactions')
        .select('*')
        .eq('wallet_id', walletRes.data.id)
        .order('created_at', { ascending: false })
        .limit(50);
      setTransactions((txns as Transaction[]) || []);
    }

    if (completedRes.data) {
      setCompletedCount(completedRes.data.length);
      setTotalGrossEarned(completedRes.data.reduce((s, b) => s + Number(b.total_price), 0));
    }

    setPayoutInfo(payoutRes.data as PayoutInfo | null);
    setInvoices((invoiceRes.data as Invoice[]) || []);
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

  const invoiceStatusLabel = (status: string) => {
    if (pt) return status === 'paid' ? 'Pago' : status === 'pending' ? 'Pendente' : 'Cancelado';
    return status === 'paid' ? 'Paid' : status === 'pending' ? 'Pending' : 'Cancelled';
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
          <p className="text-[10px] text-muted-foreground mt-1">
            {pt ? `${(PLATFORM_FEE_PERCENT * 100).toFixed(0)}% taxa plataforma aplicada` : `${(PLATFORM_FEE_PERCENT * 100).toFixed(0)}% platform fee applied`}
          </p>
        </div>

        {/* Payout setup banner */}
        {!loading && !payoutInfo && (
          <button
            onClick={() => setShowPayoutSetup(true)}
            className="w-full flex items-center gap-3 rounded-2xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-900/20 p-4 mb-5 text-left"
          >
            <Building2 className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0" />
            <div className="flex-1">
              <p className="text-sm font-semibold text-foreground">
                {pt ? 'Configure o seu pagamento' : 'Set up your payout'}
              </p>
              <p className="text-xs text-muted-foreground">
                {pt ? 'Adicione IBAN para receber pagamentos' : 'Add your IBAN to receive payments'}
              </p>
            </div>
            <ChevronRight className="h-4 w-4 text-muted-foreground" />
          </button>
        )}

        {!loading && payoutInfo && (
          <button
            onClick={() => setShowPayoutSetup(true)}
            className="w-full flex items-center gap-3 rounded-2xl border border-border bg-card p-4 mb-5 text-left"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 dark:bg-emerald-900/30">
              <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-foreground">
                {pt ? 'Pagamento configurado' : 'Payout configured'}
              </p>
              <p className="text-xs text-muted-foreground truncate">
                IBAN: ****{payoutInfo.iban.slice(-4)}
              </p>
            </div>
            <ChevronRight className="h-4 w-4 text-muted-foreground" />
          </button>
        )}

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

        {/* Tabs */}
        <div className="flex gap-1 p-1 rounded-xl bg-muted mb-4">
          <button
            onClick={() => setActiveTab('transactions')}
            className={cn(
              'flex-1 py-2 text-xs font-semibold rounded-lg transition-all',
              activeTab === 'transactions' ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground'
            )}
          >
            {pt ? 'Transações' : 'Transactions'}
          </button>
          <button
            onClick={() => setActiveTab('invoices')}
            className={cn(
              'flex-1 py-2 text-xs font-semibold rounded-lg transition-all',
              activeTab === 'invoices' ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground'
            )}
          >
            {pt ? 'Faturas' : 'Invoices'}
          </button>
        </div>

        {activeTab === 'transactions' && (
          <>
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
                    <button
                      key={txn.id}
                      onClick={() => txn.booking_id && navigate(`/provider/active-job/${txn.booking_id}`)}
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
                    </button>
                  );
                })}
              </div>
            )}
          </>
        )}

        {activeTab === 'invoices' && (
          <>
            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3].map(i => <div key={i} className="h-20 rounded-xl bg-muted animate-pulse" />)}
              </div>
            ) : invoices.length === 0 ? (
              <div className="rounded-2xl border border-border bg-card p-8 text-center">
                <FileText className="mx-auto mb-2 h-10 w-10 text-muted-foreground/40" />
                <p className="text-sm font-medium text-foreground mb-1">
                  {pt ? 'Sem faturas ainda' : 'No invoices yet'}
                </p>
                <p className="text-xs text-muted-foreground">
                  {pt ? 'Faturas quinzenais aparecerão aqui' : 'Bi-weekly invoices will appear here'}
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {invoices.map(inv => (
                  <div key={inv.id} className="rounded-xl border border-border bg-card p-4">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <FileText className="h-4 w-4 text-primary" />
                        <p className="text-sm font-semibold text-foreground">
                          {format(new Date(inv.period_start), 'MMM d')} – {format(new Date(inv.period_end), 'MMM d, yyyy')}
                        </p>
                      </div>
                      <span className={cn(
                        'text-[10px] font-bold uppercase px-2 py-0.5 rounded-full',
                        inv.status === 'paid' ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400' :
                        inv.status === 'pending' ? 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400' :
                        'bg-red-100 dark:bg-red-900/30 text-destructive'
                      )}>
                        {invoiceStatusLabel(inv.status)}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-center">
                      <div>
                        <p className="text-[10px] text-muted-foreground uppercase">{pt ? 'Bruto' : 'Gross'}</p>
                        <p className="text-sm font-bold text-foreground">€{Number(inv.gross_amount).toFixed(2)}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-muted-foreground uppercase">{pt ? 'Taxa' : 'Fee'}</p>
                        <p className="text-sm font-bold text-destructive">-€{Number(inv.platform_fee).toFixed(2)}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-muted-foreground uppercase">{pt ? 'Líquido' : 'Net'}</p>
                        <p className="text-sm font-bold text-emerald-600 dark:text-emerald-400">€{Number(inv.net_amount).toFixed(2)}</p>
                      </div>
                    </div>
                    <p className="text-[10px] text-muted-foreground mt-2 text-center">
                      {inv.jobs_count} {pt ? 'trabalhos' : 'jobs'}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>

      <PayoutSetupSheet
        open={showPayoutSetup}
        onOpenChange={setShowPayoutSetup}
        existingInfo={payoutInfo}
        onSaved={load}
      />
      <BottomNav />
    </div>
  );
};

export default ProviderWallet;
