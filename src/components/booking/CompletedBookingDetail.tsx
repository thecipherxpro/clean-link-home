import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '@/i18n/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useProviderRating } from '@/hooks/use-provider-rating';
import PortalHeader from '@/components/PortalHeader';
import ProviderBannerCard from './ProviderBannerCard';
import ReviewSheet from '@/components/ReviewSheet';
import StarRating from '@/components/StarRating';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Star, RotateCcw, CheckCircle, Image } from 'lucide-react';
import type { BookingFull, PersonProfile } from './BookingDetailShared';
import {
  MapSection, StatusBadge, ServiceDetailsSection,
  PropertyDetailsSection, ReceiptSection, ReferenceSection, SectionTitle,
} from './BookingDetailShared';

const CompletedBookingDetail = ({ booking }: { booking: BookingFull }) => {
  const navigate = useNavigate();
  const { language } = useLanguage();
  const { user } = useAuth();
  const pt = language === 'pt';
  const addr = booking.addresses;

  const [provider, setProvider] = useState<PersonProfile | null>(null);
  const [reviewSheetOpen, setReviewSheetOpen] = useState(false);
  const [existingReview, setExistingReview] = useState<{ rating: number; comment: string | null } | null>(null);
  const { avgRating, reviewCount } = useProviderRating(booking.provider_id || undefined);

  useEffect(() => {
    if (!booking.provider_id) return;
    supabase.from('profiles').select('first_name, last_name, avatar_url, phone').eq('user_id', booking.provider_id).single()
      .then(({ data }) => setProvider(data || null));
  }, [booking.provider_id]);

  useEffect(() => {
    if (!user) return;
    supabase.from('reviews').select('rating, comment').eq('booking_id', booking.id).maybeSingle()
      .then(({ data }) => setExistingReview(data || null));
  }, [booking.id, user]);

  const handleBookAgain = () => {
    const params = new URLSearchParams();
    params.set('addressId', booking.address_id);
    params.set('packageId', booking.package_id);
    navigate(`/customer/book?${params.toString()}`);
  };

  return (
    <div className="min-h-[100dvh] bg-background pb-8">
      <PortalHeader title={pt ? 'Reserva concluída' : 'Completed Booking'} showBack />

      <div className="px-5 pt-4">
        {/* Completion hero */}
        <div className="rounded-2xl bg-success/10 p-6 text-center mb-5">
          <CheckCircle className="h-10 w-10 text-success mx-auto mb-2" />
          <p className="text-lg font-black text-foreground">{pt ? 'Serviço Concluído!' : 'Service Completed!'}</p>
          <p className="text-2xl font-black text-foreground mt-2">€{Number(booking.total_price).toFixed(2)}</p>
        </div>

        {/* Completion Photo */}
        {booking.completion_photo_url && (
          <div className="mb-5">
            <SectionTitle label={pt ? 'Foto de conclusão' : 'Completion photo'} />
            <div className="rounded-2xl overflow-hidden border border-border">
              <img src={booking.completion_photo_url} alt="Completion" className="w-full h-48 object-cover" />
            </div>
          </div>
        )}

        {/* Provider Banner */}
        {provider && booking.provider_id && (
          <div className="mb-5">
            <ProviderBannerCard
              providerId={booking.provider_id}
              firstName={provider.first_name}
              lastName={provider.last_name}
              avatarUrl={provider.avatar_url}
              rating={avgRating}
              reviewCount={reviewCount}
              phone={provider.phone}
              onChat={() => navigate(`/customer/chat?booking=${booking.id}`)}
            />
          </div>
        )}

        {/* Review Section */}
        <div className="mb-5">
          <SectionTitle label={pt ? 'Sua avaliação' : 'Your Review'} />
          {existingReview ? (
            <div className="rounded-2xl border border-border bg-card p-4">
              <div className="flex items-center gap-2 mb-2">
                <StarRating rating={existingReview.rating} size="md" variant="customer" />
                <span className="text-sm font-bold text-foreground">{existingReview.rating}/5</span>
              </div>
              {existingReview.comment && (
                <p className="text-sm text-foreground/80">{existingReview.comment}</p>
              )}
            </div>
          ) : booking.provider_id ? (
            <Button
              variant="outline"
              className="w-full rounded-xl gap-2 h-12 border-[hsl(var(--purple-icon)/0.3)] text-[hsl(var(--purple-icon))]"
              onClick={() => setReviewSheetOpen(true)}
            >
              <Star className="h-4 w-4" />
              {pt ? 'Avaliar Prestador' : 'Rate Provider'}
            </Button>
          ) : null}
        </div>

        <Separator className="mb-6" />

        {addr && <MapSection street={addr.street} city={addr.city} postalCode={addr.postal_code} />}

        <div className="mt-5" />
        <ServiceDetailsSection booking={booking} language={language} />
        <Separator className="mb-6" />
        <PropertyDetailsSection booking={booking} language={language} />
        <Separator className="mb-6" />
        <ReceiptSection booking={booking} language={language} />
        <Separator className="mb-6" />
        <ReferenceSection booking={booking} language={language} />

        {/* Book Again */}
        <Button
          className="w-full rounded-xl gap-2 h-12 mb-4"
          onClick={handleBookAgain}
        >
          <RotateCcw className="h-4 w-4" />
          {pt ? 'Reservar novamente' : 'Book Again'}
        </Button>
      </div>

      {booking.provider_id && (
        <ReviewSheet
          open={reviewSheetOpen}
          onOpenChange={setReviewSheetOpen}
          bookingId={booking.id}
          providerId={booking.provider_id}
          onReviewSubmitted={() => {
            supabase.from('reviews').select('rating, comment').eq('booking_id', booking.id).maybeSingle()
              .then(({ data }) => setExistingReview(data || null));
          }}
        />
      )}
    </div>
  );
};

export default CompletedBookingDetail;
