import { useState } from 'react';
import {
  MobileSheet, MobileSheetContent, MobileSheetHeader, MobileSheetTitle,
  MobileSheetBody, MobileSheetFooter,
} from '@/components/ui/mobile-sheet';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import StarRating from '@/components/StarRating';
import { useLanguage } from '@/i18n/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';

interface ReviewSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  bookingId: string;
  providerId: string;
  onReviewSubmitted?: () => void;
}

const ReviewSheet = ({ open, onOpenChange, bookingId, providerId, onReviewSubmitted }: ReviewSheetProps) => {
  const { language } = useLanguage();
  const { user } = useAuth();
  const pt = language === 'pt';

  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!user || rating === 0) return;
    setSubmitting(true);

    const { error } = await supabase.from('reviews').insert({
      booking_id: bookingId,
      customer_id: user.id,
      provider_id: providerId,
      rating,
      comment: comment.trim() || null,
    });

    if (error) {
      toast.error(pt ? 'Erro ao enviar avaliação' : 'Failed to submit review');
    } else {
      toast.success(pt ? 'Avaliação enviada!' : 'Review submitted!');
      onOpenChange(false);
      onReviewSubmitted?.();
      setRating(0);
      setComment('');
    }
    setSubmitting(false);
  };

  return (
    <MobileSheet open={open} onOpenChange={onOpenChange}>
      <MobileSheetContent>
        <MobileSheetHeader>
          <MobileSheetTitle>{pt ? 'Avaliar Prestador' : 'Rate Provider'}</MobileSheetTitle>
        </MobileSheetHeader>
        <MobileSheetBody>
          <div className="flex flex-col items-center py-4">
            <p className="text-sm text-muted-foreground mb-4">
              {pt ? 'Como foi a sua experiência?' : 'How was your experience?'}
            </p>
            <StarRating rating={rating} size="lg" interactive onRate={setRating} variant="customer" />
            {rating > 0 && (
              <p className="text-sm font-medium text-foreground mt-2">
                {rating === 1 ? (pt ? 'Mau' : 'Poor') :
                 rating === 2 ? (pt ? 'Razoável' : 'Fair') :
                 rating === 3 ? (pt ? 'Bom' : 'Good') :
                 rating === 4 ? (pt ? 'Muito Bom' : 'Very Good') :
                 (pt ? 'Excelente' : 'Excellent')}
              </p>
            )}
          </div>
          <Textarea
            placeholder={pt ? 'Deixe um comentário (opcional)...' : 'Leave a comment (optional)...'}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            className="rounded-xl resize-none"
            rows={3}
          />
        </MobileSheetBody>
        <MobileSheetFooter>
          <Button
            onClick={handleSubmit}
            disabled={rating === 0 || submitting}
            className="w-full rounded-xl h-12"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
            {pt ? 'Enviar Avaliação' : 'Submit Review'}
          </Button>
        </MobileSheetFooter>
      </MobileSheetContent>
    </MobileSheet>
  );
};

export default ReviewSheet;
