import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '@/i18n/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useProviderRating } from '@/hooks/use-provider-rating';
import PortalHeader from '@/components/PortalHeader';
import ProfileBannerCard from './ProfileBannerCard';
import ReviewSheet from '@/components/ReviewSheet';
import StarRating from '@/components/StarRating';
import { Button } from '@/components/ui/button';
import { Star, RotateCcw, CheckCircle, XCircle, Camera } from 'lucide-react';
import type { BookingFull, PersonProfile } from './BookingDetailShared';
import {
  MapSection, StatusBadge, ServiceDetailsSection,
  PropertyDetailsSection, ReceiptSection, ReferenceSection,
  SectionTitle, SectionDivider,
} from './BookingDetailShared';

const CompletedBookingDetail = ({ booking }: { booking: BookingFull }) => {
  const navigate = useNavigate();
  const { language } = useLanguage();
  const { user } = useAuth();
  const pt = language === 'pt';
  const addr = booking.addresses;
  const isCancelled = booking.status === 'cancelled';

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
      <PortalHeader title={pt ? (isCancelled ? 'Reserva cancelada' : 'Reserva concluída') : (isCancelled ? 'Cancelled Booking' : 'Completed Booking')} showBack />

      <div className="pt-4">
        {/* Hero */}
        <div className="px-5">
          <div className={`rounded-2xl p-5 text-center mb-5 ${isCancelled ? 'bg-destructive/10' : 'bg-success/10'}`}>
            {isCancelled
              ? <XCircle className="h-10 w-10 text-destructive mx-auto mb-2" />
              : <CheckCircle className="h-10 w-10 text-success mx-auto mb-2" />
            }
            <p className="text-lg font-black text-foreground">
              {pt ? (isCancelled ? 'Reserva Cancelada' : 'Serviço Concluído!') : (isCancelled ? 'Booking Cancelled' : 'Service Completed!')}
            </p>
            <p className="text-2xl font-black text-foreground mt-1">€{Number(booking.total_price).toFixed(2)}</p>
            <StatusBadge status={booking.status} language={language} />
          </div>

          {/* Completion Photo */}
          {booking.completion_photo_url && (
            <div className="mb-5">
              <SectionTitle icon={<Camera className="h-3.5 w-3.5" />} label={pt ? 'Foto de conclusão' : 'Completion Photo'} />
              <div className="rounded-2xl overflow-hidden border border-border">
                <img src={booking.completion_photo_url} alt="Completion" className="w-full h-48 object-cover" />
              </div>
            </div>
          )}

          {/* Provider Banner */}
          {provider && booking.provider_id && (
            <div className="mb-2">
              <ProfileBannerCard
                userId={booking.provider_id}
                firstName={provider.first_name}
                lastName={provider.last_name}
                avatarUrl={provider.avatar_url}
                rating={avgRating}
                reviewCount={reviewCount}
                statsLabel={pt ? 'trabalhos' : 'jobs'}
                onChat={() => navigate(`/customer/chat?booking=${booking.id}`)}
              />
            </div>
          )}

          {/* Review Section */}
          {!isCancelled && (
            <div className="mt-4 mb-2">
              <SectionTitle icon={<Star className="h-3.5 w-3.5" />} label={pt ? 'Sua avaliação' : 'Your Review'} />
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
          )}
        </div>

        <SectionDivider />

        {/* Map */}
        {addr && (
          <div className="px-5 mb-2">
            <MapSection street={addr.street} city={addr.city} postalCode={addr.postal_code} />
          </div>
        )}

        <SectionDivider />
        <ServiceDetailsSection booking={booking} language={language} />
        <SectionDivider />
        <PropertyDetailsSection booking={booking} language={language} />
        <SectionDivider />
        <ReceiptSection booking={booking} language={language} />
        <SectionDivider />
        <ReferenceSection booking={booking} language={language} />

        {/* Book Again */}
        <div className="px-5 mt-5">
          <Button
            className="w-full rounded-xl gap-2 h-12 mb-4"
            onClick={handleBookAgain}
          >
            <RotateCcw className="h-4 w-4" />
            {pt ? 'Reservar novamente' : 'Book Again'}
          </Button>
        </div>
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
