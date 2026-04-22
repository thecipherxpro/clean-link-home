import { useState, useMemo, useRef, useCallback } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import UserProfileCard from '@/components/UserProfileCard';
import { useLanguage } from '@/i18n/LanguageContext';
import { AnimatePresence, motion, useMotionValue, useTransform, PanInfo } from 'framer-motion';
import {
  Calendar, Clock, MapPin, FileText, Timer, Home, Building2,
  PawPrint, BedDouble, Send, CheckCircle, Repeat, Percent, CalendarRange,
  ExternalLink, ChevronDown, ChevronUp, DollarSign, Hash, Lock,
  Navigation, ArrowLeft,
} from 'lucide-react';
import { cn, formatTime12h } from '@/lib/utils';
import { format, parseISO, isToday, isPast, isFuture } from 'date-fns';
import { pt as ptLocale } from 'date-fns/locale';

/* ── Types ── */
interface JobAddress {
  label: string;
  street: string;
  city: string;
  postal_code?: string;
  state_province?: string | null;
  country?: string | null;
  property_type: string;
  num_bedrooms: number;
  has_pets: boolean;
  pet_type?: string | null;
  pet_caged?: boolean | null;
  instructions?: string | null;
  contact_name?: string | null;
  contact_phone?: string | null;
  is_self?: boolean;
}

interface JobPackage {
  name_en: string;
  name_pt: string;
  base_time_minutes: number;
}

interface CustomerProfile {
  first_name: string;
  last_name: string;
  avatar_url: string | null;
  phone?: string | null;
}

interface RecurringSchedule {
  frequency: string;
  start_date: string;
  end_date: string | null;
  preferred_day: number;
  preferred_time: string;
  discount_percent: number;
  status: string;
}

export interface RecurringBooking {
  id: string;
  status: string;
  scheduled_date: string;
  scheduled_time: string;
  total_price: number;
  total_time_minutes: number;
  notes: string | null;
  extras: unknown;
  created_at: string;
  customer_id: string;
  schedule_id?: string | null;
  addresses?: JobAddress | null;
  packages?: JobPackage | null;
  customer_profile?: CustomerProfile | null;
  recurring_schedules?: RecurringSchedule | null;
}

interface RecurringJobDetailSheetProps {
  bookings: RecurringBooking[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  appliedIds: Set<string>;
  onApply: () => void;
}

const RecurringJobDetailSheet = ({
  bookings,
  open,
  onOpenChange,
  appliedIds,
  onApply,
}: RecurringJobDetailSheetProps) => {
  const { language, t } = useLanguage();
  const pt = language === 'pt';
  const [showAllDates, setShowAllDates] = useState(false);

  const { upcomingDates, pastDates } = useMemo(() => {
    const upcoming: RecurringBooking[] = [];
    const past: RecurringBooking[] = [];
    bookings.forEach((b) => {
      try {
        const d = parseISO(b.scheduled_date);
        if (isToday(d) || isFuture(d)) upcoming.push(b);
        else past.push(b);
      } catch {
        upcoming.push(b);
      }
    });
    return { upcomingDates: upcoming, pastDates: past };
  }, [bookings]);

  const dragX = useMotionValue(0);
  const bgOpacity = useTransform(dragX, [0, 300], [1, 0.3]);
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);
  const isEdgeSwipe = useRef(false);

  const handleDragEnd = useCallback((_: unknown, info: PanInfo) => {
    if (info.offset.x > 100 || info.velocity.x > 500) {
      onOpenChange(false);
      if (navigator.vibrate) navigator.vibrate(8);
    }
  }, [onOpenChange]);

  const handlePointerDown = useCallback((e: React.PointerEvent) => {
    swipeStartRef.current = { x: e.clientX, y: e.clientY };
    isEdgeSwipe.current = e.clientX <= 40;
  }, []);

  if (bookings.length === 0) return null;

  const first = bookings[0];
  const last = bookings[bookings.length - 1];
  const addr = first.addresses;
  const sched = first.recurring_schedules;
  const profile = first.customer_profile;
  const pkgName = first.packages
    ? (pt ? first.packages.name_pt : first.packages.name_en)
    : '';

  const totalPrice = bookings.reduce((sum, b) => sum + Number(b.total_price), 0);
  const pricePerVisit = Number(first.total_price);
  const allApplied = bookings.every((b) => appliedIds.has(b.id));
  const someApplied = bookings.some((b) => appliedIds.has(b.id));
  const appliedCount = bookings.filter((b) => appliedIds.has(b.id)).length;

