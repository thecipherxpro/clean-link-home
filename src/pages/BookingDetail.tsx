import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/i18n/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import PortalHeader from '@/components/PortalHeader';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { AlertCircle, ArrowLeft } from 'lucide-react';
import type { BookingFull } from '@/components/booking/BookingDetailShared';

// Status-specific pages
import PostedBookingDetail from '@/components/booking/PostedBookingDetail';
import UpcomingBookingDetail from '@/components/booking/UpcomingBookingDetail';
import CompletedBookingDetail from '@/components/booking/CompletedBookingDetail';
import RecurringBookingDetail from '@/components/booking/RecurringBookingDetail';

const BOOKING_SELECT = '*, addresses(label, street, city, postal_code, state_province, country, property_type, num_bedrooms, has_pets, pet_type, pet_caged, instructions, contact_name, contact_phone, is_self), packages(name_en, name_pt, base_price, base_time_minutes)';

const BookingDetail = () => {
  const { bookingId } = useParams<{ bookingId: string }>();
  const navigate = useNavigate();
  const { language } = useLanguage();
  const { user, role } = useAuth();
  const [booking, setBooking] = useState<BookingFull | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!bookingId || !user) return;
    supabase.from('bookings').select(BOOKING_SELECT).eq('id', bookingId).single()
      .then(({ data }) => {
        setBooking(data as any);
        setLoading(false);
      });
  }, [bookingId, user]);

  if (loading) {
    return (
      <div className="min-h-[100dvh] bg-background">
        <PortalHeader title={language === 'pt' ? 'Detalhes' : 'Details'} showBack />
        <div className="px-5 pt-5 space-y-4">
          <Skeleton className="h-[180px] w-full rounded-2xl" />
          <Skeleton className="h-8 w-3/4" />
          <Skeleton className="h-5 w-1/2" />
          <Skeleton className="h-20 w-full rounded-2xl" />
        </div>
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="min-h-[100dvh] bg-background flex flex-col items-center justify-center px-5">
        <AlertCircle className="h-12 w-12 text-muted-foreground/40 mb-3" />
        <p className="text-lg font-bold text-foreground mb-4">
          {language === 'pt' ? 'Reserva não encontrada' : 'Booking not found'}
        </p>
        <Button variant="outline" onClick={() => navigate(-1)} className="rounded-xl">
          <ArrowLeft className="h-4 w-4 mr-2" />
          {language === 'pt' ? 'Voltar' : 'Go back'}
        </Button>
      </div>
    );
  }

  // For customer role: route to status-specific page
  if (role === 'customer') {
    // Recurring bookings with schedule_id get their own view
    if (booking.schedule_id && ['posted', 'applied'].includes(booking.status)) {
      return <RecurringBookingDetail booking={booking} />;
    }

    switch (booking.status) {
      case 'posted':
      case 'applied':
        return <PostedBookingDetail booking={booking} />;
      case 'accepted':
        return <UpcomingBookingDetail booking={booking} />;
      case 'completed':
        return <CompletedBookingDetail booking={booking} />;
      case 'cancelled':
        return <CompletedBookingDetail booking={booking} />;
      default:
        // on_the_way, arrived, job_started, in_progress → redirect to active job page
        navigate(`/customer/active-job/${booking.id}`, { replace: true });
        return null;
    }
  }

  // For provider role: redirect to provider-specific detail page
  if (role === 'provider') {
    navigate(`/provider/booking/${booking.id}`, { replace: true });
    return null;
  }

  return <UpcomingBookingDetail booking={booking} />;
};

export default BookingDetail;
