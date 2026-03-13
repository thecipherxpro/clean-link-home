import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface ProviderRating {
  avgRating: number;
  reviewCount: number;
  loading: boolean;
}

export const useProviderRating = (providerId: string | undefined): ProviderRating => {
  const [avgRating, setAvgRating] = useState(0);
  const [reviewCount, setReviewCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!providerId) {
      setLoading(false);
      return;
    }

    const fetch = async () => {
      const { data, error } = await supabase.rpc('get_provider_rating', {
        _provider_id: providerId,
      });

      if (!error && data && data.length > 0) {
        setAvgRating(Number(data[0].avg_rating) || 0);
        setReviewCount(Number(data[0].review_count) || 0);
      }
      setLoading(false);
    };

    fetch();
  }, [providerId]);

  return { avgRating, reviewCount, loading };
};
