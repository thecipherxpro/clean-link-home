import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useLanguage } from '@/i18n/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import PortalHeader from '@/components/PortalHeader';
import ProfileBannerCard from '@/components/booking/ProfileBannerCard';
import { useCustomerRating } from '@/hooks/use-customer-rating';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  StatusBadge, SectionDivider, SectionTitle,
  ServiceDetailsSection, PropertyDetailsSection,
  ReceiptSection, ReferenceSection, IconInfoRow,
  type BookingFull, type PersonProfile,
} from '@/components/booking/BookingDetailShared';
import { calcPlatformFee, calcProviderEarnings } from '@/lib/earnings';
import {
  AlertCircle, DollarSign, TrendingDown, CheckCircle,
  MessageCircle, Navigation, Phone, Camera, Star, MapPin,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const BOOKING_SELECT = '*, addresses(label, street, city, postal_code, state_province, country, property_type, num_bedrooms, has_pets, pet_type, pet_caged, instructions, contact_name, contact_phone, is_self), packages(name_en, name_pt, base_price, base_time_minutes)';

const ProviderBookingDetail = () => {
  const { bookingId } = useParams<{ bookingId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { language } = useLanguage();
  const pt = language === 'pt';

  const [booking, setBooking] = useState<BookingFull | null>(null);
  const [customer, setCustomer] = useState<PersonProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const customerRating = useCustomerRating(booking?.customer_id);

  useEffect(() => {
    if (!bookingId) return;
    const load = async () => {
      const { data } = await supabase.from('bookings').select(BOOKING_SELECT).eq('id', bookingId).single();
      if (data) {
        setBooking(data as any);
        const { data: prof } = await supabase.from('profiles')
          .select('first_name, last_name, avatar_url, phone')
          .eq('user_id', data.customer_id).single();
        setCustomer(prof || null);
      }
      setLoading(false);
    };
    load();
  }, [bookingId]);

  if (loading) {
    return (
      <div className="min-h-[100dvh] bg-background">
        <PortalHeader title={pt ? 'Detalhes' : 'Details'} showBack />
        <div className="px-5 pt-5 space-y-4">
          <Skeleton className="h-[120px] w-full rounded-2xl" />
          <Skeleton className="h-8 w-3/4" />
          <Skeleton className="h-20 w-full rounded-2xl" />
        </div>
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="min-h-[100dvh] bg-background flex flex-col items-center justify-center px-5">
        <AlertCircle className="h-12 w-12 text-muted-foreground/40 mb-3" />
        <p className="text-lg font-bold text-foreground mb-4">{pt ? 'Reserva não encontrada' : 'Booking not found'}</p>
        <Button variant="outline" onClick={() => navigate(-1)} className="rounded-xl">
          {pt ? 'Voltar' : 'Go back'}
        </Button>
      </div>
    );
  }

  const totalPrice = Number(booking.total_price);
  const fee = calcPlatformFee(totalPrice);
  const earnings = calcProviderEarnings(totalPrice);
  const isCompleted = booking.status === 'completed';
  const isCancelled = booking.status === 'cancelled';
  const isActive = ['on_the_way', 'arrived', 'job_started', 'in_progress'].includes(booking.status);

  // Redirect active jobs to the active job tracker
  if (isActive) {
    navigate(`/provider/active-job/${booking.id}`, { replace: true });
    return null;
  }

  const addr = booking.addresses;
  const directionsUrl = addr
    ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${addr.street}, ${addr.city}${addr.postal_code ? ` ${addr.postal_code}` : ''}`)}`
    : '#';
  const callNumber = addr && !addr.is_self && addr.contact_phone ? addr.contact_phone : customer?.phone;

  return (
    <div className="min-h-[100dvh] bg-background pb-8">
      <PortalHeader title={pt ? 'Detalhes da Reserva' : 'Booking Details'} showBack />

      {/* ── Earnings Hero ── */}
      <div className="px-5 pt-4 pb-2">
        <div className={cn(
          'rounded-2xl p-5',
          isCompleted ? 'bg-emerald-600 dark:bg-emerald-700 text-white' :
          isCancelled ? 'bg-muted text-foreground' : 'bg-foreground text-background'
        )}>
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs font-semibold uppercase tracking-wider opacity-70">
              {isCompleted ? (pt ? 'Ganhos Recebidos' : 'Earnings Received') :
               isCancelled ? (pt ? 'Cancelado' : 'Cancelled') :
               (pt ? 'Os Seus Ganhos' : 'Your Earnings')}
            </p>
            <StatusBadge status={booking.status} language={language} />
          </div>
          <p className="text-4xl font-black tracking-tight">
            {isCancelled ? '—' : `€${earnings.toFixed(2)}`}
          </p>
          {!isCancelled && (
            <div className="flex items-center gap-4 mt-2 text-sm opacity-60">
              <span className="flex items-center gap-1">
                <DollarSign className="h-3.5 w-3.5" />
                Total: €{totalPrice.toFixed(2)}
              </span>
              <span className="flex items-center gap-1">
                <TrendingDown className="h-3.5 w-3.5" />
                Fee: €{fee.toFixed(2)} (15%)
              </span>
            </div>
          )}
        </div>
      </div>

      {/* ── Completion Photo ── */}
      {isCompleted && booking.completion_photo_url && (
        <div className="px-5 mt-3">
          <div className="rounded-2xl overflow-hidden border border-border">
            <img src={booking.completion_photo_url} alt="Completion" className="w-full h-[180px] object-cover" />
            <div className="px-4 py-2.5 bg-card flex items-center gap-2">
              <Camera className="h-4 w-4 text-muted-foreground" />
              <span className="text-xs font-semibold text-muted-foreground">{pt ? 'Foto de conclusão' : 'Completion photo'}</span>
            </div>
          </div>
        </div>
      )}

      {/* ── Quick Actions (accepted only) ── */}
      {booking.status === 'accepted' && (
        <div className="px-5 mt-4">
          <div className="flex gap-3">
            <a href={directionsUrl} target="_blank" rel="noopener noreferrer" className="flex-1">
              <Button variant="outline" className="w-full rounded-xl gap-2 py-5">
                <Navigation className="h-4 w-4" />
                {pt ? 'Direções' : 'Directions'}
              </Button>
            </a>
            {callNumber && (
              <a href={`tel:${callNumber}`} className="flex-1">
                <Button variant="outline" className="w-full rounded-xl gap-2 py-5">
                  <Phone className="h-4 w-4" />
                  {pt ? 'Ligar' : 'Call'}
                </Button>
              </a>
            )}
          </div>
        </div>
      )}

      <SectionDivider />

      {customer && (
        <>
          <div className="px-5">
            <SectionTitle label={pt ? 'Cliente' : 'Customer'} />
            <ProfileBannerCard
              userId={booking.customer_id}
              firstName={customer.first_name}
              lastName={customer.last_name}
              avatarUrl={customer.avatar_url}
              rating={customerRating?.avgRating || 0}
              reviewCount={customerRating?.reviewCount || 0}
              statsLabel={pt ? 'reservas' : 'bookings'}
              onChat={() => navigate('/provider/chat')}
            />
          </div>
          <SectionDivider />
        </>
      )}

      {/* ── Service ── */}
      <ServiceDetailsSection booking={booking} language={language} />
      <SectionDivider />

      {/* ── Property ── */}
      <PropertyDetailsSection booking={booking} language={language} />
      <SectionDivider />

      {/* ── Provider Receipt ── */}
      <div className="px-5">
        <SectionTitle icon={<DollarSign className="h-3.5 w-3.5" />} label={pt ? 'Recibo do Prestador' : 'Provider Receipt'} />
        <div className="rounded-2xl border border-border bg-card p-4 space-y-3">
          <div className="flex justify-between items-center">
            <span className="text-sm text-muted-foreground">{pt ? 'Preço total' : 'Total price'}</span>
            <span className="text-sm font-medium">€{totalPrice.toFixed(2)}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-sm text-destructive">{pt ? 'Taxa da plataforma (15%)' : 'Platform fee (15%)'}</span>
            <span className="text-sm font-medium text-destructive">-€{fee.toFixed(2)}</span>
          </div>
          <div className="h-px bg-border" />
          <div className="flex justify-between items-center">
            <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400">{pt ? 'Você ganha' : 'You earn'}</span>
            <span className="text-sm font-black text-emerald-600 dark:text-emerald-400">€{earnings.toFixed(2)}</span>
          </div>
        </div>
      </div>

      <SectionDivider />

      {/* ── Reference ── */}
      <ReferenceSection booking={booking} language={language} />

      {/* ── Accepted: Start Job button ── */}
      {booking.status === 'accepted' && (
        <div className="px-5 mt-6">
          <Button
            onClick={() => navigate(`/provider/active-job/${booking.id}`)}
            className="w-full rounded-2xl gap-2 py-6 text-base font-bold tracking-tight active:scale-[0.97] transition-transform"
          >
            <Navigation className="h-5 w-5" />
            {pt ? 'Iniciar Trabalho' : 'Start Job'}
          </Button>
        </div>
      )}

      {/* ── Completed success banner ── */}
      {isCompleted && (
        <div className="px-5 mt-6">
          <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-900/20 p-5 text-center">
            <CheckCircle className="h-10 w-10 text-emerald-600 dark:text-emerald-400 mx-auto mb-2" />
            <p className="text-lg font-bold text-emerald-700 dark:text-emerald-300">
              {pt ? 'Trabalho Concluído!' : 'Job Completed!'}
            </p>
            <p className="text-sm text-emerald-600/70 dark:text-emerald-400/70 mt-1">
              €{earnings.toFixed(2)} {pt ? 'adicionados à sua carteira' : 'added to your wallet'}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProviderBookingDetail;
