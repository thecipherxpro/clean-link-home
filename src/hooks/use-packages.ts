import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Tables } from '@/integrations/supabase/types';

export const usePackagesAndExtras = () =>
  useQuery({
    queryKey: ['packages-extras'],
    queryFn: async () => {
      const [pkgRes, extRes] = await Promise.all([
        supabase.from('packages').select('*').order('country').order('package_type'),
        supabase.from('extras').select('*').order('country').order('name_en'),
      ]);
      return {
        packages: (pkgRes.data as Tables<'packages'>[]) || [],
        extras: (extRes.data as Tables<'extras'>[]) || [],
      };
    },
    staleTime: 60_000,
  });

/** Active packages and extras for booking flow */
export const useActivePackagesAndExtras = () =>
  useQuery({
    queryKey: ['packages-extras-active'],
    queryFn: async () => {
      const [pkgRes, extRes] = await Promise.all([
        supabase.from('packages').select('*').eq('is_active', true),
        supabase.from('extras').select('*').eq('is_active', true),
      ]);
      return {
        packages: (pkgRes.data as Tables<'packages'>[]) || [],
        extras: (extRes.data as Tables<'extras'>[]) || [],
      };
    },
    staleTime: 60_000,
  });
