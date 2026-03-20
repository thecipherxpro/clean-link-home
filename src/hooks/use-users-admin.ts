import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface UserWithRole {
  id: string;
  user_id: string;
  first_name: string;
  last_name: string;
  phone: string | null;
  country: string | null;
  created_at: string;
  avatar_url: string | null;
  roles: string[];
}

export const useAdminUsers = () =>
  useQuery({
    queryKey: ['admin-users'],
    queryFn: async () => {
      const [profilesRes, rolesRes] = await Promise.all([
        supabase.from('profiles').select('*').order('created_at', { ascending: false }),
        supabase.from('user_roles').select('*'),
      ]);

      const roleMap: Record<string, string[]> = {};
      (rolesRes.data || []).forEach(r => {
        if (!roleMap[r.user_id]) roleMap[r.user_id] = [];
        roleMap[r.user_id].push(r.role);
      });

      return (profilesRes.data || []).map(p => ({
        ...p,
        roles: roleMap[p.user_id] || [],
      })) as UserWithRole[];
    },
    staleTime: 30_000,
  });
