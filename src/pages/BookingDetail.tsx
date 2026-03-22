import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useLanguage } from '@/i18n/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  ArrowLeft, Calendar, Clock, MapPin, Package, FileText, Hash, Timer,
  Home, Building2, BedDouble, PawPrint, Navigation, Star, Receipt,
  Phone, MessageSquare, ChevronRight, CircleDot, Square, Circle, Repeat,
  XCircle, RotateCcw,
} from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { pt as ptLocale } from 'date-fns/locale';
import { cn, formatTime12h } from '@/lib/utils';
import { statusConfig } from '@/lib/booking-types';
import ReceiptSheet from '@/components/ReceiptSheet';
import RefundSheet from '@/components/payment/RefundSheet';
import { useToast } from '@/hooks/use-toast';
import { calcPlatformFee, calcProviderEarnings } from '@/lib/earnings';

interface BookingFull {
  id: string;
  status: string;
  scheduled_date: string;
  scheduled_time: string;
  total_price: number;
  total_time_minutes: number;
  extra_time_minutes: number;
  notes: string | null;
  extras: any;
  created_at: string;
  customer_id: string;
  provider_id: string | null;
  address_id: string;
  package_id: string;
  completion_photo_url: string | null;
  job_started_at: string | null;
  schedule_id: string | null;
  addresses: {
    label: string;
    street: string;
    city: string;
    postal_code?: string;
    state_province?: string | null;
    country?: string | null;
    property_type?: string;
    num_bedrooms?: number;
    has_pets?: boolean;
    pet_type?: string | null;
    pet_caged?: boolean | null;
    instructions?: string | null;
    contact_name?: string | null;
    contact_phone?: string | null;
    is_self?: boolean;
  } | null;
  packages: {
    name_en: string;
    name_pt: string;
    base_price: number;
    base_time_minutes: number;
  } | null;
}

interface RecurringScheduleData {
  id: string;
  frequency: string;
  preferred_day: number;
  preferred_time: string;
  start_date: string;
  end_date: string | null;
  status: string;
  discount_percent: number;
  total_price_per_visit: number;
}

interface PersonProfile {
  first_name: string;
  last_name: string;
  avatar_url: string | null;
  phone: string | null;
}

