import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export const useAdminAnalytics = () =>
  useQuery({
    queryKey: ['admin-analytics'],
    queryFn: async () => {
      const { data: bookings } = await supabase
        .from('bookings')
        .select('status, total_price, scheduled_date');

      const statusCounts: Record<string, number> = {};
      const revByDate: Record<string, number> = {};

      (bookings || []).forEach(b => {
        statusCounts[b.status] = (statusCounts[b.status] || 0) + 1;
        if (b.scheduled_date) {
          revByDate[b.scheduled_date] = (revByDate[b.scheduled_date] || 0) + Number(b.total_price);
        }
      });

      const statusData = Object.entries(statusCounts).map(([name, value]) => ({ name, value }));
      const revenueData = Object.entries(revByDate)
        .sort(([a], [b]) => a.localeCompare(b))
        .slice(-30)
        .map(([date, revenue]) => ({ date, revenue }));

      return { statusData, revenueData };
    },
    staleTime: 30_000,
  });
