import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export const useAdminDashboardStats = () =>
  useQuery({
    queryKey: ['admin-dashboard-stats'],
    queryFn: async () => {
      const [profilesRes, bookingsRes, rolesRes] = await Promise.all([
        supabase.from('profiles').select('id', { count: 'exact', head: true }),
        supabase.from('bookings').select('id, total_price'),
        supabase.from('user_roles').select('id', { count: 'exact', head: true }).eq('role', 'provider'),
      ]);
      const revenue = (bookingsRes.data || []).reduce((sum, b) => sum + Number(b.total_price), 0);
      return {
        users: profilesRes.count || 0,
        bookings: bookingsRes.data?.length || 0,
        providers: rolesRes.count || 0,
        revenue,
      };
    },
    staleTime: 30_000,
  });

export const useAdminFinance = () =>
  useQuery({
    queryKey: ['admin-finance'],
    queryFn: async () => {
      const { calcPlatformFee, calcProviderEarnings } = await import('@/lib/earnings');
      const [txnRes, invRes, bookingsRes] = await Promise.all([
        supabase.from('customer_transactions').select('*').order('created_at', { ascending: false }).limit(100),
        supabase.from('provider_invoices').select('*').order('period_end', { ascending: false }).limit(50),
        supabase.from('bookings').select('total_price, status'),
      ]);

      const completed = (bookingsRes.data || []).filter(b => b.status === 'completed');
      const totalRevenue = completed.reduce((s, b) => s + Number(b.total_price), 0);

      return {
        customerTxns: txnRes.data || [],
        providerInvoices: invRes.data || [],
        stats: {
          totalRevenue,
          platformFees: calcPlatformFee(totalRevenue),
          providerPayouts: calcProviderEarnings(totalRevenue),
          completedBookings: completed.length,
          pendingPayouts: (invRes.data || []).filter((i: any) => i.status === 'pending').reduce((s: number, i: any) => s + Number(i.net_amount), 0),
        },
      };
    },
    staleTime: 30_000,
  });
