import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export const useProviderWallet = (userId: string | undefined) =>
  useQuery({
    queryKey: ['wallet', userId],
    queryFn: async () => {
      if (!userId) return { balance: 0, transactions: [], invoices: [], payoutInfo: null, completedCount: 0, totalGrossEarned: 0 };

      const [walletRes, completedRes, payoutRes, invoiceRes] = await Promise.all([
        supabase.from('wallets').select('id, balance').eq('user_id', userId).single(),
        supabase.from('bookings').select('total_price').eq('provider_id', userId).eq('status', 'completed'),
        supabase.from('provider_payout_info').select('*').eq('user_id', userId).single(),
        supabase.from('provider_invoices').select('*').eq('provider_id', userId).order('period_end', { ascending: false }).limit(20),
      ]);

      let transactions: any[] = [];
      if (walletRes.data) {
        const { data: txns } = await supabase
          .from('transactions')
          .select('*')
          .eq('wallet_id', walletRes.data.id)
          .order('created_at', { ascending: false })
          .limit(50);
        transactions = txns || [];
      }

      return {
        balance: walletRes.data ? Number(walletRes.data.balance) : 0,
        transactions,
        invoices: invoiceRes.data || [],
        payoutInfo: payoutRes.data || null,
        completedCount: completedRes.data?.length || 0,
        totalGrossEarned: (completedRes.data || []).reduce((s: number, b: any) => s + Number(b.total_price), 0),
      };
    },
    enabled: !!userId,
    staleTime: 30_000,
  });
