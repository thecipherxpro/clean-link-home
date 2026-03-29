import { getErrorMessage } from '@/lib/utils';
import { useState } from 'react';
import { useLanguage } from '@/i18n/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import {
  MobileSheet,
  MobileSheetContent,
  MobileSheetHeader,
  MobileSheetTitle,
  MobileSheetBody,
  MobileSheetFooter,
} from '@/components/ui/mobile-sheet';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { AlertCircle, Loader2, RotateCcw } from 'lucide-react';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  bookingId: string;
  amount: number;
  onRefunded: () => void;
}

const RefundSheet = ({ open, onOpenChange, bookingId, amount, onRefunded }: Props) => {
  const { language } = useLanguage();
  const { toast } = useToast();
  const pt = language === 'pt';
  const [processing, setProcessing] = useState(false);

  const handleRefund = async () => {
    setProcessing(true);
    try {
      const { data, error } = await supabase.functions.invoke('process-refund', {
        body: { bookingId, reason: 'Booking cancelled by customer' },
      });
      if (error) throw new Error(error.message);
      if (data?.error) throw new Error(data.error);

      toast({ title: pt ? 'Reembolso processado' : 'Refund processed' });
      onOpenChange(false);
      onRefunded();
    } catch (err: unknown) {
      toast({
        title: pt ? 'Erro no reembolso' : 'Refund error',
        description: getErrorMessage(err),
        variant: 'destructive',
      });
    } finally {
      setProcessing(false);
    }
  };

  return (
    <MobileSheet open={open} onOpenChange={onOpenChange}>
      <MobileSheetContent>
        <MobileSheetHeader>
          <MobileSheetTitle>
            {pt ? 'Confirmar reembolso' : 'Confirm refund'}
          </MobileSheetTitle>
        </MobileSheetHeader>

        <MobileSheetBody>
          <div className="rounded-2xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-900/20 p-4 mb-5">
            <div className="flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-foreground">
                  {pt ? 'Tem a certeza que pretende cancelar e reembolsar?' : 'Are you sure you want to cancel and refund?'}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  {pt
                    ? 'O valor será devolvido ao seu método de pagamento original. Pode demorar 5-10 dias úteis.'
                    : 'The amount will be returned to your original payment method. It may take 5-10 business days.'}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-card p-4 text-center mb-4">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">
              {pt ? 'Valor do reembolso' : 'Refund amount'}
            </p>
            <p className="text-3xl font-black text-foreground tracking-tight">€{amount.toFixed(2)}</p>
          </div>
        </MobileSheetBody>

        <MobileSheetFooter>
          <Button
            onClick={handleRefund}
            disabled={processing}
            variant="destructive"
            className="w-full gap-2 rounded-xl h-12"
          >
            {processing ? <Loader2 className="h-4 w-4 animate-spin" /> : <RotateCcw className="h-4 w-4" />}
            {pt ? `Reembolsar €${amount.toFixed(2)}` : `Refund €${amount.toFixed(2)}`}
          </Button>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="w-full rounded-xl"
          >
            {pt ? 'Voltar' : 'Go back'}
          </Button>
        </MobileSheetFooter>
      </MobileSheetContent>
    </MobileSheet>
  );
};

export default RefundSheet;
