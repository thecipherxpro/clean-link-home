import {
  MobileSheet,
  MobileSheetContent,
  MobileSheetHeader,
  MobileSheetTitle,
  MobileSheetBody,
  MobileSheetFooter,
} from '@/components/ui/mobile-sheet';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/i18n/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Clock, Check, X } from 'lucide-react';
import { useState } from 'react';

interface ExtraTimeRequest {
  id: string;
  booking_id: string;
  reason: string;
  minutes: number;
  status: string;
  created_at: string;
}

interface ExtraTimeApprovalSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  request: ExtraTimeRequest | null;
}

const ExtraTimeApprovalSheet = ({ open, onOpenChange, request }: ExtraTimeApprovalSheetProps) => {
  const { language } = useLanguage();
  const { toast } = useToast();
  const [processing, setProcessing] = useState(false);

  if (!request) return null;

  const handleRespond = async (approved: boolean) => {
    setProcessing(true);

    // Update request status
    const { error: reqErr } = await supabase
      .from('extra_time_requests')
      .update({ status: approved ? 'approved' : 'rejected', responded_at: new Date().toISOString() })
      .eq('id', request.id);

    if (reqErr) {
      toast({ title: language === 'pt' ? 'Erro' : 'Error', description: reqErr.message, variant: 'destructive' });
      setProcessing(false);
      return;
    }

    // If approved, add extra time to booking
    if (approved) {
      // Get current extra_time_minutes and add
      const { data: booking } = await supabase
        .from('bookings')
        .select('extra_time_minutes')
        .eq('id', request.booking_id)
        .single();

      const current = booking?.extra_time_minutes || 0;
      await supabase
        .from('bookings')
        .update({ extra_time_minutes: current + request.minutes })
        .eq('id', request.booking_id);
    }

    toast({
      title: approved
        ? (language === 'pt' ? 'Tempo extra aprovado' : 'Extra time approved')
        : (language === 'pt' ? 'Tempo extra rejeitado' : 'Extra time rejected'),
    });
    setProcessing(false);
    onOpenChange(false);
  };

  return (
    <MobileSheet open={open} onOpenChange={onOpenChange}>
      <MobileSheetContent>
        <MobileSheetHeader>
          <div className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-amber-500" />
            <MobileSheetTitle>
              {language === 'pt' ? 'Pedido de Tempo Extra' : 'Extra Time Request'}
            </MobileSheetTitle>
          </div>
        </MobileSheetHeader>
        <MobileSheetBody>
          <div className="rounded-2xl bg-amber-50 dark:bg-amber-900/20 p-4 mb-4 text-center">
            <p className="text-2xl font-extrabold text-amber-600 dark:text-amber-400">+{request.minutes} min</p>
            <p className="text-xs text-muted-foreground mt-1">
              {language === 'pt' ? 'Solicitado pelo prestador' : 'Requested by provider'}
            </p>
          </div>

          <p className="text-sm font-medium text-foreground mb-2">
            {language === 'pt' ? 'Motivo:' : 'Reason:'}
          </p>
          <div className="rounded-xl bg-muted p-3">
            <p className="text-sm text-foreground">{request.reason}</p>
          </div>
        </MobileSheetBody>
        <MobileSheetFooter>
          <div className="flex gap-3 w-full">
            <Button
              variant="outline"
              onClick={() => handleRespond(false)}
              disabled={processing}
              className="flex-1 rounded-xl gap-2"
            >
              <X className="h-4 w-4" />
              {language === 'pt' ? 'Rejeitar' : 'Reject'}
            </Button>
            <Button
              onClick={() => handleRespond(true)}
              disabled={processing}
              className="flex-1 rounded-xl gap-2"
            >
              <Check className="h-4 w-4" />
              {language === 'pt' ? 'Aprovar' : 'Approve'}
            </Button>
          </div>
        </MobileSheetFooter>
      </MobileSheetContent>
    </MobileSheet>
  );
};

export default ExtraTimeApprovalSheet;
