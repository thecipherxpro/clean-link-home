import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Tables } from '@/integrations/supabase/types';

export type Address = Tables<'addresses'>;

export const useAddresses = (userId: string | undefined) =>
  useQuery({
    queryKey: ['addresses', userId],
    queryFn: async () => {
      if (!userId) return [];
      const { data } = await supabase
        .from('addresses')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: true });
      return (data as Address[]) || [];
    },
    enabled: !!userId,
    staleTime: 60_000,
  });
