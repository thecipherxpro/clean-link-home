import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useLanguage } from '@/i18n/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useQueryClient } from '@tanstack/react-query';
import PortalHeader from '@/components/PortalHeader';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import StarRating from '@/components/StarRating';
import {
  MobileSheet, MobileSheetContent, MobileSheetHeader,
  MobileSheetTitle, MobileSheetBody, MobileSheetFooter,
} from '@/components/ui/mobile-sheet';
import { type BookingFull } from '@/components/booking/BookingDetailShared';
import { calcPlatformFee, calcProviderEarnings } from '@/lib/earnings';
import { formatDuration } from '@/lib/booking-utils';
import { formatTime12h } from '@/lib/utils';
import { format, parseISO } from 'date-fns';
import { pt as ptLocale } from 'date-fns/locale';
import {
  Send, CheckCircle, MapPin, Clock, AlertCircle,
  Calendar, ChevronRight, CheckCircle2, CalendarCheck2,
} from 'lucide-react';

interface CustomerProfile {
  first_name: string;
  last_name: string;
  avatar_url: string | null;
  phone: string | null;
}

const BOOKING_SELECT = '*, addresses(label, street, city, postal_code, state_province, country, property_type, num_bedrooms, has_pets, pet_type, pet_caged, instructions, contact_name, contact_phone, is_self), packages(name_en, name_pt, base_price, base_time_minutes)';

