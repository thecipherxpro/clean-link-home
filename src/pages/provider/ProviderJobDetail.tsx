import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useLanguage } from '@/i18n/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useQueryClient } from '@tanstack/react-query';
import PortalHeader from '@/components/PortalHeader';
import CustomerBannerCard from '@/components/booking/CustomerBannerCard';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import {
  MobileSheet, MobileSheetContent, MobileSheetHeader,
  MobileSheetTitle, MobileSheetBody, MobileSheetFooter,
} from '@/components/ui/mobile-sheet';
import {
  IconInfoRow, SectionDivider, SectionTitle,
  ServiceDetailsSection, PropertyDetailsSection, ReferenceSection,
  type BookingFull,
} from '@/components/booking/BookingDetailShared';
import { calcPlatformFee, calcProviderEarnings } from '@/lib/earnings';
import {
  Send, CheckCircle, MapPin, Clock, AlertCircle,
  DollarSign, TrendingDown,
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
        // Fetch customer profile
        const { data: prof } = await supabase.from('profiles')
          .select('first_name, last_name, avatar_url, phone')
          .eq('user_id', data.customer_id).single();
        setCustomer(prof || null);
        // Check if already applied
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

      // Notify the customer that a provider applied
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
  const isAccepted = booking.status === 'accepted' || applied;

  return (
    <div className="min-h-[100dvh] bg-background pb-28">
      <PortalHeader title={pt ? 'Detalhes do Trabalho' : 'Job Details'} showBack />

      {/* ── Earnings Hero Banner ── */}
      <div className="px-5 pt-4 pb-2">
        <div className="rounded-2xl bg-foreground p-5 text-background">
          <p className="text-xs font-semibold text-background/60 uppercase tracking-wider mb-1">
            {pt ? 'Os Seus Ganhos' : 'Your Earnings'}
          </p>
          <p className="text-4xl font-black tracking-tight">€{earnings.toFixed(2)}</p>
          <div className="flex items-center gap-4 mt-2 text-sm text-background/60">
            <span className="flex items-center gap-1">
              <DollarSign className="h-3.5 w-3.5" />
              {pt ? 'Total' : 'Total'}: €{totalPrice.toFixed(2)}
            </span>
            <span className="flex items-center gap-1">
              <TrendingDown className="h-3.5 w-3.5" />
              {pt ? 'Taxa' : 'Fee'}: €{fee.toFixed(2)} (15%)
            </span>
          </div>
        </div>
      </div>

      <SectionDivider />

      {/* ── Location (city only, full address hidden) ── */}
      {booking.addresses && (
        <div className="px-5">
          <SectionTitle icon={<MapPin className="h-3.5 w-3.5" />} label={pt ? 'Localização' : 'Location'} />
          <IconInfoRow
            icon={<MapPin className="h-4 w-4 text-muted-foreground" />}
            label={pt ? 'Cidade' : 'City'}
            value={
              <div>
                <span className="text-foreground font-semibold">
                  {booking.addresses.city}{booking.addresses.postal_code ? `, ${booking.addresses.postal_code}` : ''}
                </span>
                {!isAccepted && (
                  <p className="text-[11px] text-muted-foreground/60 italic mt-0.5">
                    {pt ? 'Endereço completo partilhado após aceitação' : 'Full address shared after acceptance'}
                  </p>
                )}
              </div>
            }
          />
        </div>
      )}

      <SectionDivider />

      {/* ── Service Details ── */}
      <ServiceDetailsSection booking={booking} language={language} />

      <SectionDivider />

      {/* ── Property Details ── */}
      <PropertyDetailsSection booking={booking} language={language} />

      <SectionDivider />

      {/* ── Customer ── */}
      {customer && (
        <div className="px-5">
          <SectionTitle label={pt ? 'Cliente' : 'Customer'} />
          <CustomerBannerCard
            customerId={booking.customer_id}
            firstName={customer.first_name}
            lastName={customer.last_name}
            avatarUrl={customer.avatar_url}
            phone={isAccepted ? customer.phone : null}
          />
        </div>
      )}

      <SectionDivider />

      {/* ── Reference ── */}
      <ReferenceSection booking={booking} language={language} />

      {/* ── Sticky Footer ── */}
      <div className="fixed bottom-0 left-0 right-0 z-30 bg-background/95 backdrop-blur-md border-t border-border safe-bottom px-5 py-4">
        {applied ? (
          <div className="flex items-center justify-center gap-2 w-full rounded-2xl bg-primary/10 py-4 text-sm font-bold text-primary">
            <CheckCircle className="h-5 w-5" />
            {pt ? 'Candidatura enviada' : 'Application sent'}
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
