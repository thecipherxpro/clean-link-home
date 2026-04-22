import { useState } from 'react';
import {
  MobileSheet,
  MobileSheetContent,
  MobileSheetHeader,
  MobileSheetTitle,
  MobileSheetBody,
  MobileSheetFooter,
} from '@/components/ui/mobile-sheet';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useLanguage } from '@/i18n/LanguageContext';
import { useToast } from '@/hooks/use-toast';
import { Clock, Send } from 'lucide-react';
import { requestExtraTime } from '@/services/workflow-service';

interface ExtraTimeRequestSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  bookingId: string;
  providerId: string;
}

const ExtraTimeRequestSheet = ({ open, onOpenChange, bookingId, providerId }: ExtraTimeRequestSheetProps) => {
  const { language } = useLanguage();
  const { toast } = useToast();
  const [reason, setReason] = useState('');
  const [sending, setSending] = useState(false);

  const handleSend = async () => {
    if (!reason.trim()) {
      toast({
        title: language === 'pt' ? 'Motivo obrigatório' : 'Reason required',
        description: language === 'pt' ? 'Por favor explique porque precisa de mais tempo' : 'Please explain why you need more time',
        variant: 'destructive',
      });
      return;
    }

    setSending(true);
    try {
      await requestExtraTime({
        bookingId,
        providerId,
        reason: reason.trim(),
        minutes: 20,
      });

      toast({ title: language === 'pt' ? 'Pedido enviado!' : 'Request sent!' });
      setReason('');
      onOpenChange(false);
    } catch (error) {
      toast({
        title: language === 'pt' ? 'Erro' : 'Error',
        description: error instanceof Error ? error.message : language === 'pt' ? 'Não foi possível enviar o pedido' : 'Could not send request',
        variant: 'destructive',
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <MobileSheet open={open} onOpenChange={onOpenChange}>
      <MobileSheetContent>
        <MobileSheetHeader>
          <div className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-primary" />
            <MobileSheetTitle>
              {language === 'pt' ? 'Solicitar Tempo Extra' : 'Request Extra Time'}
            </MobileSheetTitle>
          </div>
        </MobileSheetHeader>
        <MobileSheetBody>
          <div className="rounded-2xl bg-primary/5 p-4 mb-4 text-center">
            <p className="text-2xl font-extrabold text-primary">+20 min</p>
            <p className="text-xs text-muted-foreground mt-1">
              {language === 'pt' ? 'O cliente precisa aprovar' : 'Customer must approve'}
            </p>
          </div>

          <p className="text-sm font-medium text-foreground mb-2">
            {language === 'pt' ? 'Motivo do tempo extra *' : 'Reason for extra time *'}
          </p>
          <Textarea
            value={reason}
            onChange={e => setReason(e.target.value)}
            placeholder={language === 'pt' ? 'Explique porque precisa de mais tempo...' : 'Explain why you need more time...'}
            maxLength={300}
            rows={4}
            className="rounded-xl"
          />
          <p className="text-[11px] text-muted-foreground mt-1 text-right">{reason.length}/300</p>
        </MobileSheetBody>
        <MobileSheetFooter>
          <Button onClick={handleSend} disabled={sending || !reason.trim()} className="w-full rounded-xl gap-2">
            <Send className="h-4 w-4" />
            {sending
              ? (language === 'pt' ? 'A enviar...' : 'Sending...')
              : (language === 'pt' ? 'Enviar Pedido' : 'Send Request')}
          </Button>
        </MobileSheetFooter>
      </MobileSheetContent>
    </MobileSheet>
  );
};

export default ExtraTimeRequestSheet;
