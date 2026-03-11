import { useNavigate } from 'react-router-dom';
import { useLanguage } from '@/i18n/LanguageContext';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { CheckCircle2, XCircle, Clock, RotateCcw } from 'lucide-react';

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

interface Props {
  transactions: CustomerTxn[];
  loading: boolean;
}

const TransactionList = ({ transactions, loading }: Props) => {
  const { language } = useLanguage();
  const navigate = useNavigate();
  const pt = language === 'pt';

  return (
    <>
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
    </>
  );
};

export default TransactionList;
