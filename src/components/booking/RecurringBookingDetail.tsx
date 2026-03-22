import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '@/i18n/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { useProviderRating } from '@/hooks/use-provider-rating';
import PortalHeader from '@/components/PortalHeader';
import ProviderBannerCard from './ProviderBannerCard';
import { Badge } from '@/components/ui/badge';
import { Repeat, ChevronRight } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { pt as ptLocale } from 'date-fns/locale';
import { formatTime12h } from '@/lib/utils';
import { cn } from '@/lib/utils';
import { statusConfig } from '@/lib/booking-types';
import type { BookingFull, PersonProfile } from './BookingDetailShared';
import {
  MapSection, StatusBadge, ServiceDetailsSection,
  PropertyDetailsSection, ReceiptSection, ReferenceSection,
  SectionTitle, SectionDivider, formatDuration,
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

  return (
    <div className="min-h-[100dvh] bg-background pb-8">
      <PortalHeader title={pt ? 'Reserva recorrente' : 'Recurring Booking'} showBack />

      <div className="pt-4">
        {/* Map */}
        <div className="px-5">
          {addr && <MapSection street={addr.street} city={addr.city} postalCode={addr.postal_code} />}
        </div>

        {/* Schedule info hero */}
        {schedule && (
          <div className="px-5 mt-5">
            <div className="rounded-2xl border border-primary/20 bg-primary/5 p-4">
              <div className="flex items-center gap-3 mb-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/15">
                  <Repeat className="h-5 w-5 text-primary" />
                </div>
                <div className="flex-1">
                  <p className="text-[17px] font-black text-foreground">{freqLabel(schedule.frequency)}</p>
                  <p className="text-xs text-muted-foreground">
                    {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][schedule.preferred_day]} · {formatTime12h(schedule.preferred_time)}
                  </p>
                </div>
                {schedule.discount_percent > 0 && (
                  <Badge className="rounded-full text-xs font-bold px-3 py-1 border-0 bg-chart-2/15 text-chart-2">
                    -{schedule.discount_percent}%
                  </Badge>
                )}
              </div>
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">{pt ? 'Total da série' : 'Series total'}</span>
                  <span className="font-black text-foreground">€{totalValue.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">{pt ? 'Visitas' : 'Visits'}</span>
                  <span className="font-bold text-foreground">{siblings.length}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">{pt ? 'Período' : 'Period'}</span>
                  <span className="font-medium text-foreground">
                    {format(parseISO(schedule.start_date), 'MMM d', { locale: pt ? ptLocale : undefined })}
                    {schedule.end_date ? ` → ${format(parseISO(schedule.end_date), 'MMM d', { locale: pt ? ptLocale : undefined })}` : ` → ${pt ? 'Sem fim' : 'Ongoing'}`}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Provider Banner */}
        {provider && booking.provider_id && (
          <div className="px-5 mt-4">
            <ProviderBannerCard
              providerId={booking.provider_id}
              firstName={provider.first_name}
              lastName={provider.last_name}
              avatarUrl={provider.avatar_url}
              rating={avgRating}
              reviewCount={reviewCount}
              phone={provider.phone}
              onChat={() => navigate(`/customer/chat?booking=${booking.id}`)}
            />
          </div>
        )}

        <SectionDivider />

        {/* Visit timeline */}
        <div className="px-5">
          <SectionTitle icon={<Repeat className="h-3.5 w-3.5" />} label={pt ? 'Linha do tempo' : 'Visit Timeline'} />
          <div className="space-y-2 mb-1">
            {siblings.map((visit, idx) => {
              const cfg = statusConfig[visit.status] || statusConfig.posted;
              const isCurrent = visit.id === booking.id;
              return (
                <button
                  key={visit.id}
                  onClick={() => navigate(`/customer/booking/${visit.id}`)}
                  className={cn(
                    'w-full flex items-center justify-between p-3.5 rounded-xl border text-left transition-all active:scale-[0.98]',
                    isCurrent ? 'border-primary/30 bg-primary/5' : 'border-border bg-card',
                  )}
                >
                  <div className="flex items-center gap-3">
                    <div className={cn(
                      'flex h-9 w-9 items-center justify-center rounded-xl text-xs font-black',
                      isCurrent ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground',
                    )}>
                      {idx + 1}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-foreground">
                        {format(parseISO(visit.scheduled_date), 'EEE, MMM d', { locale: pt ? ptLocale : undefined })}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {formatTime12h(visit.scheduled_time)} · {formatDuration(visit.total_time_minutes)} · €{Number(visit.total_price).toFixed(2)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Badge variant="secondary" className={cn('rounded-full text-[9px] font-bold px-2 py-0.5 border-0', cfg.color)}>
                      {pt ? cfg.label_pt : cfg.label_en}
                    </Badge>
                    <ChevronRight className="h-4 w-4 text-muted-foreground/30" />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <SectionDivider />
        <ServiceDetailsSection booking={booking} language={language} />
        <SectionDivider />
        <PropertyDetailsSection booking={booking} language={language} />
        <SectionDivider />
        <ReceiptSection booking={booking} language={language} />
        <SectionDivider />
        <ReferenceSection booking={booking} language={language} />

        {/* View Schedule */}
        {booking.schedule_id && (
          <div className="px-5 mt-5">
            <button
              onClick={() => navigate(`/customer/schedule/${booking.schedule_id}`)}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-primary/5 border border-primary/20 py-3 text-sm font-bold text-primary transition-all active:scale-[0.98] mb-4"
            >
              <Repeat className="h-4 w-4" />
              {pt ? 'Ver agenda completa' : 'View Full Schedule'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default RecurringBookingDetail;