  const frequencyLabel = sched
    ? sched.frequency === 'weekly'
      ? (pt ? 'Semanal' : 'Weekly')
      : sched.frequency === 'biweekly'
      ? (pt ? 'Quinzenal' : 'Bi-weekly')
      : (pt ? 'Mensal' : 'Monthly')
    : '';

  const dayNames = pt
    ? ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']
    : ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  const prefDay = sched ? dayNames[sched.preferred_day] || '' : '';

  const formatDate = (dateStr: string) => {
    try {
      return format(parseISO(dateStr), 'EEE, MMM d', { locale: pt ? ptLocale : undefined });
    } catch { return dateStr; }
  };

  const formatFullDate = (dateStr: string) => {
    try {
      return format(parseISO(dateStr), 'EEEE, MMM d, yyyy', { locale: pt ? ptLocale : undefined });
    } catch { return dateStr; }
  };

  const formatDuration = (mins: number) => {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return h > 0 ? `${h}h${m > 0 ? ` ${m}m` : ''}` : `${m}m`;
  };

  const getBedroomLabel = (num: number) => {
    if (num === 0) return pt ? 'Estúdio / T0' : 'Bachelor / Studio';
    return `${num} ${pt ? 'quartos' : 'beds'}`;
  };

  const visibleDates = showAllDates ? bookings : bookings.slice(0, 4);
  const hasMoreDates = bookings.length > 4;
  const extras = Array.isArray(first.extras) ? (first.extras as Array<string | Record<string, unknown>>) : [];

