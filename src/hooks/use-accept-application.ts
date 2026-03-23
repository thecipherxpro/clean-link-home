import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { useLanguage } from '@/i18n/LanguageContext';

interface AcceptFlowState {
  isOpen: boolean;
  applicationId: string;
  providerId: string;
  bookingId: string;
  amount: number;
}

const initialState: AcceptFlowState = {
  isOpen: false,
  applicationId: '',
  providerId: '',
  bookingId: '',
  amount: 0,
};

export const useAcceptApplication = (onSuccess?: () => void) => {
  const { language } = useLanguage();
  const pt = language === 'pt';
  const [paymentFlow, setPaymentFlow] = useState<AcceptFlowState>(initialState);
  const [processing, setProcessing] = useState(false);

  const startAcceptFlow = useCallback((params: {
    applicationId: string;
    providerId: string;
    bookingId: string;
    amount: number;
  }) => {
    setPaymentFlow({ isOpen: true, ...params });
  }, []);

  const cancelFlow = useCallback(() => {
    setPaymentFlow(initialState);
  }, []);

  const handlePaymentConfirmed = useCallback(async () => {
    const { applicationId, providerId, bookingId } = paymentFlow;
    if (!applicationId) return;
    setProcessing(true);

    try {
      // Accept the application
      await supabase.from('job_applications').update({ status: 'accepted' }).eq('id', applicationId);
      // Assign provider to booking
      await supabase.from('bookings').update({ provider_id: providerId, status: 'accepted' }).eq('id', bookingId);
      // Reject other pending applications
      await supabase.from('job_applications').update({ status: 'rejected' }).eq('booking_id', bookingId).neq('id', applicationId).eq('status', 'pending');

      // Send push notification to the accepted provider
      supabase.functions.invoke('send-push-notification', {
        body: {
          user_id: providerId,
          title: pt ? 'Candidatura aceite! 🎉' : 'Application Accepted! 🎉',
          body: pt ? 'O cliente aceitou a sua candidatura. Prepare-se para o trabalho!' : 'The customer accepted your application. Get ready for the job!',
          data: { type: 'booking', booking_id: bookingId },
        },
      }).catch(console.error);

      toast.success(pt ? 'Prestador aceite com sucesso!' : 'Provider accepted successfully!');
      setPaymentFlow(initialState);
      onSuccess?.();
    } catch {
      toast.error(pt ? 'Erro ao aceitar candidatura' : 'Failed to accept application');
    } finally {
      setProcessing(false);
    }
  }, [paymentFlow, pt, onSuccess]);

  const rejectApplication = useCallback(async (applicationId: string) => {
    try {
      await supabase.from('job_applications').update({ status: 'rejected' }).eq('id', applicationId);
      toast.success(pt ? 'Candidatura rejeitada' : 'Application rejected');
      return true;
    } catch {
      toast.error(pt ? 'Erro ao rejeitar' : 'Failed to reject');
      return false;
    }
  }, [pt]);

  return {
    paymentFlow,
    processing,
    startAcceptFlow,
    cancelFlow,
    handlePaymentConfirmed,
    rejectApplication,
  };
};
