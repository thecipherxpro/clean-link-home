import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export type CTABannerRow = {
  id: string;
  title: string;
  title_pt: string | null;
  image_url: string;
  image_alt: string | null;
  button_text: string;
  button_text_pt: string | null;
  button_link: string;
  bg_color: string;
  text_color: string;
  button_bg_color: string;
  button_text_color: string;
  sort_order: number;
  is_active: boolean;
  created_at: string;
};

export function useCtaBanners() {
  return useQuery({
    queryKey: ['cta-banners'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('cta_banners' as any)
        .select('*')
        .eq('is_active', true)
        .order('sort_order', { ascending: true });
      if (error) throw error;
      return (data || []) as unknown as CTABannerRow[];
    },
  });
}

export function useAdminCtaBanners() {
  return useQuery({
    queryKey: ['cta-banners-admin'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('cta_banners' as any)
        .select('*')
        .order('sort_order', { ascending: true });
      if (error) throw error;
      return (data || []) as unknown as CTABannerRow[];
    },
  });
}

export function useUpsertBanner() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (banner: Partial<CTABannerRow> & { title: string; image_url: string; button_text: string }) => {
      const { id, created_at, ...rest } = banner as any;
      if (id) {
        const { error } = await supabase.from('cta_banners' as any).update(rest).eq('id', id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('cta_banners' as any).insert(rest);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['cta-banners'] });
      qc.invalidateQueries({ queryKey: ['cta-banners-admin'] });
    },
  });
}

export function useDeleteBanner() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('cta_banners' as any).delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['cta-banners'] });
      qc.invalidateQueries({ queryKey: ['cta-banners-admin'] });
    },
  });
}
