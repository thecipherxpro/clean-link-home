import { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useLanguage } from '@/i18n/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useQueryClient } from '@tanstack/react-query';
import PortalHeader from '@/components/PortalHeader';
import ProfileBannerCard from '@/components/booking/ProfileBannerCard';
import { useCustomerRating } from '@/hooks/use-customer-rating';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import {
  MobileSheet, MobileSheetContent, MobileSheetHeader,
  MobileSheetTitle, MobileSheetBody, MobileSheetFooter,
} from '@/components/ui/mobile-sheet';
import {
  SectionDivider, SectionTitle,
  formatDuration,
} from '@/components/booking/BookingDetailShared';
import { calcPlatformFee, calcProviderEarnings } from '@/lib/earnings';
import {
  Send, CheckCircle, MapPin, Clock,
  Repeat, ChevronDown, ChevronUp,
  AlertCircle, Package, CheckSquare,
  Home, Building2, BedDouble,
} from 'lucide-react';
import { format, parseISO, isToday, isPast } from 'date-fns';
import { pt as ptLocale } from 'date-fns/locale';
import { cn, formatTime12h } from '@/lib/utils';
import { statusConfig } from '@/lib/booking-types';

const BOOKING_SELECT = '*, addresses(label, street, city, postal_code, state_province, country, property_type, num_bedrooms, has_pets, pet_type, pet_caged, instructions, contact_name, contact_phone, is_self), packages(name_en, name_pt, base_price, base_time_minutes), recurring_schedules(frequency, start_date, end_date, preferred_day, preferred_time, discount_percent, status)';

interface CustomerProfile {
  first_name: string;
  last_name: string;
  avatar_url: string | null;
  phone: string | null;
}