const ProviderJobDetail = () => {
  const { bookingId } = useParams<{ bookingId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { language } = useLanguage();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const pt = language === 'pt';

  const [booking, setBooking] = useState<BookingFull | null>(null);
  const [customer, setCustomer] = useState<CustomerProfile | null>(null);
  const [customerRating, setCustomerRating] = useState<{ avg: number; count: number } | null>(null);
  const [loading, setLoading] = useState(true);
  const [applied, setApplied] = useState(false);
  const [applyOpen, setApplyOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [applying, setApplying] = useState(false);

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
        // Customer rating
        const { data: rData } = await supabase.rpc('get_customer_rating', { _customer_id: data.customer_id });
        if (rData && rData.length > 0) {
          setCustomerRating({ avg: Number(rData[0].avg_rating) || 0, count: Number(rData[0].review_count) || 0 });
        }
        if (user) {
          const { count } = await supabase.from('job_applications')
            .select('id', { count: 'exact', head: true })
            .eq('booking_id', bookingId).eq('provider_id', user.id);
          setApplied((count || 0) > 0);
        }
      }
      setLoading(false);
    };
    load();
  }, [bookingId, user]);

  const handleApply = async () => {
    if (!user || !bookingId) return;
    setApplying(true);
    const { error } = await supabase.from('job_applications').insert({
      booking_id: bookingId,
      provider_id: user.id,
      message: message.trim() || null,
    });
    setApplying(false);
    if (error) {
      toast({ title: pt ? 'Erro' : 'Error', description: error.message, variant: 'destructive' });
    } else {
      toast({ title: pt ? 'Candidatura enviada!' : 'Application sent!' });
      setApplyOpen(false);
      setApplied(true);
      queryClient.invalidateQueries({ queryKey: ['bookings', 'provider-jobs'] });
      if (booking?.customer_id) {
        supabase.functions.invoke('send-push-notification', {
          body: {
            user_id: booking.customer_id,
            title: pt ? 'Nova candidatura! 📩' : 'New Application! 📩',
            body: pt ? 'Um prestador candidatou-se ao seu trabalho. Verifique agora!' : 'A provider applied for your job. Check it out!',
            data: { type: 'booking', booking_id: bookingId },
          },
        }).catch(console.error);
      }
    }
  };

  if (loading) {
    return (
      <div className="min-h-[100dvh] bg-background">
        <PortalHeader title={pt ? 'Detalhes do Trabalho' : 'Job Details'} showBack />
        <div className="px-5 pt-5 space-y-4">
          <Skeleton className="h-[140px] w-full rounded-2xl" />
          <Skeleton className="h-6 w-1/3" />
          <Skeleton className="h-16 w-full rounded-2xl" />
          <Skeleton className="h-6 w-1/3" />
          <Skeleton className="h-20 w-full rounded-2xl" />
        </div>
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="min-h-[100dvh] bg-background flex flex-col items-center justify-center px-5">
        <AlertCircle className="h-12 w-12 text-muted-foreground/40 mb-3" />
        <p className="text-lg font-bold text-foreground mb-4">{pt ? 'Trabalho não encontrado' : 'Job not found'}</p>
        <Button variant="outline" onClick={() => navigate(-1)} className="rounded-xl">
          {pt ? 'Voltar' : 'Go back'}
        </Button>
      </div>
    );
  }

  const totalPrice = Number(booking.total_price);
  const fee = calcPlatformFee(totalPrice);
  const earnings = calcProviderEarnings(totalPrice);
  const extras = Array.isArray(booking.extras) ? booking.extras : [];
  const pkgName = booking.packages ? (pt ? booking.packages.name_pt : booking.packages.name_en) : 'Booking';
  const addr = booking.addresses;
  const initials = customer ? `${customer.first_name?.[0] || ''}${customer.last_name?.[0] || ''}`.toUpperCase() : '?';

  return (
    <div className="min-h-[100dvh] bg-background pb-28">
      <PortalHeader title={pt ? 'Detalhes do Trabalho' : 'Job Details'} showBack />

      {/* ── Earnings Hero ── */}
      <div className="px-5 pt-4 pb-2">
        <div className="rounded-2xl bg-foreground p-5 text-center">
          <p className="text-xs font-semibold text-emerald-400 tracking-wider mb-1">
            {pt ? 'Os Seus Ganhos' : 'Your Earnings'}
          </p>
          <p className="text-4xl font-black text-background tracking-tight">€{earnings.toFixed(2)}</p>
          <p className="text-sm text-background/60 mt-1.5">
            {pt ? 'Total' : 'Total'}: €{totalPrice.toFixed(2)}
            <span className="mx-3">
              {pt ? 'Taxa' : 'Fee'}: €{fee.toFixed(2)} (15%)
            </span>
          </p>
        </div>
      </div>

      {/* ── Location ── */}
      {addr && (
        <div className="px-5 mt-5">
          <p className="text-base font-black text-foreground tracking-tight mb-3">
            {pt ? 'Localização' : 'Location'}
          </p>
          <div className="flex items-start gap-3">
            <MapPin className="h-5 w-5 text-muted-foreground mt-0.5 shrink-0" />
            <div>
              <p className="text-sm font-semibold text-foreground">
                {addr.city}{addr.postal_code ? `, ${addr.postal_code}` : ''}
              </p>
              <p className="text-xs text-muted-foreground/60 italic mt-0.5">
                {pt ? 'Endereço completo partilhado após aceitação' : 'Full address shared after acceptance'}
              </p>
            </div>
          </div>
          <div className="h-px bg-border mt-5" />
        </div>
      )}

      {/* ── Service Details ── */}
      <div className="px-5 mt-5">
        <p className="text-base font-black text-foreground tracking-tight mb-3">
          {pt ? 'Detalhes do Serviço' : 'Service Details'}
        </p>

        {/* Package */}
        <div className="flex items-center gap-3 mb-3">
          <span className="text-xs text-muted-foreground min-w-[60px]">{pt ? 'Pacote' : 'Package'}</span>
          <span className="text-sm font-bold text-foreground">{pkgName}</span>
          {booking.packages?.base_time_minutes && (
            <Badge variant="secondary" className="rounded-full text-[10px] font-semibold px-2.5 py-0.5 border-0 bg-muted">
              {formatDuration(booking.total_time_minutes)}
            </Badge>
          )}
        </div>

        {/* Extras */}
        {extras.length > 0 && (
          <div className="mb-3">
            <span className="text-xs text-muted-foreground">{pt ? 'Extras' : 'Extras'}</span>
            <div className="mt-1.5 space-y-1.5">
              {extras.map((extra: any, i: number) => (
                <div key={i} className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                  <span className="text-sm text-foreground">
                    {typeof extra === 'string' ? extra : (pt ? extra?.name_pt : extra?.name_en) || extra?.name || `Extra ${i + 1}`}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Property */}
        {addr && (
          <div className="flex items-center gap-3">
            <span className="text-xs text-muted-foreground min-w-[60px]">{pt ? 'Imóvel' : 'Property'}</span>
            <span className="text-sm font-semibold text-foreground">
              {pt ? (addr.property_type === 'house' ? 'Moradia' : 'Apartamento') : (addr.property_type === 'house' ? 'House' : 'Apartment')}
              {addr.num_bedrooms != null ? ` - ${addr.num_bedrooms} ${pt ? 'Quartos' : 'Bedrooms'}` : ''}
            </span>
          </div>
        )}

        <div className="h-px bg-border mt-5" />
      </div>

      {/* ── Schedule ── */}
      <div className="px-5 mt-5">
        <p className="text-base font-black text-foreground tracking-tight mb-3">
          {pt ? 'Horário' : 'Schedule'}
        </p>
        <div className="space-y-2.5">
          <div className="flex items-center gap-3">
            <Calendar className="h-4.5 w-4.5 text-muted-foreground" />
            <span className="text-sm text-foreground">
              {format(parseISO(booking.scheduled_date), 'EEEE, MMMM d, yyyy', { locale: pt ? ptLocale : undefined })}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <Clock className="h-4.5 w-4.5 text-muted-foreground" />
            <span className="text-sm text-foreground">{formatTime12h(booking.scheduled_time)}</span>
          </div>
        </div>
        <div className="h-px bg-border mt-5" />
      </div>

      {/* ── Customer ── */}
      {customer && (
        <div className="px-5 mt-5">
          <p className="text-base font-black text-foreground tracking-tight mb-3">
            {pt ? 'Cliente' : 'Customer'}
          </p>
          <button
            onClick={() => navigate(`/profile/${booking.customer_id}`)}
            className="w-full rounded-2xl border border-border bg-card p-4 flex items-center gap-3.5 text-left active:scale-[0.98] transition-transform"
          >
            <div className="relative shrink-0">
              <Avatar className="h-12 w-12 border-2 border-border">
                <AvatarImage src={customer.avatar_url || ''} />
                <AvatarFallback className="bg-emerald-500/10 text-emerald-600 font-bold text-sm">{initials}</AvatarFallback>
              </Avatar>
              <span className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 border-2 border-card">
                <CheckCircle className="h-3 w-3 text-white" />
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold text-foreground">{customer.first_name} {customer.last_name}</p>
              <div className="flex items-center gap-1.5 mt-0.5">
                {customerRating && customerRating.count > 0 ? (
                  <>
                    <StarRating rating={customerRating.avg} size="sm" variant="customer" />
                    <span className="text-xs text-muted-foreground">
                      {customerRating.avg.toFixed(1)} avg · {customerRating.count} {pt ? 'reservas' : 'bookings'}
                    </span>
                  </>
                ) : (
                  <span className="text-xs text-muted-foreground">{pt ? 'Novo cliente' : 'New customer'}</span>
                )}
              </div>
              {/* Badge row */}
              {customerRating && customerRating.count >= 5 && (
                <div className="mt-1">
                  <Badge variant="secondary" className="rounded-full text-[9px] font-bold px-2 py-0 border-0 bg-emerald-500/10 text-emerald-600">
                    🏠 {pt ? 'Reservas frequentes' : 'Big Booker'}
                  </Badge>
                </div>
              )}
            </div>
            <ChevronRight className="h-5 w-5 text-muted-foreground/40 shrink-0" />
          </button>
        </div>
      )}

      {/* ── Sticky Footer ── */}
      <div className="fixed bottom-0 left-0 right-0 z-30 bg-background/95 backdrop-blur-md border-t border-border safe-bottom px-5 py-4">
        {applied ? (
          <div className="flex items-center justify-center gap-2 w-full rounded-2xl bg-muted py-4 text-sm font-bold text-muted-foreground">
            <CheckCircle className="h-5 w-5" />
            {pt ? 'Candidatura enviada' : 'Applied'}
          </div>
        ) : (
          <Button
            onClick={() => setApplyOpen(true)}
            className="w-full rounded-2xl gap-2 py-6 text-base font-bold tracking-tight active:scale-[0.97] transition-transform"
          >
            <Send className="h-5 w-5" />
            {pt ? 'Candidatar-se' : 'Apply for this Job'}
          </Button>
        )}
      </div>

      {/* Apply Sheet */}
      <MobileSheet open={applyOpen} onOpenChange={setApplyOpen}>
        <MobileSheetContent>
          <MobileSheetHeader>
            <MobileSheetTitle>{pt ? 'Candidatar-se' : 'Apply for Job'}</MobileSheetTitle>
          </MobileSheetHeader>
          <MobileSheetBody>
            <p className="text-sm text-muted-foreground mb-3">
              {pt ? 'Mensagem (opcional)' : 'Message (optional)'}
            </p>
            <Textarea
              value={message}
              onChange={e => setMessage(e.target.value)}
              placeholder={pt ? 'Apresente-se ao cliente...' : 'Introduce yourself to the customer...'}
              maxLength={500}
              rows={4}
              className="rounded-xl"
            />
          </MobileSheetBody>
          <MobileSheetFooter>
            <Button onClick={handleApply} disabled={applying} className="w-full rounded-xl gap-2">
              <Send className="h-4 w-4" />
              {applying ? (pt ? 'A enviar...' : 'Sending...') : (pt ? 'Enviar candidatura' : 'Send Application')}
            </Button>
          </MobileSheetFooter>
        </MobileSheetContent>
      </MobileSheet>
    </div>
  );
};

export default ProviderJobDetail;