const BookingDetail = () => {
  const { bookingId } = useParams<{ bookingId: string }>();
  const navigate = useNavigate();
  const { language } = useLanguage();
  const { user, role } = useAuth();
  const { toast } = useToast();
  const [booking, setBooking] = useState<BookingFull | null>(null);
  const [otherPerson, setOtherPerson] = useState<PersonProfile | null>(null);
  const [schedule, setSchedule] = useState<RecurringScheduleData | null>(null);
  const [loading, setLoading] = useState(true);
  const [receiptOpen, setReceiptOpen] = useState(false);
  const [refundOpen, setRefundOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  useEffect(() => {
    if (!bookingId || !user) return;

    const fetch = async () => {
      const { data } = await supabase
        .from('bookings')
        .select('*, addresses(label, street, city, postal_code, state_province, country, property_type, num_bedrooms, has_pets, pet_type, pet_caged, instructions, contact_name, contact_phone, is_self), packages(name_en, name_pt, base_price, base_time_minutes)')
        .eq('id', bookingId)
        .single();

      if (data) {
        setBooking(data as any);
        // Fetch the other person's profile
        const otherId = role === 'customer' ? data.provider_id : data.customer_id;
        if (otherId) {
          const { data: profile } = await supabase
            .from('profiles')
            .select('first_name, last_name, avatar_url, phone')
            .eq('user_id', otherId)
            .single();
          setOtherPerson(profile);
        }
        // Fetch recurring schedule if linked
        if (data.schedule_id) {
          const { data: scheduleData } = await supabase
            .from('recurring_schedules')
            .select('id, frequency, preferred_day, preferred_time, start_date, end_date, status, discount_percent, total_price_per_visit')
            .eq('id', data.schedule_id)
            .single();
          setSchedule(scheduleData);
        }
      }
      setLoading(false);
    };
    fetch();
  }, [bookingId, user, role]);

  if (loading) return <LoadingSkeleton onBack={() => navigate(-1)} />;
  if (!booking) return <NotFoundState onBack={() => navigate(-1)} language={language} />;

  const isCustomer = role === 'customer';
  const pkgName = booking.packages
    ? language === 'pt' ? booking.packages.name_pt : booking.packages.name_en
    : 'Booking';
  const addr = booking.addresses;
  const cfg = statusConfig[booking.status] || statusConfig.posted;
  const extras = Array.isArray(booking.extras) ? booking.extras : [];
  const personLabel = isCustomer
    ? (language === 'pt' ? 'Prestador' : 'Provider')
    : (language === 'pt' ? 'Cliente' : 'Customer');
  const personName = otherPerson
    ? `${otherPerson.first_name} ${otherPerson.last_name}`
    : (language === 'pt' ? 'Não atribuído' : 'Unassigned');

  const formatDuration = (mins: number) => {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return h > 0 ? `${h}h${m > 0 ? ` ${m}m` : ''}` : `${m}m`;
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Sticky header */}
      <div className="sticky top-0 z-30 bg-background border-b border-border">
        <div className="flex items-center gap-3 px-4 py-3">
          <button onClick={() => navigate(-1)} className="p-1 -ml-1">
            <ArrowLeft className="h-6 w-6 text-foreground" />
          </button>
          <h1 className="text-xl font-bold text-foreground tracking-tight">
            {language === 'pt' ? 'Detalhes da reserva' : 'Booking details'}
          </h1>
        </div>
      </div>

      <div className="pb-8">
        {/* Map */}
        {addr && <MapSection street={addr.street} city={addr.city} postalCode={addr.postal_code} />}

        <div className="px-5 pt-5">
          {/* Service + Person hero */}
          <div className="flex items-start justify-between mb-1">
            <div className="min-w-0 flex-1">
              <h2 className="text-2xl font-extrabold text-foreground tracking-tight leading-tight">
                {pkgName}
                {otherPerson && (
                  <span className="block text-2xl">
                    {language === 'pt' ? 'com' : 'with'}{' '}
                    <span className="uppercase">{otherPerson.first_name}</span>
                  </span>
                )}
              </h2>
            </div>
            <Avatar className="h-14 w-14 shrink-0 ml-4 border-2 border-border">
              <AvatarImage src={otherPerson?.avatar_url || ''} />
              <AvatarFallback className="bg-muted text-muted-foreground text-lg font-bold">
                {otherPerson ? `${otherPerson.first_name[0]}${otherPerson.last_name[0]}`.toUpperCase() : '?'}
              </AvatarFallback>
            </Avatar>
          </div>

          {/* Date + Price */}
          <p className="text-base text-foreground font-medium mt-1">
            {format(parseISO(booking.scheduled_date), 'MMM d', { locale: language === 'pt' ? ptLocale : undefined })}{' '}
            {formatTime12h(booking.scheduled_time)}
          </p>
          <p className="text-base font-bold text-foreground">€{Number(booking.total_price).toFixed(2)}</p>

          {/* Status badge */}
          <div className="mt-3 mb-5">
            <Badge variant="secondary" className={cn('rounded-full text-xs font-semibold px-3 py-1 border-0', cfg.color)}>
              <span className={cn('h-1.5 w-1.5 rounded-full mr-1.5', cfg.dot)} />
              {language === 'pt' ? cfg.label_pt : cfg.label_en}
            </Badge>
          </div>

          {/* Action buttons row */}
          <div className="flex gap-3 mb-6">
            <ActionButton
              icon={Receipt}
              label={language === 'pt' ? 'Recibo' : 'Receipt'}
              onClick={() => setReceiptOpen(true)}
            />
            <ActionButton
              icon={MessageSquare}
              label={language === 'pt' ? 'Mensagem' : 'Message'}
              onClick={() => navigate(isCustomer ? `/customer/chat?booking=${booking.id}` : `/provider/chat?booking=${booking.id}`)}
            />
            {otherPerson?.phone && (
              <ActionButton
                icon={Phone}
                label={language === 'pt' ? 'Ligar' : 'Call'}
                onClick={() => window.open(`tel:${otherPerson.phone}`)}
              />
            )}
          </div>

          <Separator className="mb-6" />

          {/* Address Timeline - Uber style */}
          {addr && (
            <div className="mb-6">
              <AddressTimelineRow
                icon={<Circle className="h-3.5 w-3.5 text-foreground fill-foreground" />}
                address={`${addr.street}, ${addr.city}${addr.postal_code ? `, ${addr.postal_code}` : ''}`}
                time={formatTime12h(booking.scheduled_time)}
                isLast={false}
              />
              {addr.property_type && (
                <AddressTimelineRow
                  icon={<CircleDot className="h-3.5 w-3.5 text-foreground" />}
                  address={`${language === 'pt' ? (addr.property_type === 'house' ? 'Moradia' : 'Apartamento') : (addr.property_type === 'house' ? 'House' : 'Apartment')} · ${addr.num_bedrooms || 0} ${language === 'pt' ? 'quartos' : 'beds'}`}
                  isLast={false}
                />
              )}
              <AddressTimelineRow
                icon={<Square className="h-3 w-3 text-foreground fill-foreground" />}
                address={booking.status === 'completed'
                  ? (language === 'pt' ? 'Serviço concluído' : 'Service completed')
                  : (language === 'pt' ? 'Em andamento' : 'In progress')}
                time={booking.status === 'completed' && booking.job_started_at
                  ? format(parseISO(booking.job_started_at), 'h:mm a')
                  : undefined}
                isLast={true}
              />
            </div>
          )}

          <Separator className="mb-6" />

          {/* Service Details Section */}
          <SectionTitle label={language === 'pt' ? 'Detalhes do serviço' : 'Service details'} />
          <div className="space-y-4 mb-6">
            <InfoRow label={language === 'pt' ? 'Pacote' : 'Package'} value={pkgName} />
            <InfoRow
              label={language === 'pt' ? 'Data' : 'Date'}
              value={format(parseISO(booking.scheduled_date), 'EEEE, MMM d, yyyy', { locale: language === 'pt' ? ptLocale : undefined })}
            />
            <InfoRow label={language === 'pt' ? 'Hora' : 'Time'} value={formatTime12h(booking.scheduled_time)} />
            <InfoRow label={language === 'pt' ? 'Duração' : 'Duration'} value={formatDuration(booking.total_time_minutes)} />
            {booking.extra_time_minutes > 0 && (
              <InfoRow label={language === 'pt' ? 'Tempo extra' : 'Extra time'} value={`+${booking.extra_time_minutes}m`} />
            )}
            {extras.length > 0 && (
              <div>
                <p className="text-sm text-muted-foreground mb-1.5">{language === 'pt' ? 'Extras' : 'Extras'}</p>
                <div className="flex flex-wrap gap-2">
                  {extras.map((extra: any, i: number) => (
                    <Badge key={i} variant="outline" className="rounded-full text-xs font-medium px-3 py-1">
                      {typeof extra === 'string' ? extra : extra?.name || `Extra ${i + 1}`}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
            {booking.notes && (
              <InfoRow label={language === 'pt' ? 'Notas' : 'Notes'} value={booking.notes} />
            )}
          </div>

          <Separator className="mb-6" />

          {/* Recurring Schedule */}
          {schedule && (
            <>
              <SectionTitle label={language === 'pt' ? 'Agendamento recorrente' : 'Recurring schedule'} />
              <div className="rounded-2xl border border-border bg-card p-4 mb-6">
                <div className="flex items-center gap-3 mb-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
                    <Repeat className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-foreground capitalize">
                      {language === 'pt'
                        ? schedule.frequency === 'weekly' ? 'Semanal' : schedule.frequency === 'biweekly' ? 'Quinzenal' : 'Mensal'
                        : schedule.frequency}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {language === 'pt' ? 'Dia preferido' : 'Preferred day'}:{' '}
                      {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][schedule.preferred_day]} · {formatTime12h(schedule.preferred_time)}
                    </p>
                  </div>
                </div>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">{language === 'pt' ? 'Período' : 'Period'}</span>
                    <span className="font-medium text-foreground">
                      {format(parseISO(schedule.start_date), 'MMM d, yyyy')}
                      {schedule.end_date ? ` → ${format(parseISO(schedule.end_date), 'MMM d, yyyy')}` : ` → ${language === 'pt' ? 'Sem fim' : 'Ongoing'}`}
                    </span>
                  </div>
                  {schedule.discount_percent > 0 && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">{language === 'pt' ? 'Desconto' : 'Discount'}</span>
                      <span className="font-medium text-emerald-600 dark:text-emerald-400">-{schedule.discount_percent}%</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">{language === 'pt' ? 'Estado' : 'Status'}</span>
                    <Badge variant="outline" className="rounded-full text-xs capitalize">{schedule.status}</Badge>
                  </div>
                </div>
              </div>
              <Separator className="mb-6" />
            </>
          )}

          {/* Property Details */}
          {addr && (
            <>
              <SectionTitle label={language === 'pt' ? 'Propriedade' : 'Property'} />
              <div className="space-y-4 mb-6">
                <InfoRow
                  label={language === 'pt' ? 'Endereço completo' : 'Full address'}
                  value={`${addr.street}, ${addr.city}${addr.postal_code ? `, ${addr.postal_code}` : ''}${addr.state_province ? `, ${addr.state_province}` : ''}${addr.country ? ` (${addr.country})` : ''}`}
                />
                {addr.has_pets && (
                  <div>
                    <p className="text-sm text-muted-foreground mb-0.5">{language === 'pt' ? 'Animais' : 'Pets'}</p>
                    <p className="text-sm font-medium text-amber-600 dark:text-amber-400">
                      🐾 {language === 'pt' ? 'Esta casa tem animais' : 'This home has pets'}
                      {addr.pet_type && ` — ${addr.pet_type}`}
                      {addr.pet_caged && (language === 'pt' ? ' (contido)' : ' (caged)')}
                    </p>
                  </div>
                )}
                {addr.instructions && (
                  <InfoRow label={language === 'pt' ? 'Instruções' : 'Instructions'} value={addr.instructions} />
                )}
                {addr.is_self === false && addr.contact_name && (
                  <InfoRow
                    label={language === 'pt' ? 'Contacto no local' : 'On-site contact'}
                    value={`${addr.contact_name}${addr.contact_phone ? ` · ${addr.contact_phone}` : ''}`}
                  />
                )}
              </div>
              <Separator className="mb-6" />
            </>
          )}

          {/* Receipt Section */}
          <SectionTitle label={language === 'pt' ? 'Recibo' : 'Receipt'} />
          <div className="space-y-3 mb-6">
            <ReceiptRow label={pkgName} value={`€${Number(booking.packages?.base_price || booking.total_price).toFixed(2)}`} />
            {extras.length > 0 && (
              <ReceiptRow
                label={`${extras.length} ${language === 'pt' ? 'extras' : 'extras'}`}
                value={`€${(Number(booking.total_price) - Number(booking.packages?.base_price || booking.total_price)).toFixed(2)}`}
              />
            )}
            <Separator />
            <div className="flex justify-between">
              <p className="text-base font-bold text-foreground">Total</p>
              <p className="text-base font-bold text-foreground">€{Number(booking.total_price).toFixed(2)}</p>
            </div>
            {/* Provider Earnings Breakdown */}
            {role === 'provider' && (
              <>
                <Separator className="my-2" />
                <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">
                  {language === 'pt' ? 'Os seus ganhos' : 'Your earnings'}
                </p>
                <ReceiptRow
                  label={language === 'pt' ? 'Total da reserva' : 'Booking total'}
                  value={`€${Number(booking.total_price).toFixed(2)}`}
                />
                <div className="flex justify-between">
                  <p className="text-sm text-destructive">{language === 'pt' ? 'Taxa da plataforma (15%)' : 'Platform fee (15%)'}</p>
                  <p className="text-sm text-destructive">-€{calcPlatformFee(Number(booking.total_price)).toFixed(2)}</p>
                </div>
                <div className="flex justify-between">
                  <p className="text-base font-bold text-emerald-600 dark:text-emerald-400">
                    {language === 'pt' ? 'Você ganha' : 'You earn'}
                  </p>
                  <p className="text-base font-bold text-emerald-600 dark:text-emerald-400">
                    €{calcProviderEarnings(Number(booking.total_price)).toFixed(2)}
                  </p>
                </div>
              </>
            )}
          </div>

          <Separator className="mb-6" />

          {/* Completion Photo */}
          {booking.completion_photo_url && (
            <>
              <SectionTitle label={language === 'pt' ? 'Foto de conclusão' : 'Completion photo'} />
              <div className="rounded-2xl overflow-hidden border border-border mb-6">
                <img src={booking.completion_photo_url} alt="Completion" className="w-full h-48 object-cover" />
              </div>
              <Separator className="mb-6" />
            </>
          )}

          {/* Reference */}
          <div className="space-y-2 mb-6 opacity-60">
            <InfoRow label={language === 'pt' ? 'Referência' : 'Booking ID'} value={booking.id.slice(0, 8).toUpperCase()} />
            <InfoRow
              label={language === 'pt' ? 'Criado em' : 'Created'}
              value={format(parseISO(booking.created_at), "MMM d, yyyy 'at' h:mm a", { locale: language === 'pt' ? ptLocale : undefined })}
            />
          </div>
          {/* Cancel button for posted/applied */}
          {isCustomer && ['posted', 'applied'].includes(booking.status) && (
            <>
              <Separator className="mb-6" />
              <Button
                variant="outline"
                className="w-full rounded-xl gap-2 text-destructive border-destructive/30 hover:bg-destructive/10 h-12 mb-4"
                disabled={cancelling}
                onClick={async () => {
                  setCancelling(true);
                  const { error } = await supabase.from('bookings').update({ status: 'cancelled' }).eq('id', booking.id);
                  setCancelling(false);
                  if (error) {
                    toast({ title: language === 'pt' ? 'Erro' : 'Error', description: error.message, variant: 'destructive' });
                  } else {
                    toast({ title: language === 'pt' ? 'Reserva cancelada' : 'Booking cancelled' });
                    navigate(-1);
                  }
                }}
              >
                <XCircle className="h-4 w-4" />
                {language === 'pt' ? 'Cancelar Reserva' : 'Cancel Booking'}
              </Button>
            </>
          )}

          {/* Cancel + Refund for accepted */}
          {isCustomer && booking.status === 'accepted' && (
            <>
              <Separator className="mb-6" />
              <Button
                variant="outline"
                className="w-full rounded-xl gap-2 text-destructive border-destructive/30 hover:bg-destructive/10 h-12 mb-4"
                onClick={() => setRefundOpen(true)}
              >
                <XCircle className="h-4 w-4" />
                {language === 'pt' ? 'Cancelar e Reembolsar' : 'Cancel & Refund'}
              </Button>
            </>
          )}

          {/* Book Again for completed */}
          {isCustomer && booking.status === 'completed' && (
            <>
              <Separator className="mb-6" />
              <Button
                className="w-full rounded-xl gap-2 h-12 mb-4"
                onClick={() => {
                  const params = new URLSearchParams();
                  params.set('addressId', booking.address_id || '');
                  params.set('packageId', booking.package_id || '');
                  navigate(`/customer/book?${params.toString()}`);
                }}
              >
                <RotateCcw className="h-4 w-4" />
                {language === 'pt' ? 'Reservar novamente' : 'Book Again'}
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Receipt Bottom Sheet */}
      <ReceiptSheet
        open={receiptOpen}
        onOpenChange={setReceiptOpen}
        booking={booking}
        personName={personName}
        isProvider={role === 'provider'}
      />

      {/* Refund Sheet */}
      {isCustomer && booking.status === 'accepted' && (
        <RefundSheet
          open={refundOpen}
          onOpenChange={setRefundOpen}
          bookingId={booking.id}
          amount={Number(booking.total_price)}
          onRefunded={async () => {
            await supabase.from('bookings').update({ status: 'cancelled' }).eq('id', booking.id);
            navigate(-1);
          }}
        />
      )}
    </div>
  );
};

/* ── Sub-components ── */

const MapSection = ({ street, city, postalCode }: { street: string; city: string; postalCode?: string }) => {
  const query = encodeURIComponent(`${street}, ${city}${postalCode ? ` ${postalCode}` : ''}`);
  return (
    <div className="w-full h-[200px] bg-muted">
      <iframe
        title="Map"
        width="100%"
        height="100%"
        style={{ border: 0 }}
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
        src={`https://www.google.com/maps?q=${query}&z=15&output=embed`}
      />
    </div>
  );
};

const ActionButton = ({ icon: Icon, label, onClick }: { icon: React.ElementType; label: string; onClick?: () => void }) => (
  <button
    onClick={onClick}
    className="flex items-center gap-2 rounded-full border border-border bg-card px-5 py-2.5 text-sm font-semibold text-foreground transition-all active:scale-95 hover:bg-muted"
  >
    <Icon className="h-4 w-4" />
    {label}
  </button>
);

const AddressTimelineRow = ({ icon, address, time, isLast }: { icon: React.ReactNode; address: string; time?: string; isLast: boolean }) => (
  <div className="flex items-start gap-4">
    <div className="flex flex-col items-center">
      <div className="flex h-6 w-6 items-center justify-center">{icon}</div>
      {!isLast && <div className="w-px h-8 bg-border" />}
    </div>
    <div className="flex-1 flex items-start justify-between pb-3">
      <p className="text-sm font-medium text-foreground leading-relaxed pr-4">{address}</p>
      {time && <p className="text-sm text-muted-foreground shrink-0">{time}</p>}
    </div>
  </div>
);

const SectionTitle = ({ label }: { label: string }) => (
  <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-4">{label}</p>
);

const InfoRow = ({ label, value }: { label: string; value: string }) => (
  <div>
    <p className="text-sm text-muted-foreground mb-0.5">{label}</p>
    <p className="text-sm font-medium text-foreground">{value}</p>
  </div>
);

const ReceiptRow = ({ label, value }: { label: string; value: string }) => (
  <div className="flex justify-between">
    <p className="text-sm text-foreground">{label}</p>
    <p className="text-sm text-foreground">{value}</p>
  </div>
);

const LoadingSkeleton = ({ onBack }: { onBack: () => void }) => (
  <div className="min-h-screen bg-background">
    <div className="flex items-center gap-3 px-4 py-3 border-b border-border">
      <button onClick={onBack} className="p-1 -ml-1"><ArrowLeft className="h-6 w-6" /></button>
      <Skeleton className="h-6 w-40" />
    </div>
    <Skeleton className="w-full h-[200px]" />
    <div className="px-5 pt-5 space-y-4">
      <Skeleton className="h-8 w-3/4" />
      <Skeleton className="h-5 w-1/2" />
      <Skeleton className="h-5 w-1/3" />
      <div className="flex gap-3">
        <Skeleton className="h-10 w-24 rounded-full" />
        <Skeleton className="h-10 w-24 rounded-full" />
      </div>
    </div>
  </div>
);

const NotFoundState = ({ onBack, language }: { onBack: () => void; language: string }) => (
  <div className="min-h-screen bg-background flex flex-col items-center justify-center px-5">
    <p className="text-lg font-bold text-foreground mb-2">
      {language === 'pt' ? 'Reserva não encontrada' : 'Booking not found'}
    </p>
    <Button variant="outline" onClick={onBack} className="rounded-xl">
      <ArrowLeft className="h-4 w-4 mr-2" />
      {language === 'pt' ? 'Voltar' : 'Go back'}
    </Button>
  </div>
);

export default BookingDetail;