const ProviderRecurringJobDetail = () => {
  const { scheduleId } = useParams<{ scheduleId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { language } = useLanguage();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const pt = language === 'pt';

  const [bookings, setBookings] = useState<any[]>([]);
  const [customer, setCustomer] = useState<CustomerProfile | null>(null);
  const [appliedIds, setAppliedIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [showAllDates, setShowAllDates] = useState(false);
  const [applyOpen, setApplyOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [applying, setApplying] = useState(false);
  const customerRating = useCustomerRating(bookings[0]?.customer_id);
  useEffect(() => {
    if (!scheduleId || !user) return;
    const load = async () => {
      const { data } = await supabase.from('bookings')
        .select(BOOKING_SELECT)
        .eq('schedule_id', scheduleId)
        .eq('status', 'posted')
        .order('scheduled_date', { ascending: true });
      const bks = data || [];
      setBookings(bks);

      if (bks.length > 0) {
        const { data: prof } = await supabase.from('profiles')
          .select('first_name, last_name, avatar_url, phone')
          .eq('user_id', bks[0].customer_id).single();
        setCustomer(prof || null);
      }

      const { data: apps } = await supabase.from('job_applications')
        .select('booking_id')
        .eq('provider_id', user.id)
        .in('booking_id', bks.map(b => b.id));
      setAppliedIds(new Set((apps || []).map(a => a.booking_id)));

      setLoading(false);
    };
    load();
  }, [scheduleId, user]);

  const handleApplyAll = async () => {
    if (!user || bookings.length === 0) return;
    setApplying(true);
    const unapplied = bookings.filter(b => !appliedIds.has(b.id));
    const inserts = unapplied.map(b => ({
      booking_id: b.id,
      provider_id: user.id,
      message: message.trim() || null,
    }));
    const { error } = await supabase.from('job_applications').insert(inserts);
    setApplying(false);
    if (error) {
      toast({ title: pt ? 'Erro' : 'Error', description: error.message, variant: 'destructive' });
    } else {
      toast({ title: pt ? 'Candidatura enviada para todas as visitas!' : 'Applied to all visits!' });
      setApplyOpen(false);
      setAppliedIds(new Set(bookings.map(b => b.id)));
      queryClient.invalidateQueries({ queryKey: ['bookings', 'provider-jobs'] });

      const customerId = bookings[0]?.customer_id;
      if (customerId) {
        supabase.functions.invoke('send-push-notification', {
          body: {
            user_id: customerId,
            title: pt ? 'Nova candidatura recorrente! 📩' : 'New Recurring Application! 📩',
            body: pt ? 'Um prestador candidatou-se às suas visitas recorrentes.' : 'A provider applied for your recurring visits.',
            data: { type: 'booking', booking_id: bookings[0]?.id },
          },
        }).catch(console.error);
      }
    }
  };

  if (loading) {
    return (
      <div className="min-h-[100dvh] bg-background">
        <PortalHeader title={pt ? 'Trabalho Recorrente' : 'Recurring Job'} showBack />
        <div className="px-5 pt-5 space-y-4">
          <Skeleton className="h-[120px] w-full rounded-2xl" />
          <Skeleton className="h-8 w-3/4" />
        </div>
      </div>
    );
  }

  if (bookings.length === 0) {
    return (
      <div className="min-h-[100dvh] bg-background flex flex-col items-center justify-center px-5">
        <AlertCircle className="h-12 w-12 text-muted-foreground/40 mb-3" />
        <p className="text-lg font-bold">{pt ? 'Trabalho não encontrado' : 'Job not found'}</p>
        <Button variant="outline" onClick={() => navigate(-1)} className="rounded-xl mt-4">
          {pt ? 'Voltar' : 'Go back'}
        </Button>
      </div>
    );
  }

  const first = bookings[0];
  const sched = first.recurring_schedules;
  const addr = first.addresses;
  const pkgName = first.packages ? (pt ? first.packages.name_pt : first.packages.name_en) : '';
  const extras = Array.isArray(first.extras) ? first.extras : [];
  const totalPrice = bookings.reduce((sum: number, b: any) => sum + Number(b.total_price), 0);
  const perVisit = totalPrice / bookings.length;
  const totalFee = calcPlatformFee(totalPrice);
  const allApplied = bookings.every((b: any) => appliedIds.has(b.id));
  const appliedCount = bookings.filter((b: any) => appliedIds.has(b.id)).length;

  const freqLabel = sched?.frequency === 'weekly' ? (pt ? 'Semanal' : 'Weekly')
    : sched?.frequency === 'biweekly' ? (pt ? 'Quinzenal' : 'Bi-weekly')
    : (pt ? 'Mensal' : 'Monthly');

  const formatDate = (d: string) => {
    try { return format(parseISO(d), 'EEE, MMM d, yyyy', { locale: pt ? ptLocale : undefined }); }
    catch { return d; }
  };

  const visibleDates = showAllDates ? bookings : bookings.slice(0, 5);

  return (
    <div className="min-h-[100dvh] bg-background pb-28">
      <PortalHeader title={pt ? 'Trabalho Recorrente' : 'Recurring Job'} showBack />

      {/* ── Earnings Hero ── */}
      <div className="px-5 pt-4 pb-2">
        <div className="rounded-2xl bg-foreground p-5 text-background">
          <div className="flex items-center gap-2 mb-3">
            <Badge className="bg-background/20 text-background border-0 text-[11px] font-bold gap-1 rounded-full px-3 py-1">
              <Repeat className="h-3.5 w-3.5" />
              {bookings.length}× {freqLabel}
            </Badge>
          </div>
          <p className="text-xs font-semibold text-background/60 uppercase tracking-wider mb-1">
            {pt ? 'Ganhos Totais' : 'Total Earnings'}
          </p>
          <p className="text-4xl font-black tracking-tight">€{calcProviderEarnings(totalPrice).toFixed(0)}</p>
          <p className="text-sm text-background/60 mt-1">
            €{perVisit.toFixed(0)}/{pt ? 'limpeza' : 'cleaning'}
            <span className="mx-2">·</span>
            Fee: €{totalFee.toFixed(0)} (15%)
          </p>
        </div>
      </div>

      <SectionDivider />

      {/* ── Location ── */}
      <div className="px-5">
        <SectionTitle label={pt ? 'Localização' : 'Location'} />
        <div className="flex items-start gap-3">
          <MapPin className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
          <div>
            <p className="text-[15px] font-semibold text-foreground">
              {addr?.city}{addr?.postal_code ? `, ${addr.postal_code}` : ''}
            </p>
            <p className="text-xs text-muted-foreground/70 italic mt-0.5">
              {pt ? 'Morada completa partilhada após aceitação' : 'Full address shared after acceptance'}
            </p>
          </div>
        </div>
      </div>

      <SectionDivider />

      {/* ── Service Details ── */}
      <div className="px-5">
        <SectionTitle label={pt ? 'Detalhes do Serviço' : 'Service Details'} />
        <div className="space-y-3.5">
          {/* Package + Duration */}
          <div>
            <p className="text-[11px] text-muted-foreground mb-1">{pt ? 'Pacote' : 'Package'}</p>
            <div className="flex items-center gap-2">
              <p className="text-[15px] font-bold text-foreground">{pkgName}</p>
              <Badge variant="outline" className="rounded-full text-[10px] font-semibold px-2.5 py-0.5">
                {formatDuration(first.total_time_minutes)}
              </Badge>
            </div>
          </div>

          {/* Extras */}
          {extras.length > 0 && (
            <div>
              <p className="text-[11px] text-muted-foreground mb-1.5">Extras</p>
              <div className="space-y-1.5">
                {extras.map((extra: any, i: number) => (
                  <div key={i} className="flex items-center gap-2">
                    <CheckSquare className="h-4 w-4 text-primary shrink-0" />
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
            <div>
              <p className="text-[11px] text-muted-foreground mb-1">{pt ? 'Propriedade' : 'Property'}</p>
              <p className="text-sm font-semibold text-foreground">
                {pt ? (addr.property_type === 'house' ? 'Moradia' : 'Apartamento') : (addr.property_type === 'house' ? 'House' : 'Apartment')}
                {' - '}
                {addr.num_bedrooms === 0
                  ? (pt ? 'Estúdio' : 'Bachelor')
                  : `${addr.num_bedrooms} ${pt ? 'Quartos' : 'Bedrooms'}`}
              </p>
            </div>
          )}
        </div>
      </div>

      <SectionDivider />

      {/* ── Schedule Timeline ── */}
      <div className="px-5">
        <SectionTitle label={`${pt ? 'Horário' : 'Schedule'} (${bookings.length} ${pt ? 'limpezas' : 'cleanings'})`} />
        <div className="space-y-0">
          {visibleDates.map((b: any, i: number) => {
            const dateObj = parseISO(b.scheduled_date);
            const todayFlag = isToday(dateObj);
            const pastFlag = isPast(dateObj) && !todayFlag;
            const isApplied = appliedIds.has(b.id);
            const cfg = statusConfig[b.status] || statusConfig.posted;

            return (
              <div key={b.id} className="flex items-start gap-3 relative">
                {/* Vertical line */}
                {i < visibleDates.length - 1 && (
                  <div className="absolute left-[7px] top-[18px] bottom-0 w-[2px] bg-border" />
                )}
                {/* Dot */}
                <div className={cn(
                  'relative z-10 mt-1.5 h-4 w-4 rounded-full border-2 shrink-0',
                  isApplied ? 'bg-primary border-primary' :
                  todayFlag ? 'bg-primary border-primary' :
                  'bg-background border-muted-foreground/30'
                )} />
                {/* Content */}
                <div className={cn('flex-1 pb-5 min-w-0', pastFlag && 'opacity-50')}>
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-foreground">
                        {formatDate(b.scheduled_date)}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {formatTime12h(b.scheduled_time)}
                      </p>
                    </div>
                    <Badge variant="secondary" className={cn('rounded-full text-[10px] font-bold px-2.5 py-0.5 border-0 shrink-0', cfg.color)}>
                      {pt ? cfg.label_pt : cfg.label_en}
                    </Badge>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        {bookings.length > 5 && (
          <button
            onClick={() => setShowAllDates(!showAllDates)}
            className="flex items-center justify-center gap-1.5 w-full py-2 text-xs font-bold text-primary active:bg-muted/50"
          >
            {showAllDates ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            {showAllDates ? (pt ? 'Menos' : 'Less') : `${pt ? 'Ver todas' : 'View all'} ${bookings.length}`}
          </button>
        )}
      </div>

      <SectionDivider />

      {/* ── Customer ── */}
      {customer && (
        <>
          <div className="px-5">
            <SectionTitle label={pt ? 'Cliente' : 'Customer'} />
            <ProfileBannerCard
              userId={first.customer_id}
              firstName={customer.first_name}
              lastName={customer.last_name}
              avatarUrl={customer.avatar_url}
              rating={customerRating?.avgRating || 0}
              reviewCount={customerRating?.reviewCount || 0}
              statsLabel={pt ? 'reservas' : 'bookings'}
            />
          </div>
          <SectionDivider />
        </>
      )}

      {/* ── Sticky Footer ── */}
      <div className="fixed bottom-0 left-0 right-0 z-30 bg-background/95 backdrop-blur-md border-t border-border safe-bottom px-5 py-4">
        {allApplied ? (
          <div className="flex items-center justify-center gap-2 w-full rounded-2xl bg-primary/10 py-4 text-sm font-bold text-primary">
            <CheckCircle className="h-5 w-5" />
            {pt ? 'Candidatura enviada' : 'Applied to all visits'}
          </div>
        ) : (
          <Button
            onClick={() => setApplyOpen(true)}
            className="w-full rounded-2xl gap-2 py-6 text-base font-bold tracking-tight active:scale-[0.97] transition-transform"
          >
            <Send className="h-5 w-5" />
            {pt
              ? `Candidatar-se a Todas as ${bookings.length} Limpezas`
              : `Apply for All ${bookings.length} Cleanings`}
          </Button>
        )}
      </div>

      {/* Apply Sheet */}
      <MobileSheet open={applyOpen} onOpenChange={setApplyOpen}>
        <MobileSheetContent>
          <MobileSheetHeader>
            <MobileSheetTitle>{pt ? 'Candidatar-se' : 'Apply for All'}</MobileSheetTitle>
          </MobileSheetHeader>
          <MobileSheetBody>
            <p className="text-sm text-muted-foreground mb-3">
              {pt ? 'Mensagem para todas as visitas (opcional)' : 'Message for all visits (optional)'}
            </p>
            <Textarea
              value={message}
              onChange={e => setMessage(e.target.value)}
              placeholder={pt ? 'Apresente-se ao cliente...' : 'Introduce yourself...'}
              maxLength={500}
              rows={4}
              className="rounded-xl"
            />
          </MobileSheetBody>
          <MobileSheetFooter>
            <Button onClick={handleApplyAll} disabled={applying} className="w-full rounded-xl gap-2">
              <Send className="h-4 w-4" />
              {applying ? (pt ? 'A enviar...' : 'Sending...') : (pt ? 'Enviar para todas' : 'Apply to All')}
            </Button>
          </MobileSheetFooter>
        </MobileSheetContent>
      </MobileSheet>
    </div>
  );
};

export default ProviderRecurringJobDetail;
