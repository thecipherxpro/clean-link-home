import { useState, useEffect } from 'react';
import { useLanguage } from '@/i18n/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import StarRating from '@/components/StarRating';
import { Skeleton } from '@/components/ui/skeleton';
import { MessageSquare } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { pt as ptLocale } from 'date-fns/locale';

interface CustomerReview {
  id: string;
  rating: number;
  comment: string | null;
  created_at: string;
  provider_first_name: string;
}

interface CustomerReviewListProps {
  customerId: string;
}

const CustomerReviewList = ({ customerId }: CustomerReviewListProps) => {
  const { language } = useLanguage();
  const pt = language === 'pt';
  const [reviews, setReviews] = useState<CustomerReview[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const { data: reviewData } = await supabase
        .from('customer_reviews')
        .select('id, rating, comment, created_at, provider_id')
        .eq('customer_id', customerId)
        .order('created_at', { ascending: false })
        .limit(50);

      if (!reviewData || reviewData.length === 0) {
        setReviews([]);
        setLoading(false);
        return;
      }

      const providerIds = [...new Set(reviewData.map(r => r.provider_id))];
      const { data: profiles } = await supabase
        .from('profiles')
        .select('user_id, first_name')
        .in('user_id', providerIds);

      const nameMap = new Map((profiles || []).map(p => [p.user_id, p.first_name]));

      setReviews(reviewData.map(r => ({
        id: r.id,
        rating: r.rating,
        comment: r.comment,
        created_at: r.created_at,
        provider_first_name: nameMap.get(r.provider_id) || (pt ? 'Prestador' : 'Provider'),
      })));
      setLoading(false);
    };
    load();
  }, [customerId, pt]);

  if (loading) {
    return (
      <div className="space-y-3">
        {[1, 2].map(i => <Skeleton key={i} className="h-20 rounded-2xl" />)}
      </div>
    );
  }

  if (reviews.length === 0) {
    return (
      <div className="rounded-2xl border border-border bg-card p-6 text-center">
        <MessageSquare className="h-6 w-6 mx-auto mb-2 text-muted-foreground/30" />
        <p className="text-sm text-muted-foreground">
          {pt ? 'Sem avaliações ainda' : 'No reviews yet'}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {reviews.map(review => (
        <div key={review.id} className="rounded-2xl border border-border bg-card p-4">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
                <span className="text-xs font-bold text-primary">
                  {review.provider_first_name[0]?.toUpperCase() || '?'}
                </span>
              </div>
              <div>
                <p className="text-sm font-semibold text-foreground">{review.provider_first_name}</p>
                <p className="text-[10px] text-muted-foreground">
                  {format(parseISO(review.created_at), 'MMM d, yyyy', { locale: pt ? ptLocale : undefined })}
                </p>
              </div>
            </div>
            <StarRating rating={review.rating} size="sm" variant="provider" />
          </div>
          {review.comment && (
            <p className="text-sm text-foreground/80 leading-relaxed">{review.comment}</p>
          )}
        </div>
      ))}
    </div>
  );
};

export default CustomerReviewList;
