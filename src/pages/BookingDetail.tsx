import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useLanguage } from '@/i18n/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  ArrowLeft, Calendar, Clock, MapPin, Receipt, Phone, MessageSquare, Repeat,
  Home, BedDouble, PawPrint, FileText, Sparkles, Hash, Timer, ChevronRight,
  CheckCircle2, Share2, User,
} from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { pt as ptLocale } from 'date-fns/locale';
import { cn, formatTime12h } from '@/lib/utils';
import { statusConfig } from '@/lib/booking-types';
import type { BookingFull, BookingExtraItem } from '@/lib/booking-types';
import ReceiptSheet from '@/components/ReceiptSheet';
import { calcPlatformFee, calcProviderEarnings } from '@/lib/earnings';
import { fetchBookingFull } from '@/services/booking-service';
import { fetchMiniProfile } from '@/services/profile-service';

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
  const pt = language === 'pt';
  const [booking, setBooking] = useState<BookingFull | null>(null);
  const [otherPerson, setOtherPerson] = useState<PersonProfile | null>(null);
  const [schedule, setSchedule] = useState<RecurringScheduleData | null>(null);
  const [loading, setLoading] = useState(true);
  const [receiptOpen, setReceiptOpen] = useState(false);

  useEffect(() => {
    if (!bookingId || !user) return;
    const fetch = async () => {
      const data = await fetchBookingFull(bookingId);
      if (data) {
        setBooking(data);
        const otherId = role === 'customer' ? data.provider_id : data.customer_id;
        if (otherId) {
          const profile = await fetchMiniProfile(otherId);
          setOtherPerson(profile);
        }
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
    ? (pt ? booking.packages.name_pt : booking.packages.name_en)
    : 'Booking';
  const addr = booking.addresses;
  const cfg = statusConfig[booking.status] || statusConfig.posted;
  const extras = Array.isArray(booking.extras) ? booking.extras : [];
  const personName = otherPerson
    ? `${otherPerson.first_name} ${otherPerson.last_name}`
    : null;
  // Contextual fallback when no counterparty yet (customer view, status = posted/applied)
  const pendingLabel = isCustomer
    ? (booking.status === 'posted'
        ? (pt ? 'À procura de profissional' : 'Finding a cleaner')
        : (pt ? 'A analisar candidaturas' : 'Reviewing applications'))
    : (pt ? 'Cliente' : 'Customer');

  const formatDuration = (mins: number) => {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return h > 0 ? `${h}h${m > 0 ? ` ${m}m` : ''}` : `${m}m`;
  };

  const statusLabel = pt
    ? (statusConfig as any)[booking.status]?.label_pt || booking.status
    : booking.status.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());

  const basePrice = Number(booking.packages?.base_price || booking.total_price);
  const totalPrice = Number(booking.total_price);
  const extrasTotal = totalPrice - basePrice;

  return (
    <div className="min-h-[100dvh] bg-background pb-8">
      {/* Translucent header */}
      <div className="sticky top-0 z-30 bg-background/85 backdrop-blur-xl border-b border-border/40">
        <div className="flex items-center justify-between px-4 h-12 safe-top">
          <button
            onClick={() => navigate(-1)}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-card shadow-emboss-sm active:scale-95 transition"
            aria-label="Back"
          >
            <ArrowLeft className="h-[18px] w-[18px] text-foreground" strokeWidth={2.25} />
          </button>
          <h1 className="text-[14px] font-semibold text-foreground tracking-tight">
            {pt ? 'Detalhes' : 'Booking'}
          </h1>
          <button
            onClick={() => setReceiptOpen(true)}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-card shadow-emboss-sm active:scale-95 transition"
            aria-label="Receipt"
          >
            <Receipt className="h-[18px] w-[18px] text-foreground" strokeWidth={2.25} />
          </button>
        </div>
      </div>

      {/* Map */}
      {addr && <MapSection street={addr.street} city={addr.city} postalCode={addr.postal_code} />}

      <div className="px-4 -mt-12 relative z-10 space-y-3.5">
        {/* HERO CARD */}
        <div className="rounded-3xl bg-card shadow-emboss p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <Badge
                variant="secondary"
                className={cn('rounded-full text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 border-0 mb-2', cfg.color)}
              >
                <span className={cn('h-1.5 w-1.5 rounded-full mr-1.5', cfg.dot)} />
                {statusLabel}
              </Badge>
              <h2 className="text-[19px] font-bold text-foreground leading-tight tracking-tight">
                {pkgName}
              </h2>
              {personName ? (
                <p className="text-sm text-muted-foreground mt-1">
                  {pt ? 'com' : 'with'} <span className="font-semibold text-foreground">{personName}</span>
                </p>
              ) : (
                <span className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-amber-500/10 px-2.5 py-1 text-[11px] font-semibold text-amber-700 dark:text-amber-400">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse" />
                  {pendingLabel}
                </span>
              )}
            </div>
            <Avatar className="h-14 w-14 shrink-0 ring-2 ring-background shadow-sm">
              <AvatarImage src={otherPerson?.avatar_url || ''} />
              <AvatarFallback className="bg-muted text-muted-foreground text-base font-bold">
                {otherPerson ? (
                  `${otherPerson.first_name[0]}${otherPerson.last_name[0]}`.toUpperCase()
                ) : (
                  <User className="h-5 w-5" strokeWidth={2.25} />
                )}
              </AvatarFallback>
            </Avatar>
          </div>

          {/* Date / Time / Price strip */}
          <div className="mt-5 grid grid-cols-3 gap-2.5">
            <MiniStat
              icon={Calendar}
              tone="bg-primary/10 text-primary"
              label={pt ? 'Data' : 'Date'}
              value={format(parseISO(booking.scheduled_date), 'MMM d', { locale: pt ? ptLocale : undefined })}
            />
            <MiniStat
              icon={Clock}
              tone="bg-blue-500/10 text-blue-600 dark:text-blue-400"
              label={pt ? 'Hora' : 'Time'}
              value={formatTime12h(booking.scheduled_time)}
            />
            <MiniStat
              icon={Timer}
              tone="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
              label={pt ? 'Duração' : 'Duration'}
              value={formatDuration(booking.total_time_minutes)}
            />
          </div>

          {/* Total price pill */}
          <div className="mt-4 flex items-center justify-between rounded-2xl bg-background/60 shadow-emboss-inset px-4 py-3">
            <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              {pt ? 'Total' : 'Total'}
            </p>
            <p className="text-xl font-bold text-foreground tracking-tight">
              €{totalPrice.toFixed(2)}
            </p>
          </div>
        </div>

        {/* CONTACT QUICK ACTIONS */}
        {otherPerson && (
          <div className="grid grid-cols-3 gap-2.5">
            <QuickAction
              icon={MessageSquare}
              label={pt ? 'Mensagem' : 'Message'}
              onClick={() => navigate(`${isCustomer ? '/customer/chat' : '/provider/chat'}?booking=${booking.id}`)}
            />
            <QuickAction
              icon={Phone}
              label={pt ? 'Ligar' : 'Call'}
              disabled={!otherPerson.phone}
              onClick={() => otherPerson.phone && window.open(`tel:${otherPerson.phone}`)}
            />
            <QuickAction
              icon={Receipt}
              label={pt ? 'Recibo' : 'Receipt'}
              onClick={() => setReceiptOpen(true)}
            />
          </div>
        )}

        {/* LOCATION CARD */}
        {addr && (
          <Section title={pt ? 'Localização' : 'Location'} icon={MapPin}>
            <div className="space-y-3">
              <div>
                <p className="text-[15px] font-semibold text-foreground leading-snug">
                  {addr.label || (pt ? 'Endereço' : 'Address')}
                </p>
                <p className="text-sm text-muted-foreground mt-0.5 leading-snug">
                  {addr.street}, {addr.city}
                  {addr.postal_code ? `, ${addr.postal_code}` : ''}
                  {addr.country ? ` · ${addr.country}` : ''}
                </p>
              </div>

              {(addr.property_type || addr.num_bedrooms != null) && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {addr.property_type && (
                    <Chip icon={Home} label={pt
                      ? (addr.property_type === 'house' ? 'Moradia' : 'Apartamento')
                      : (addr.property_type === 'house' ? 'House' : 'Apartment')} />
                  )}
                  {addr.num_bedrooms != null && (
                    <Chip icon={BedDouble} label={`${addr.num_bedrooms} ${pt ? 'quartos' : 'beds'}`} />
                  )}
                  {addr.has_pets && (
                    <Chip icon={PawPrint} label={pt ? 'Animais' : 'Pets'} tone="amber" />
                  )}
                </div>
              )}

              {addr.instructions && (
                <div className="rounded-xl bg-muted/50 border border-border/50 p-3">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">
                    {pt ? 'Instruções' : 'Instructions'}
                  </p>
                  <p className="text-sm text-foreground leading-snug">{addr.instructions}</p>
                </div>
              )}

              {addr.is_self === false && addr.contact_name && (
                <div className="flex items-center justify-between rounded-xl bg-muted/50 border border-border/50 p-3">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                      {pt ? 'Contacto no local' : 'On-site contact'}
                    </p>
                    <p className="text-sm font-semibold text-foreground">{addr.contact_name}</p>
                  </div>
                  {addr.contact_phone && (
                    <a
                      href={`tel:${addr.contact_phone}`}
                      className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-primary active:scale-95 transition"
                    >
                      <Phone className="h-4 w-4" />
                    </a>
                  )}
                </div>
              )}
            </div>
          </Section>
        )}

        {/* SERVICE DETAILS */}
        <Section title={pt ? 'Serviço' : 'Service'} icon={Sparkles}>
          <div className="divide-y divide-border/60">
            <DetailLine label={pt ? 'Pacote' : 'Package'} value={pkgName} />
            <DetailLine
              label={pt ? 'Data' : 'Date'}
              value={format(parseISO(booking.scheduled_date), 'EEE, MMM d, yyyy', { locale: pt ? ptLocale : undefined })}
            />
            <DetailLine label={pt ? 'Hora' : 'Time'} value={formatTime12h(booking.scheduled_time)} />
            <DetailLine label={pt ? 'Duração' : 'Duration'} value={formatDuration(booking.total_time_minutes)} />
            {booking.extra_time_minutes > 0 && (
              <DetailLine
                label={pt ? 'Tempo extra' : 'Extra time'}
                value={`+${booking.extra_time_minutes}m`}
                accent="emerald"
              />
            )}
          </div>

          {extras.length > 0 && (
            <div className="mt-4 pt-4 border-t border-border/60">
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-2">
                {pt ? 'Extras' : 'Extras'}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {extras.map((extra: BookingExtraItem, i: number) => (
                  <span
                    key={i}
                    className="inline-flex items-center gap-1 rounded-full bg-primary/10 text-primary text-xs font-semibold px-2.5 py-1"
                  >
                    <CheckCircle2 className="h-3 w-3" />
                    {typeof extra === 'string' ? extra : extra?.name || `Extra ${i + 1}`}
                  </span>
                ))}
              </div>
            </div>
          )}

          {booking.notes && (
            <div className="mt-4 pt-4 border-t border-border/60">
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
                {pt ? 'Notas' : 'Notes'}
              </p>
              <p className="text-sm text-foreground leading-snug">{booking.notes}</p>
            </div>
          )}
        </Section>

        {/* RECURRING */}
        {schedule && (
          <Section title={pt ? 'Agendamento recorrente' : 'Recurring'} icon={Repeat}>
            <div className="flex items-center gap-3 mb-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary/10">
                <Repeat className="h-5 w-5 text-primary" />
              </div>
              <div className="min-w-0">
                <p className="text-[15px] font-semibold text-foreground capitalize">
                  {pt
                    ? schedule.frequency === 'weekly' ? 'Semanal' : schedule.frequency === 'biweekly' ? 'Quinzenal' : 'Mensal'
                    : schedule.frequency}
                </p>
                <p className="text-xs text-muted-foreground">
                  {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][schedule.preferred_day]} · {formatTime12h(schedule.preferred_time)}
                </p>
              </div>
            </div>
            <div className="divide-y divide-border/60">
              <DetailLine
                label={pt ? 'Período' : 'Period'}
                value={`${format(parseISO(schedule.start_date), 'MMM d, yyyy')}${schedule.end_date ? ` → ${format(parseISO(schedule.end_date), 'MMM d, yyyy')}` : ` → ${pt ? 'Sem fim' : 'Ongoing'}`}`}
              />
              {schedule.discount_percent > 0 && (
                <DetailLine
                  label={pt ? 'Desconto' : 'Discount'}
                  value={`-${schedule.discount_percent}%`}
                  accent="emerald"
                />
              )}
              <DetailLine label={pt ? 'Estado' : 'Status'} value={schedule.status} />
            </div>
          </Section>
        )}

        {/* RECEIPT BREAKDOWN */}
        <Section title={pt ? 'Resumo do pagamento' : 'Payment summary'} icon={Receipt}>
          <div className="space-y-2.5">
            <ReceiptRow label={pkgName} value={`€${basePrice.toFixed(2)}`} />
            {extras.length > 0 && extrasTotal > 0 && (
              <ReceiptRow
                label={`${extras.length} ${pt ? 'extras' : 'extras'}`}
                value={`€${extrasTotal.toFixed(2)}`}
              />
            )}
            <div className="h-px bg-border/60 my-1" />
            <div className="flex justify-between items-baseline">
              <p className="text-[15px] font-bold text-foreground">Total</p>
              <p className="text-xl font-bold text-foreground tracking-tight">€{totalPrice.toFixed(2)}</p>
            </div>

            {role === 'provider' && (
              <div className="mt-4 rounded-2xl bg-emerald-500/5 border border-emerald-500/20 p-4">
                <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 mb-2.5">
                  {pt ? 'Os seus ganhos' : 'Your earnings'}
                </p>
                <div className="space-y-1.5">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">{pt ? 'Total da reserva' : 'Booking total'}</span>
                    <span className="font-medium text-foreground">€{totalPrice.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">{pt ? 'Taxa (15%)' : 'Platform fee (15%)'}</span>
                    <span className="font-medium text-destructive">-€{calcPlatformFee(totalPrice).toFixed(2)}</span>
                  </div>
                  <div className="h-px bg-emerald-500/20 my-1.5" />
                  <div className="flex justify-between items-baseline">
                    <p className="text-sm font-bold text-emerald-700 dark:text-emerald-400">
                      {pt ? 'Você ganha' : 'You earn'}
                    </p>
                    <p className="text-lg font-bold text-emerald-700 dark:text-emerald-400 tracking-tight">
                      €{calcProviderEarnings(totalPrice).toFixed(2)}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </Section>

        {/* COMPLETION PHOTO */}
        {booking.completion_photo_url && (
          <Section title={pt ? 'Foto de conclusão' : 'Completion photo'} icon={CheckCircle2}>
            <div className="rounded-2xl overflow-hidden border border-border/60">
              <img src={booking.completion_photo_url} alt="Completion" className="w-full h-52 object-cover" />
            </div>
          </Section>
        )}

        {/* META */}
        <div className="rounded-2xl bg-card border border-border/60 p-4 space-y-2">
          <MetaRow icon={Hash} label={pt ? 'Referência' : 'Booking ID'} value={booking.id.slice(0, 8).toUpperCase()} />
          <MetaRow
            icon={Calendar}
            label={pt ? 'Criado em' : 'Created'}
            value={format(parseISO(booking.created_at), "MMM d, yyyy 'at' h:mm a", { locale: pt ? ptLocale : undefined })}
          />
        </div>
      </div>

      <ReceiptSheet
        open={receiptOpen}
        onOpenChange={setReceiptOpen}
        booking={booking}
        personName={personName}
        isProvider={role === 'provider'}
      />
    </div>
  );
};

/* ─────────── Sub-components ─────────── */

const MapSection = ({ street, city, postalCode }: { street: string; city: string; postalCode?: string }) => {
  const query = encodeURIComponent(`${street}, ${city}${postalCode ? ` ${postalCode}` : ''}`);
  return (
    <div className="relative w-full h-[220px] bg-muted overflow-hidden">
      <iframe
        title="Map"
        width="100%"
        height="100%"
        style={{ border: 0 }}
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
        src={`https://www.google.com/maps?q=${query}&z=15&output=embed`}
      />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-b from-transparent to-muted/30" />
    </div>
  );
};

const MiniStat = ({
  icon: Icon, label, value, tone,
}: { icon: React.ElementType; label: string; value: string; tone: string }) => (
  <div className="rounded-2xl bg-background/60 shadow-emboss-inset p-3">
    <div className={cn('flex h-7 w-7 items-center justify-center rounded-lg mb-1.5', tone)}>
      <Icon className="h-3.5 w-3.5" strokeWidth={2.5} />
    </div>
    <p className="text-[15px] font-bold text-foreground leading-none tracking-tight">{value}</p>
    <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mt-1">{label}</p>
  </div>
);

const QuickAction = ({
  icon: Icon, label, onClick, disabled,
}: { icon: React.ElementType; label: string; onClick?: () => void; disabled?: boolean }) => (
  <button
    onClick={onClick}
    disabled={disabled}
    className={cn(
      'flex flex-col items-center justify-center gap-1.5 rounded-2xl bg-card shadow-emboss py-3.5 transition-all',
      disabled ? 'opacity-40' : 'active:scale-[0.96] active:shadow-emboss-pressed'
    )}
  >
    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10">
      <Icon className="h-4 w-4 text-primary" strokeWidth={2.25} />
    </span>
    <span className="text-[11px] font-semibold text-foreground">{label}</span>
  </button>
);

const Section = ({
  title, icon: Icon, children,
}: { title: string; icon: React.ElementType; children: React.ReactNode }) => (
  <div className="rounded-3xl bg-card shadow-emboss p-5">
    <div className="flex items-center gap-2 mb-4">
      <Icon className="h-[15px] w-[15px] text-foreground/70" strokeWidth={2.5} />
      <h3 className="text-[12px] font-bold uppercase tracking-wider text-foreground/80">{title}</h3>
    </div>
    {children}
  </div>
);

const DetailLine = ({
  label, value, accent,
}: { label: string; value: string; accent?: 'emerald' }) => (
  <div className="flex items-center justify-between py-2.5 first:pt-0 last:pb-0">
    <p className="text-sm text-muted-foreground">{label}</p>
    <p className={cn(
      'text-sm font-semibold text-right max-w-[60%]',
      accent === 'emerald' ? 'text-emerald-600 dark:text-emerald-400' : 'text-foreground'
    )}>
      {value}
    </p>
  </div>
);

const Chip = ({
  icon: Icon, label, tone,
}: { icon: React.ElementType; label: string; tone?: 'amber' }) => (
  <span className={cn(
    'inline-flex items-center gap-1.5 rounded-full text-xs font-semibold px-2.5 py-1',
    tone === 'amber'
      ? 'bg-amber-500/10 text-amber-700 dark:text-amber-400'
      : 'bg-muted text-foreground'
  )}>
    <Icon className="h-3 w-3" strokeWidth={2.5} />
    {label}
  </span>
);

const ReceiptRow = ({ label, value }: { label: string; value: string }) => (
  <div className="flex justify-between">
    <p className="text-sm text-muted-foreground">{label}</p>
    <p className="text-sm font-medium text-foreground">{value}</p>
  </div>
);

const MetaRow = ({
  icon: Icon, label, value,
}: { icon: React.ElementType; label: string; value: string }) => (
  <div className="flex items-center justify-between">
    <div className="flex items-center gap-2">
      <Icon className="h-3.5 w-3.5 text-muted-foreground" />
      <span className="text-xs text-muted-foreground">{label}</span>
    </div>
    <span className="text-xs font-mono font-semibold text-foreground tracking-wide">{value}</span>
  </div>
);

const LoadingSkeleton = ({ onBack }: { onBack: () => void }) => (
  <div className="min-h-[100dvh] bg-muted/30">
    <div className="flex items-center gap-3 px-4 h-14 border-b border-border/60 bg-background">
      <button onClick={onBack} className="p-1 -ml-1"><ArrowLeft className="h-6 w-6" /></button>
      <Skeleton className="h-5 w-32" />
    </div>
    <Skeleton className="w-full h-[220px] rounded-none" />
    <div className="px-4 -mt-12 relative z-10 space-y-4">
      <div className="rounded-3xl bg-card border border-border/60 p-5 space-y-4">
        <Skeleton className="h-5 w-20 rounded-full" />
        <Skeleton className="h-7 w-3/4" />
        <div className="grid grid-cols-3 gap-2.5">
          <Skeleton className="h-20 rounded-2xl" />
          <Skeleton className="h-20 rounded-2xl" />
          <Skeleton className="h-20 rounded-2xl" />
        </div>
      </div>
      <Skeleton className="h-40 rounded-3xl" />
    </div>
  </div>
);

const NotFoundState = ({ onBack, language }: { onBack: () => void; language: string }) => (
  <div className="min-h-[100dvh] bg-background flex flex-col items-center justify-center px-5">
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
