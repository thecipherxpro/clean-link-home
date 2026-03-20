import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export const usePaymentCards = (userId: string | undefined) =>
  useQuery({
    queryKey: ['payment-cards', userId],
    queryFn: async () => {
      if (!userId) return { cards: [], transactions: [] };
      const [cardsRes, txnsRes] = await Promise.all([
        supabase.from('payment_cards').select('*').eq('user_id', userId).order('is_default', { ascending: false }).order('created_at', { ascending: false }),
        supabase.from('customer_transactions').select('*').eq('customer_id', userId).order('created_at', { ascending: false }).limit(50),
      ]);
      return {
        cards: cardsRes.data || [],
        transactions: txnsRes.data || [],
      };
    },
    enabled: !!userId,
    staleTime: 30_000,
  });
