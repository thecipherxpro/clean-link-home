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
import { Loader2, Star, PartyPopper } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import UserAvatar from '@/components/UserAvatar';

interface ProviderReviewSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  bookingId: string;
  customerId: string;
  customerName?: string;
  customerAvatar?: string | null;
  onReviewSubmitted?: () => void;
}

const RATING_LABELS_EN = ['', 'Poor', 'Fair', 'Good', 'Very Good', 'Excellent'];
const RATING_LABELS_PT = ['', 'Mau', 'Razoável', 'Bom', 'Muito Bom', 'Excelente'];

const ProviderReviewSheet = ({
  open,
  onOpenChange,
  bookingId,
  customerId,
  customerName = '',
  customerAvatar,
  onReviewSubmitted,
}: ProviderReviewSheetProps) => {
  const { language } = useLanguage();
  const { user } = useAuth();
  const pt = language === 'pt';

  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async () => {
    if (!user || rating === 0) return;
    setSubmitting(true);

    const { error } = await supabase.from('customer_reviews').insert({
      booking_id: bookingId,
      provider_id: user.id,
      customer_id: customerId,
      rating,
      comment: comment.trim() || null,
    });

    if (error) {
      toast.error(pt ? 'Erro ao enviar avaliação' : 'Failed to submit review');
    } else {
      setSubmitted(true);
      onReviewSubmitted?.();
      setTimeout(() => {
        onOpenChange(false);
        setRating(0);
        setComment('');
        setSubmitted(false);
      }, 1800);
    }
    setSubmitting(false);
  };

  const handleSkip = () => {
    onOpenChange(false);
    setRating(0);
    setComment('');
  };

  return (
    <MobileSheet open={open} onOpenChange={onOpenChange}>
      <MobileSheetContent>
        <MobileSheetHeader>
          <MobileSheetTitle>
            {pt ? 'Avaliar Cliente' : 'Rate Customer'}
          </MobileSheetTitle>
        </MobileSheetHeader>
        <MobileSheetBody>
          <AnimatePresence mode="wait">
            {submitted ? (
              <motion.div
                key="success"
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="flex flex-col items-center py-8"
              >
                <div className="h-16 w-16 rounded-full bg-success/15 flex items-center justify-center mb-4">
                  <PartyPopper className="h-8 w-8 text-success" />
                </div>
                <p className="text-lg font-black text-foreground tracking-tight">
                  {pt ? 'Obrigado!' : 'Thank you!'}
                </p>
                <p className="text-sm text-muted-foreground mt-1">
                  {pt ? 'Avaliação enviada com sucesso' : 'Review submitted successfully'}
                </p>
              </motion.div>
            ) : (
              <motion.div key="form" initial={{ opacity: 1 }} exit={{ opacity: 0 }}>
                {/* Customer avatar + name */}
                <div className="flex flex-col items-center pt-2 pb-4">
                  <UserAvatar
                    firstName={customerName.split(' ')[0] || '?'}
                    lastName={customerName.split(' ').slice(1).join(' ') || ''}
                    avatarUrl={customerAvatar}
                    className="h-16 w-16 text-lg bg-foreground text-background"
                  />
                  <p className="text-base font-bold text-foreground mt-3">{customerName}</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    {pt ? 'Como foi trabalhar com este cliente?' : 'How was working with this customer?'}
                  </p>
                </div>

                {/* Stars */}
                <div className="flex flex-col items-center py-3">
                  <StarRating rating={rating} size="lg" interactive onRate={setRating} variant="provider" />
                  {rating > 0 && (
                    <motion.p
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="text-sm font-semibold text-foreground mt-2.5"
                    >
                      {(pt ? RATING_LABELS_PT : RATING_LABELS_EN)[rating]}
                    </motion.p>
                  )}
                </div>

                {/* Comment */}
                <AnimatePresence>
                  {rating > 0 && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="overflow-hidden"
                    >
                      <Textarea
                        placeholder={pt ? 'Deixe um comentário (opcional)...' : 'Leave a comment (optional)...'}
                        value={comment}
                        onChange={(e) => setComment(e.target.value)}
                        className="rounded-xl resize-none mt-2"
                        rows={3}
                      />
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            )}
          </AnimatePresence>
        </MobileSheetBody>
        {!submitted && (
          <MobileSheetFooter>
            <div className="space-y-2 w-full">
              <Button
                onClick={handleSubmit}
                disabled={rating === 0 || submitting}
                className="w-full rounded-xl h-12 font-bold"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                <Star className="h-4 w-4 mr-1.5" />
                {pt ? 'Enviar Avaliação' : 'Submit Review'}
              </Button>
              <Button
                variant="ghost"
                onClick={handleSkip}
                className="w-full rounded-xl h-10 text-muted-foreground text-sm"
              >
                {pt ? 'Pular por agora' : 'Skip for now'}
              </Button>
            </div>
          </MobileSheetFooter>
        )}
      </MobileSheetContent>
    </MobileSheet>
  );
};

export default ProviderReviewSheet;
