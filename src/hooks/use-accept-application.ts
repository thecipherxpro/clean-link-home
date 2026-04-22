import { useState, useCallback } from 'react';
import { toast } from 'sonner';

import { useLanguage } from '@/i18n/LanguageContext';
import { acceptApplicationWithPayment } from '@/services/workflow-service';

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
      await acceptApplicationWithPayment({ applicationId, providerId, bookingId });
      toast.success(pt ? 'Prestador aceite com sucesso!' : 'Provider accepted successfully!');
      setPaymentFlow(initialState);
      onSuccess?.();
    } catch {
      toast.error(pt ? 'Erro ao aceitar candidatura' : 'Failed to accept application');
    } finally {
      setProcessing(false);
    }
  }, [onSuccess, paymentFlow, pt]);

  const rejectApplication = useCallback(async (applicationId: string) => {
    try {
      const { supabase } = await import('@/integrations/supabase/client');
      const { error } = await supabase.from('job_applications').update({ status: 'rejected' }).eq('id', applicationId);
      if (error) throw error;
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
