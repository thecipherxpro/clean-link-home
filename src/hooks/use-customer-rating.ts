import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface CustomerRating {
  avgRating: number;
  reviewCount: number;
  loading: boolean;
}

export const useCustomerRating = (customerId: string | undefined): CustomerRating => {
  const [avgRating, setAvgRating] = useState(0);
  const [reviewCount, setReviewCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!customerId) {
      setLoading(false);
      return;
    }

    const fetch = async () => {
      const { data, error } = await supabase.rpc('get_customer_rating', {
        _customer_id: customerId,
      });

      if (!error && data && data.length > 0) {
        setAvgRating(Number(data[0].avg_rating) || 0);
        setReviewCount(Number(data[0].review_count) || 0);
      }
      setLoading(false);
    };

    fetch();
  }, [customerId]);

  return { avgRating, reviewCount, loading };
};