  const openDirections = () => {
    if (!addr) return;
    const query = encodeURIComponent(`${addr.street}, ${addr.city}${addr.postal_code ? ` ${addr.postal_code}` : ''}`);
    window.open(`https://www.google.com/maps/search/?api=1&query=${query}`, '_blank');
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ x: '100%' }}
          animate={{ x: 0 }}
          exit={{ x: '100%' }}
          transition={{ type: 'spring', damping: 28, stiffness: 300 }}
          style={{ x: dragX }}
          className="fixed inset-0 z-50 bg-background flex flex-col"
        >
          {/* Left-edge swipe-back handle with subtle indicator */}
          <motion.div
            className="absolute left-0 top-0 bottom-0 w-10 z-[60] touch-none"
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={{ left: 0, right: 0.8 }}
            dragSnapToOrigin
            onDrag={(_, info) => {
              dragX.set(Math.max(0, info.offset.x));
            }}
            onDragEnd={(_, info) => {
              if (info.offset.x > 100 || info.velocity.x > 400) {
                onOpenChange(false);
                if (navigator.vibrate) navigator.vibrate(8);
              }
              dragX.set(0);
            }}
          >
            {/* Subtle edge indicator pill */}
            <div className="absolute left-1 top-1/2 -translate-y-1/2 w-[3px] h-8 rounded-full bg-muted-foreground/15" />
          </motion.div>
          {/* ── Sticky Top Nav ── */}
          <div className="sticky top-0 z-10 bg-background/95 backdrop-blur-md border-b border-border safe-top">
            <div className="flex items-center gap-3 px-4 py-3">
              <button
                onClick={() => onOpenChange(false)}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-muted active:scale-[0.93] transition-transform"
              >
                <ArrowLeft className="h-5 w-5 text-foreground" />
              </button>
              <div className="min-w-0 flex-1">
                <p className="text-base font-black text-foreground tracking-tight truncate">{pkgName}</p>
                <p className="text-[11px] text-muted-foreground">
                  {bookings.length} {pt ? 'visitas' : 'visits'} · {frequencyLabel}
                </p>
              </div>
              <div className="text-right shrink-0">
                <p className="text-lg font-black text-primary">€{totalPrice.toFixed(2)}</p>
                <p className="text-[10px] text-muted-foreground font-semibold">{pt ? 'total' : 'total'}</p>
              </div>
            </div>
          </div>

          {/* ── Scrollable Content ── */}
          <div className="flex-1 overflow-y-auto overscroll-contain scrollbar-none">
            <div className="px-5 pt-4 pb-sheet space-y-5">

              {/* ── Hero Section ── */}
              <div className="rounded-2xl bg-primary p-5 text-primary-foreground">
                <div className="flex items-center gap-2 mb-3 flex-wrap">
                  <Badge className="bg-primary-foreground/20 text-primary-foreground border-0 text-[11px] font-bold gap-1 rounded-full px-3 py-1">
                    <Repeat className="h-3.5 w-3.5" />
                    {frequencyLabel}
                  </Badge>
                  {sched && sched.discount_percent > 0 && (
                    <Badge className="bg-primary-foreground/20 text-primary-foreground border-0 text-[11px] font-bold gap-1 rounded-full px-3 py-1">
                      <Percent className="h-3.5 w-3.5" />
                      {sched.discount_percent}% {pt ? 'desc.' : 'off'}
                    </Badge>
                  )}
                  {allApplied && (
                    <Badge className="bg-primary-foreground/20 text-primary-foreground border-0 text-[10px] font-bold gap-1 rounded-full px-2.5 py-0.5">
                      <CheckCircle className="h-3 w-3" />
                      {pt ? 'Aplicado' : 'Applied'}
                    </Badge>
                  )}
                </div>

                <p className="text-2xl font-black tracking-tight mb-1">{pkgName}</p>
                <p className="text-sm opacity-80 mb-4">
                  {bookings.length} {pt ? 'visitas' : 'visits'} · {prefDay}s · €{pricePerVisit.toFixed(2)}/{pt ? 'visita' : 'visit'}
                </p>

                <div className="flex gap-2 flex-wrap">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-foreground/15 px-3 py-1.5 text-xs font-semibold">
                    <Calendar className="h-3.5 w-3.5" />
                    {formatDate(first.scheduled_date)} → {formatDate(last.scheduled_date)}
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-foreground/15 px-3 py-1.5 text-xs font-semibold">
                    <Clock className="h-3.5 w-3.5" />
                    {formatTime12h(first.scheduled_time)}
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-foreground/15 px-3 py-1.5 text-xs font-semibold">
                    <Timer className="h-3.5 w-3.5" />
                    {formatDuration(first.total_time_minutes)}
                  </span>
                </div>
              </div>

              {/* ── Customer ── */}
              {profile && (
                <CardSection label={pt ? 'Cliente' : 'Customer'}>
                  <UserProfileCard
                    firstName={profile.first_name}
                    lastName={profile.last_name}
                    avatarUrl={profile.avatar_url}
                    phone={profile.phone}
                    isRevealed={false}
                    className="border-0 bg-transparent p-0"
                  />
                </CardSection>
              )}

              {/* ── All Visit Dates ── */}
              <CardSection label={pt ? 'Todas as Visitas' : 'All Visits'}>
                <div className="space-y-1">
                  {visibleDates.map((b, i) => {
                    const dateObj = parseISO(b.scheduled_date);
                    const todayFlag = isToday(dateObj);
                    const pastFlag = isPast(dateObj) && !todayFlag;
                    const applied = appliedIds.has(b.id);

                    return (
                      <div
                        key={b.id}
                        className={cn(
                          'flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors',
                          todayFlag && 'bg-primary/5',
                          pastFlag && 'opacity-50'
                        )}
                      >
                        <div
                          className={cn(
                            'flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-black',
                            todayFlag
                              ? 'bg-primary text-primary-foreground'
                              : applied
                              ? 'bg-primary/10 text-primary'
                              : 'bg-muted text-muted-foreground'
                          )}
                        >
                          {i + 1}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className={cn('text-sm font-semibold', todayFlag ? 'text-primary' : 'text-foreground')}>
                            {formatDate(b.scheduled_date)}
                            {todayFlag && (
                              <span className="ml-1.5 text-[10px] font-bold text-primary uppercase">
                                {pt ? 'HOJE' : 'TODAY'}
                              </span>
                            )}
                          </p>
                          <p className="text-[11px] text-muted-foreground">
                            {formatTime12h(b.scheduled_time)} · €{Number(b.total_price).toFixed(2)}
                          </p>
                        </div>
                        {applied ? (
                          <CheckCircle className="h-4 w-4 text-primary shrink-0" />
                        ) : pastFlag ? (
                          <span className="text-[10px] text-muted-foreground font-semibold">{pt ? 'Passado' : 'Past'}</span>
                        ) : (
                          <div className="h-2 w-2 rounded-full bg-muted-foreground/20 shrink-0" />
                        )}
                      </div>
                    );
                  })}

                  {hasMoreDates && (
                    <button
                      onClick={() => setShowAllDates(!showAllDates)}
                      className="flex items-center justify-center gap-1.5 w-full py-2.5 text-xs font-bold text-primary active:scale-[0.97] transition-transform"
                    >
                      {showAllDates ? (
                        <>
                          <ChevronUp className="h-3.5 w-3.5" />
                          {pt ? 'Mostrar menos' : 'Show less'}
                        </>
                      ) : (
                        <>
                          <ChevronDown className="h-3.5 w-3.5" />
                          {pt ? `Ver todas as ${bookings.length} visitas` : `View all ${bookings.length} visits`}
                        </>
                      )}
                    </button>
                  )}
                </div>

                {someApplied && (
                  <div className="mt-3 pt-3 border-t border-border">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                        {pt ? 'Progresso' : 'Progress'}
                      </span>
                      <span className="text-xs font-bold text-primary">{appliedCount}/{bookings.length}</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                      <div
                        className="h-full rounded-full bg-primary transition-all duration-500"
                        style={{ width: `${(appliedCount / bookings.length) * 100}%` }}
                      />
                    </div>
                  </div>
                )}
              </CardSection>

              {/* ── Schedule Details ── */}
              {sched && (
                <CardSection label={pt ? 'Horário' : 'Schedule'}>
                  <div className="space-y-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-accent">
                        <Repeat className="h-5 w-5 text-accent-foreground" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-foreground">{frequencyLabel}</p>
                        <p className="text-xs text-muted-foreground">{pt ? `Cada ${prefDay}` : `Every ${prefDay}`}</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <DetailChip icon={Calendar} label={prefDay} />
                      <DetailChip icon={Clock} label={formatTime12h(sched.preferred_time)} />
                    </div>

                    <div className="flex items-start gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-primary/10">
                        <CalendarRange className="h-5 w-5 text-primary" />
                      </div>
                      <div className="min-w-0 pt-1">
                        <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">{pt ? 'Período' : 'Period'}</p>
                        <p className="text-sm font-medium text-foreground mt-0.5">
                          {formatFullDate(sched.start_date)} → {sched.end_date ? formatFullDate(sched.end_date) : (pt ? 'Sem fim definido' : 'No end date')}
                        </p>
                      </div>
                    </div>
                  </div>
                </CardSection>
              )}

              {/* ── Property ── */}
              {addr && (
                <CardSection label={pt ? 'Propriedade' : 'Property'}>
                  <div className="space-y-4">
                    <div className="rounded-xl bg-muted/50 p-3.5">
                      <div className="flex items-start gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-primary/10">
                          <MapPin className="h-5 w-5 text-primary" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-foreground">{addr.street}</p>
                          <p className="text-xs text-muted-foreground">
                            {addr.city}{addr.postal_code ? `, ${addr.postal_code}` : ''}{addr.state_province ? `, ${addr.state_province}` : ''}
                          </p>
                        </div>
                        <button
                          onClick={openDirections}
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground active:scale-[0.95] transition-transform"
                        >
                          <ExternalLink className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <DetailChip
                        icon={addr.property_type === 'house' ? Home : Building2}
                        label={pt ? (addr.property_type === 'house' ? 'Moradia' : 'Apartamento') : (addr.property_type === 'house' ? 'House' : 'Apartment')}
                      />
                      <DetailChip icon={BedDouble} label={getBedroomLabel(addr.num_bedrooms)} />
                    </div>

                    {addr.has_pets && (
                      <div className="flex items-center gap-3 rounded-xl bg-destructive/5 p-3.5">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-destructive/10">
                          <PawPrint className="h-5 w-5 text-destructive" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-destructive">{pt ? 'Tem animais' : 'Has Pets'}</p>
                          <p className="text-xs text-muted-foreground">
                            {addr.pet_type || (pt ? 'Tipo não especificado' : 'Type not specified')}
                            {addr.pet_caged && (pt ? ' · Contido' : ' · Caged')}
                          </p>
                        </div>
                      </div>
                    )}

                    {addr.is_self === false && addr.contact_name && (
                      <DetailRow
                        icon={Navigation}
                        label={pt ? 'Contacto no local' : 'On-site Contact'}
                        value={`${addr.contact_name}${addr.contact_phone ? ` · ${addr.contact_phone}` : ''}`}
                      />
                    )}

                    <div className="flex items-start gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-muted">
                        <Lock className="h-5 w-5 text-muted-foreground/40" />
                      </div>
                      <div className="min-w-0 pt-1">
                        <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">{pt ? 'Instruções' : 'Instructions'}</p>
                        <p className="text-sm text-muted-foreground/40 italic mt-0.5">{pt ? 'Visível após aceitação' : 'Visible after acceptance'}</p>
                      </div>
                    </div>
                  </div>
                </CardSection>
              )}

              {/* ── Booking Details ── */}
              <CardSection label={pt ? 'Detalhes da Reserva' : 'Booking Details'}>
                <div className="space-y-4">
                  <DetailRow icon={Timer} label={pt ? 'Duração por visita' : 'Duration per visit'} value={formatDuration(first.total_time_minutes)} />
                  <DetailRow icon={DollarSign} label={pt ? 'Preço por visita' : 'Price per visit'} value={`€${pricePerVisit.toFixed(2)}`} />
                  <DetailRow icon={DollarSign} label={pt ? 'Valor total da série' : 'Total series value'} value={`€${totalPrice.toFixed(2)}`} />

                  {extras.length > 0 && (
                    <div>
                      <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider mb-2 ml-[52px]">Extras</p>
                      <div className="flex flex-wrap gap-2 ml-[52px]">
                        {extras.map((extra, i: number) => (
                          <Badge key={i} variant="outline" className="rounded-full text-xs font-semibold px-3 py-1.5 border-border">
                            {typeof extra === 'string' ? extra : (extra as Record<string, unknown>)?.name as string || `Extra ${i + 1}`}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {first.notes && <DetailRow icon={FileText} label={pt ? 'Notas' : 'Notes'} value={first.notes} />}
                </div>
              </CardSection>

              {/* ── Reference ── */}
              <CardSection label={pt ? 'Referência' : 'Reference'}>
                <div className="space-y-4">
                  <DetailRow icon={Hash} label={pt ? 'ID do Horário' : 'Schedule ID'} value={first.schedule_id?.slice(0, 8).toUpperCase() || '—'} />
                  <DetailRow icon={Hash} label={pt ? 'ID da Reserva' : 'Booking ID'} value={first.id.slice(0, 8).toUpperCase()} />
                  <DetailRow
                    icon={Calendar}
                    label={pt ? 'Criado em' : 'Created'}
                    value={(() => {
                      try {
                        return format(parseISO(first.created_at), "MMM d, yyyy 'at' h:mm a", { locale: pt ? ptLocale : undefined });
                      } catch { return first.created_at; }
                    })()}
                  />
                </div>
              </CardSection>
            </div>
          </div>

          {/* ── Sticky Bottom CTA ── */}
          <div className="sticky bottom-0 bg-background/95 backdrop-blur-md border-t border-border px-5 py-4 safe-bottom">
            {allApplied ? (
              <div className="flex items-center justify-center gap-2 w-full rounded-2xl bg-primary/10 py-4 text-sm font-bold text-primary">
                <CheckCircle className="h-5 w-5" />
                {pt ? 'Candidatura enviada para todas as visitas' : 'Applied to all visits'}
              </div>
            ) : (
              <Button
                onClick={onApply}
                className="w-full rounded-2xl gap-2 py-6 text-base font-bold tracking-tight active:scale-[0.97] transition-transform"
              >
                <Send className="h-5 w-5" />
                {pt ? `Candidatar-se · ${bookings.length} visitas` : `Apply for All ${bookings.length} Visits`}
              </Button>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

/* ── Sub-components ── */
const CardSection = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div>
    <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider mb-2 px-1">{label}</p>
    <div className="rounded-2xl border border-border bg-card p-4">{children}</div>
  </div>
);

const DetailRow = ({ icon: Icon, label, value }: { icon: React.ElementType; label: string; value: string }) => (
  <div className="flex items-start gap-3">
    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-primary/10">
      <Icon className="h-5 w-5 text-primary" />
    </div>
    <div className="min-w-0 pt-1">
      <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">{label}</p>
      <p className="text-sm font-medium text-foreground mt-0.5">{value}</p>
    </div>
  </div>
);

const DetailChip = ({ icon: Icon, label }: { icon: React.ElementType; label: string }) => (
  <div className="flex items-center gap-2.5 rounded-xl bg-muted/50 p-3">
    <Icon className="h-4 w-4 text-muted-foreground" />
    <span className="text-sm font-semibold text-foreground">{label}</span>
  </div>
);

export default RecurringJobDetailSheet;
