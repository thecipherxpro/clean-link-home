import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '@/i18n/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { useProviderRating } from '@/hooks/use-provider-rating';
import PortalHeader from '@/components/PortalHeader';
import UserAvatar from '@/components/UserAvatar';
import StarRating from '@/components/StarRating';
import { Badge } from '@/components/ui/badge';
import {
  Repeat, ChevronRight, ChevronDown, ChevronUp,
  MapPin, CheckSquare, Search,
} from 'lucide-react';
import { format, parseISO, isToday, isPast } from 'date-fns';
import { pt as ptLocale } from 'date-fns/locale';
import { formatTime12h, cn } from '@/lib/utils';
import { statusConfig } from '@/lib/booking-types';
import type { BookingFull, PersonProfile } from './BookingDetailShared';
import {
  SectionTitle, SectionDivider, formatDuration,
  ReceiptSection, ReferenceSection,
} from './BookingDetailShared';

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

interface SiblingBooking {
  id: string;
  status: string;
  scheduled_date: string;
  scheduled_time: string;
  total_price: number;
  total_time_minutes: number;
  provider_id: string | null;
}

const RecurringBookingDetail = ({ booking }: { booking: BookingFull }) => {
  const navigate = useNavigate();
  const { language } = useLanguage();
  const pt = language === 'pt';
  const addr = booking.addresses;

  const [schedule, setSchedule] = useState<RecurringScheduleData | null>(null);
  const [siblings, setSiblings] = useState<SiblingBooking[]>([]);
  const [provider, setProvider] = useState<PersonProfile | null>(null);
  const [showAllDates, setShowAllDates] = useState(false);
  const { avgRating, reviewCount } = useProviderRating(booking.provider_id || undefined);

  useEffect(() => {
    if (!booking.schedule_id) return;
    supabase.from('recurring_schedules').select('id, frequency, preferred_day, preferred_time, start_date, end_date, status, discount_percent, total_price_per_visit')
      .eq('id', booking.schedule_id).single()
      .then(({ data }) => setSchedule(data));
    supabase.from('bookings').select('id, status, scheduled_date, scheduled_time, total_price, total_time_minutes, provider_id')
      .eq('schedule_id', booking.schedule_id)
      .order('scheduled_date', { ascending: true })
      .then(({ data }) => setSiblings(data || []));
  }, [booking.schedule_id]);

  useEffect(() => {
    if (!booking.provider_id) return;
    supabase.from('profiles').select('first_name, last_name, avatar_url, phone').eq('user_id', booking.provider_id).single()
      .then(({ data }) => setProvider(data || null));
  }, [booking.provider_id]);

  const freqLabel = (f: string) => {
    const map: Record<string, { en: string; pt: string }> = {
      weekly: { en: 'Weekly', pt: 'Semanal' },
      biweekly: { en: 'Bi-weekly', pt: 'Quinzenal' },
      monthly: { en: 'Monthly', pt: 'Mensal' },
    };
    return map[f]?.[pt ? 'pt' : 'en'] || f;
  };

  const totalValue = siblings.reduce((sum, b) => sum + Number(b.total_price), 0);
  const perVisit = siblings.length > 0 ? totalValue / siblings.length : 0;
  const extras = Array.isArray(booking.extras) ? booking.extras : [];
  const pkgName = booking.packages ? (pt ? booking.packages.name_pt : booking.packages.name_en) : '';

  const formatDateFull = (d: string) => {
    try { return format(parseISO(d), 'EEE, MMM d, yyyy', { locale: pt ? ptLocale : undefined }); }
    catch { return d; }
  };

  const visibleDates = showAllDates ? siblings : siblings.slice(0, 5);

  return (
    <div className="min-h-[100dvh] bg-background pb-8">
      <PortalHeader title={pt ? 'Reserva Recorrente' : 'Recurring Booking'} showBack />

      {/* ── Price Hero ── */}
      {schedule && (
        <div className="px-5 pt-4 pb-2">
          <div className="rounded-2xl bg-foreground p-5 text-background">
            <div className="flex items-center gap-2 mb-3">
              <Badge className="bg-background/20 text-background border-0 text-[11px] font-bold gap-1 rounded-full px-3 py-1">
                <Repeat className="h-3.5 w-3.5" />
                {siblings.length}× {freqLabel(schedule.frequency)}
              </Badge>
              {schedule.discount_percent > 0 && (
                <Badge className="bg-background/20 text-background border-0 text-[11px] font-bold rounded-full px-3 py-1">
                  -{schedule.discount_percent}%
                </Badge>
              )}
            </div>
            <p className="text-xs font-semibold text-background/60 uppercase tracking-wider mb-1">
              {pt ? 'Total da Série' : 'Series Total'}
            </p>
            <p className="text-4xl font-black tracking-tight">€{totalValue.toFixed(0)}</p>
            <p className="text-sm text-background/60 mt-1">
              €{perVisit.toFixed(0)}/{pt ? 'limpeza' : 'cleaning'}
            </p>
          </div>
        </div>
      )}

      <SectionDivider />

      {/* ── Location ── */}
      {addr && (
        <>
          <div className="px-5">
            <SectionTitle label={pt ? 'Localização' : 'Location'} />
            <div className="flex items-start gap-3">
              <MapPin className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
              <p className="text-[15px] font-semibold text-foreground">
                {addr.street}, {addr.city}{addr.postal_code ? `, ${addr.postal_code}` : ''}
              </p>
            </div>
          </div>
          <SectionDivider />
        </>
      )}

      {/* ── Service Details ── */}
      <div className="px-5">
        <SectionTitle label={pt ? 'Detalhes do Serviço' : 'Service Details'} />
        <div className="space-y-3.5">
          <div>
            <p className="text-[11px] text-muted-foreground mb-1">{pt ? 'Pacote' : 'Package'}</p>
            <div className="flex items-center gap-2">
              <p className="text-[15px] font-bold text-foreground">{pkgName}</p>
              <Badge variant="outline" className="rounded-full text-[10px] font-semibold px-2.5 py-0.5">
                {formatDuration(booking.total_time_minutes)}
              </Badge>
            </div>
          </div>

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

          {addr && (
            <div>
              <p className="text-[11px] text-muted-foreground mb-1">{pt ? 'Propriedade' : 'Property'}</p>
              <p className="text-sm font-semibold text-foreground">
                {pt ? (addr.property_type === 'house' ? 'Moradia' : 'Apartamento') : (addr.property_type === 'house' ? 'House' : 'Apartment')}
                {' - '}
                {(addr.num_bedrooms ?? 0) === 0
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
        <SectionTitle label={`${pt ? 'Horário' : 'Schedule'} (${siblings.length} ${pt ? 'limpezas' : 'cleanings'})`} />
        <div className="space-y-0">
          {visibleDates.map((visit, i) => {
            const dateObj = parseISO(visit.scheduled_date);
            const todayFlag = isToday(dateObj);
            const pastFlag = isPast(dateObj) && !todayFlag;
            const isCurrent = visit.id === booking.id;
            const cfg = statusConfig[visit.status] || statusConfig.posted;

            return (
              <button
                key={visit.id}
                onClick={() => navigate(`/customer/booking/${visit.id}`)}
                className="w-full flex items-start gap-3 relative text-left"
              >
                {i < visibleDates.length - 1 && (
                  <div className="absolute left-[7px] top-[18px] bottom-0 w-[2px] bg-border" />
                )}
                <div className={cn(
                  'relative z-10 mt-1.5 h-4 w-4 rounded-full border-2 shrink-0',
                  isCurrent || todayFlag ? 'bg-primary border-primary' :
                  'bg-background border-muted-foreground/30'
                )} />
                <div className={cn('flex-1 pb-5 min-w-0', pastFlag && 'opacity-50')}>
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-foreground">
                        {formatDateFull(visit.scheduled_date)}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {formatTime12h(visit.scheduled_time)}
                      </p>
                    </div>
                    <Badge variant="secondary" className={cn('rounded-full text-[10px] font-bold px-2.5 py-0.5 border-0 shrink-0', cfg.color)}>
                      {pt ? cfg.label_pt : cfg.label_en}
                    </Badge>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
        {siblings.length > 5 && (
          <button
            onClick={() => setShowAllDates(!showAllDates)}
            className="flex items-center justify-center gap-1.5 w-full py-2 text-xs font-bold text-primary active:bg-muted/50"
          >
            {showAllDates ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            {showAllDates ? (pt ? 'Menos' : 'Less') : `${pt ? 'Ver todas' : 'View all'} ${siblings.length}`}
          </button>
        )}
      </div>

      <SectionDivider />

      {/* ── Provider ── */}
      {provider && booking.provider_id && (
        <>
          <div className="px-5">
            <SectionTitle label={pt ? 'Prestador' : 'Provider'} />
            <div className="rounded-2xl border bg-card overflow-hidden">
              <div className="flex items-center gap-3.5 p-4">
                <button
                  onClick={() => navigate(`/profile/${booking.provider_id}`)}
                  className="shrink-0 active:scale-95 transition-transform"
                >
                  <UserAvatar
                    firstName={provider.first_name}
                    lastName={provider.last_name}
                    avatarUrl={provider.avatar_url}
                    size="lg"
                    className="h-12 w-12 text-base"
                  />
                </button>
                <div className="flex-1 min-w-0">
                  <button onClick={() => navigate(`/profile/${booking.provider_id}`)} className="block text-left">
                    <p className="text-[15px] font-bold tracking-tight text-foreground truncate leading-tight">
                      {provider.first_name} {provider.last_name}
                    </p>
                  </button>
                  <div className="flex items-center gap-2 mt-1">
                    <StarRating rating={avgRating} size="sm" variant="customer" />
                    {reviewCount > 0 ? (
                      <span className="text-[11px] font-semibold text-muted-foreground">
                        {avgRating.toFixed(1)} avg · {reviewCount} {pt ? 'trabalhos' : 'jobs'}
                      </span>
                    ) : (
                      <span className="text-[11px] font-semibold text-muted-foreground/70">
                        {pt ? 'Novo prestador' : 'New provider'}
                      </span>
                    )}
                  </div>
                </div>
                <ChevronRight
                  className="h-5 w-5 text-muted-foreground/30 shrink-0 cursor-pointer"
                  onClick={() => navigate(`/profile/${booking.provider_id}`)}
                />
              </div>
              <div className="border-t">
                <button
                  onClick={() => navigate(`/customer/chat?booking=${booking.id}`)}
                  className="w-full flex items-center justify-center gap-2 py-3 text-xs font-bold text-muted-foreground transition-colors active:bg-accent"
                >
                  <Search className="h-4 w-4" />
                  {pt ? `Conversar com ${provider.first_name}` : `Chat with ${provider.first_name}`}
                </button>
              </div>
            </div>
          </div>
          <SectionDivider />
        </>
      )}

      {/* ── Receipt ── */}
      <ReceiptSection booking={booking} language={language} />
      <SectionDivider />
      <ReferenceSection booking={booking} language={language} />

      {/* View Schedule */}
      {booking.schedule_id && (
        <div className="px-5 mt-5">
          <button
            onClick={() => navigate(`/customer/schedule/${booking.schedule_id}`)}
            className="w-full flex items-center justify-center gap-2 rounded-2xl bg-primary/5 border border-primary/20 py-3 text-sm font-bold text-primary transition-all active:scale-[0.98] mb-4"
          >
            <Repeat className="h-4 w-4" />
            {pt ? 'Ver agenda completa' : 'View Full Schedule'}
          </button>
        </div>
      )}
    </div>
  );
};

export default RecurringBookingDetail;
