import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface ProfileStats {
  totalBookings: number;
  cancellations: number;
  acceptanceRate: number | null; // only for providers
  loading: boolean;
}

export const useProfileStats = (userId: string | undefined, role: 'customer' | 'provider'): ProfileStats => {
  const [stats, setStats] = useState<ProfileStats>({
    totalBookings: 0,
    cancellations: 0,
    acceptanceRate: null,
    loading: true,
  });

  useEffect(() => {
    if (!userId) {
      setStats(s => ({ ...s, loading: false }));
      return;
    }

    const load = async () => {
      const col = role === 'customer' ? 'customer_id' : 'provider_id';

      // Total bookings
      const { count: totalCount } = await supabase
        .from('bookings')
        .select('id', { count: 'exact', head: true })
        .eq(col, userId);

      // Cancellations
      const { count: cancelCount } = await supabase
        .from('bookings')
        .select('id', { count: 'exact', head: true })
        .eq(col, userId)
        .eq('status', 'cancelled');

      let acceptanceRate: number | null = null;

      if (role === 'provider') {
        const { count: totalApps } = await supabase
          .from('job_applications')
          .select('id', { count: 'exact', head: true })
          .eq('provider_id', userId);

        const { count: acceptedApps } = await supabase
          .from('job_applications')
          .select('id', { count: 'exact', head: true })
          .eq('provider_id', userId)
          .eq('status', 'accepted');

        if (totalApps && totalApps > 0) {
          acceptanceRate = Math.round(((acceptedApps || 0) / totalApps) * 100);
        }
      }

      setStats({
        totalBookings: totalCount || 0,
        cancellations: cancelCount || 0,
        acceptanceRate,
        loading: false,
      });
    };

    load();
  }, [userId, role]);

  return stats;
};
