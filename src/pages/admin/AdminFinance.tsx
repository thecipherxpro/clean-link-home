import { useState, useEffect, useCallback } from 'react';
import { useLanguage } from '@/i18n/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { calcPlatformFee, calcProviderEarnings, PLATFORM_FEE_PERCENT } from '@/lib/earnings';
import {
  DollarSign, TrendingUp, Users, FileText, CreditCard,
  CheckCircle2, XCircle, Clock, RotateCcw, Briefcase,
} from 'lucide-react';

interface CustomerTxn {
  id: string;
  customer_id: string;
  amount: number;
  status: string;
  description: string | null;
  created_at: string;
}

interface ProviderInvoice {
  id: string;
  provider_id: string;
  period_start: string;
  period_end: string;
  gross_amount: number;
  platform_fee: number;
  net_amount: number;
  jobs_count: number;
  status: string;
}

const statusConfig: Record<string, { icon: any; color: string; bg: string }> = {
  succeeded: { icon: CheckCircle2, color: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-100 dark:bg-emerald-900/30' },
  failed: { icon: XCircle, color: 'text-destructive', bg: 'bg-red-100 dark:bg-red-900/30' },
  pending: { icon: Clock, color: 'text-amber-600 dark:text-amber-400', bg: 'bg-amber-100 dark:bg-amber-900/30' },
  refunded: { icon: RotateCcw, color: 'text-blue-600 dark:text-blue-400', bg: 'bg-blue-100 dark:bg-blue-900/30' },
  paid: { icon: CheckCircle2, color: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-100 dark:bg-emerald-900/30' },
};

const AdminFinance = () => {
  const { language } = useLanguage();
  const pt = language === 'pt';

  const [activeTab, setActiveTab] = useState<'overview' | 'transactions' | 'invoices'>('overview');
  const [customerTxns, setCustomerTxns] = useState<CustomerTxn[]>([]);
  const [providerInvoices, setProviderInvoices] = useState<ProviderInvoice[]>([]);
  const [stats, setStats] = useState({
    totalRevenue: 0, platformFees: 0, providerPayouts: 0,
    completedBookings: 0, pendingPayouts: 0,
  });
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const [txnRes, invRes, bookingsRes] = await Promise.all([
      supabase.from('customer_transactions').select('*').order('created_at', { ascending: false }).limit(100),
      supabase.from('provider_invoices').select('*').order('period_end', { ascending: false }).limit(50),
      supabase.from('bookings').select('total_price, status'),
    ]);

    setCustomerTxns((txnRes.data as CustomerTxn[]) || []);
    setProviderInvoices((invRes.data as ProviderInvoice[]) || []);

    const completed = (bookingsRes.data || []).filter(b => b.status === 'completed');
    const totalRevenue = completed.reduce((s, b) => s + Number(b.total_price), 0);
    const platformFees = calcPlatformFee(totalRevenue);
    const providerPayouts = calcProviderEarnings(totalRevenue);
    const pendingPayouts = (invRes.data || [])
      .filter((i: any) => i.status === 'pending')
      .reduce((s: number, i: any) => s + Number(i.net_amount), 0);

    setStats({
      totalRevenue,
      platformFees,
      providerPayouts,
      completedBookings: completed.length,
      pendingPayouts,
    });
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  return (
    <div className="space-y-5">
      {/* Stats cards */}
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-border bg-card p-4">
          <div className="flex items-center gap-2 mb-2">
            <DollarSign className="h-4 w-4 text-emerald-500" />
            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
              {pt ? 'Receita total' : 'Total revenue'}
            </p>
          </div>
          <p className="text-2xl font-black text-foreground">€{stats.totalRevenue.toFixed(0)}</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-4">
          <div className="flex items-center gap-2 mb-2">
            <TrendingUp className="h-4 w-4 text-primary" />
            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
              {pt ? 'Taxas plataforma' : 'Platform fees'}
            </p>
          </div>
          <p className="text-2xl font-black text-foreground">€{stats.platformFees.toFixed(0)}</p>
          <p className="text-[10px] text-muted-foreground">{(PLATFORM_FEE_PERCENT * 100).toFixed(0)}%</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-4">
          <div className="flex items-center gap-2 mb-2">
            <Users className="h-4 w-4 text-blue-500" />
            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
              {pt ? 'Pago a providers' : 'Provider payouts'}
            </p>
          </div>
          <p className="text-2xl font-black text-foreground">€{stats.providerPayouts.toFixed(0)}</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-4">
          <div className="flex items-center gap-2 mb-2">
            <Clock className="h-4 w-4 text-amber-500" />
            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
              {pt ? 'Pagamentos pendentes' : 'Pending payouts'}
            </p>
          </div>
          <p className="text-2xl font-black text-foreground">€{stats.pendingPayouts.toFixed(0)}</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 rounded-xl bg-muted">
        {(['overview', 'transactions', 'invoices'] as const).map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={cn(
              'flex-1 py-2 text-xs font-semibold rounded-lg transition-all',
              activeTab === tab ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground'
            )}
          >
            {tab === 'overview' ? (pt ? 'Resumo' : 'Overview') :
             tab === 'transactions' ? (pt ? 'Transações' : 'Transactions') :
             (pt ? 'Faturas' : 'Invoices')}
          </button>
        ))}
      </div>

      {/* Overview */}
      {activeTab === 'overview' && (
        <div className="rounded-2xl border border-border bg-card p-5">
          <h3 className="text-sm font-bold text-foreground mb-3">
            {pt ? 'Resumo financeiro' : 'Financial summary'}
          </h3>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">{pt ? 'Reservas concluídas' : 'Completed bookings'}</span>
              <span className="text-sm font-bold text-foreground">{stats.completedBookings}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">{pt ? 'Volume total' : 'Total volume'}</span>
              <span className="text-sm font-bold text-foreground">€{stats.totalRevenue.toFixed(2)}</span>
            </div>
            <div className="h-px bg-border" />
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">{pt ? 'Receita plataforma (15%)' : 'Platform revenue (15%)'}</span>
              <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400">€{stats.platformFees.toFixed(2)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">{pt ? 'Pago a providers (85%)' : 'Provider payouts (85%)'}</span>
              <span className="text-sm font-bold text-foreground">€{stats.providerPayouts.toFixed(2)}</span>
            </div>
          </div>
        </div>
      )}

      {/* Customer Transactions */}
      {activeTab === 'transactions' && (
        loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map(i => <div key={i} className="h-16 rounded-xl bg-muted animate-pulse" />)}
          </div>
        ) : customerTxns.length === 0 ? (
          <div className="rounded-2xl border border-border bg-card p-8 text-center">
            <CreditCard className="mx-auto mb-2 h-10 w-10 text-muted-foreground/40" />
            <p className="text-sm font-medium text-foreground">{pt ? 'Sem transações' : 'No transactions'}</p>
          </div>
        ) : (
          <div className="space-y-2">
            {customerTxns.map(txn => {
              const cfg = statusConfig[txn.status] || statusConfig.pending;
              const Icon = cfg.icon;
              return (
                <div key={txn.id} className="flex items-center gap-3 rounded-xl border border-border bg-card p-3">
                  <div className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', cfg.bg)}>
                    <Icon className={cn('h-5 w-5', cfg.color)} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground">{txn.description || txn.status}</p>
                    <p className="text-xs text-muted-foreground">{format(new Date(txn.created_at), 'MMM d, yyyy h:mm a')}</p>
                  </div>
                  <p className="text-sm font-bold text-foreground shrink-0">€{Number(txn.amount).toFixed(2)}</p>
                </div>
              );
            })}
          </div>
        )
      )}

      {/* Provider Invoices */}
      {activeTab === 'invoices' && (
        loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map(i => <div key={i} className="h-20 rounded-xl bg-muted animate-pulse" />)}
          </div>
        ) : providerInvoices.length === 0 ? (
          <div className="rounded-2xl border border-border bg-card p-8 text-center">
            <FileText className="mx-auto mb-2 h-10 w-10 text-muted-foreground/40" />
            <p className="text-sm font-medium text-foreground">{pt ? 'Sem faturas' : 'No invoices'}</p>
          </div>
        ) : (
          <div className="space-y-2">
            {providerInvoices.map(inv => {
              const cfg = statusConfig[inv.status] || statusConfig.pending;
              return (
                <div key={inv.id} className="rounded-xl border border-border bg-card p-4">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm font-semibold text-foreground">
                      {format(new Date(inv.period_start), 'MMM d')} – {format(new Date(inv.period_end), 'MMM d')}
                    </p>
                    <span className={cn(
                      'text-[10px] font-bold uppercase px-2 py-0.5 rounded-full',
                      cfg.bg, cfg.color
                    )}>
                      {inv.status}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center text-xs">
                    <div>
                      <p className="text-muted-foreground">{pt ? 'Bruto' : 'Gross'}</p>
                      <p className="font-bold text-foreground">€{Number(inv.gross_amount).toFixed(2)}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">{pt ? 'Taxa' : 'Fee'}</p>
                      <p className="font-bold text-destructive">-€{Number(inv.platform_fee).toFixed(2)}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">{pt ? 'Líquido' : 'Net'}</p>
                      <p className="font-bold text-emerald-600 dark:text-emerald-400">€{Number(inv.net_amount).toFixed(2)}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )
      )}
    </div>
  );
};

export default AdminFinance;
