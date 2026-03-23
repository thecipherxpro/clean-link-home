import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '@/i18n/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { useProviderRating } from '@/hooks/use-provider-rating';
import PortalHeader from '@/components/PortalHeader';
import ProfileBannerCard from './ProfileBannerCard';
import RefundSheet from '@/components/payment/RefundSheet';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { XCircle, Repeat } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { pt as ptLocale } from 'date-fns/locale';
import { formatTime12h } from '@/lib/utils';
import type { BookingFull, PersonProfile } from './BookingDetailShared';
import {
  MapSection, StatusBadge, ServiceDetailsSection,
  PropertyDetailsSection, ReceiptSection, ReferenceSection,
  SectionTitle, SectionDivider, IconInfoRow,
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

const UpcomingBookingDetail = ({ booking }: { booking: BookingFull }) => {
  const navigate = useNavigate();
  const { language } = useLanguage();
  const pt = language === 'pt';
  const addr = booking.addresses;

  const [provider, setProvider] = useState<PersonProfile | null>(null);
  const [refundOpen, setRefundOpen] = useState(false);
  const [schedule, setSchedule] = useState<RecurringScheduleData | null>(null);
  const { avgRating, reviewCount } = useProviderRating(booking.provider_id || undefined);

  useEffect(() => {
    if (!booking.provider_id) return;
    supabase.from('profiles').select('first_name, last_name, avatar_url, phone').eq('user_id', booking.provider_id).single()
      .then(({ data }) => setProvider(data || null));
  }, [booking.provider_id]);

  useEffect(() => {
    if (!booking.schedule_id) return;
    supabase.from('recurring_schedules').select('id, frequency, preferred_day, preferred_time, start_date, end_date, status, discount_percent, total_price_per_visit')
      .eq('id', booking.schedule_id).single()
      .then(({ data }) => setSchedule(data));
  }, [booking.schedule_id]);

  return (
    <div className="min-h-[100dvh] bg-background pb-8">
      <PortalHeader title={pt ? 'Próxima reserva' : 'Upcoming Booking'} showBack />

      <div className="pt-4">
        {/* Map */}
        <div className="px-5">
          {addr && <MapSection street={addr.street} city={addr.city} postalCode={addr.postal_code} />}

          {/* Status + Price hero */}
          <div className="flex items-center justify-between mt-5 mb-5">
            <StatusBadge status={booking.status} language={language} />
            <p className="text-2xl font-black text-foreground">€{Number(booking.total_price).toFixed(2)}</p>
          </div>

          {/* Provider Banner */}
          {provider && booking.provider_id && (
            <div className="mb-2">
              <ProfileBannerCard
                userId={booking.provider_id}
                firstName={provider.first_name}
                lastName={provider.last_name}
                avatarUrl={provider.avatar_url}
                rating={avgRating}
                reviewCount={reviewCount}
                statsLabel={pt ? 'trabalhos' : 'jobs'}
                onChat={() => navigate(`/customer/chat?booking=${booking.id}`)}
              />
            </div>
          )}
        </div>

        {/* Recurring schedule info */}
        {schedule && (
          <>
            <SectionDivider />
            <div className="px-5">
              <SectionTitle icon={<Repeat className="h-3.5 w-3.5" />} label={pt ? 'Agendamento recorrente' : 'Recurring Schedule'} />
              <div className="rounded-2xl border border-primary/20 bg-primary/5 p-4">
                <div className="flex items-center gap-3 mb-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/15">
                    <Repeat className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-foreground capitalize">
                      {pt ? (schedule.frequency === 'weekly' ? 'Semanal' : schedule.frequency === 'biweekly' ? 'Quinzenal' : 'Mensal') : schedule.frequency}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][schedule.preferred_day]} · {formatTime12h(schedule.preferred_time)}
                    </p>
                  </div>
                  {schedule.discount_percent > 0 && (
                    <Badge className="ml-auto rounded-full text-[10px] font-bold px-2.5 py-0.5 border-0 bg-chart-2/15 text-chart-2">
                      -{schedule.discount_percent}%
                    </Badge>
                  )}
                </div>
                <div className="space-y-1.5 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">{pt ? 'Período' : 'Period'}</span>
                    <span className="font-medium text-foreground">
                      {format(parseISO(schedule.start_date), 'MMM d, yyyy')}
                      {schedule.end_date ? ` → ${format(parseISO(schedule.end_date), 'MMM d, yyyy')}` : ` → ${pt ? 'Sem fim' : 'Ongoing'}`}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}

        <SectionDivider />
        <ServiceDetailsSection booking={booking} language={language} />
        <SectionDivider />
        <PropertyDetailsSection booking={booking} language={language} />
        <SectionDivider />
        <ReceiptSection booking={booking} language={language} />
        <SectionDivider />
        <ReferenceSection booking={booking} language={language} />

        {/* Cancel + Refund */}
        <div className="px-5 mt-5">
          <Button
            variant="outline"
            className="w-full rounded-xl gap-2 text-destructive border-destructive/30 hover:bg-destructive/10 h-12 mb-4"
            onClick={() => setRefundOpen(true)}
          >
            <XCircle className="h-4 w-4" />
            {pt ? 'Cancelar e Reembolsar' : 'Cancel & Refund'}
          </Button>
        </div>
      </div>

      <RefundSheet
        open={refundOpen}
        onOpenChange={setRefundOpen}
        bookingId={booking.id}
        amount={Number(booking.total_price)}
        onRefunded={async () => {
          await supabase.from('bookings').update({ status: 'cancelled' }).eq('id', booking.id);
          navigate('/customer/bookings');
        }}
      />
    </div>
  );
};

export default UpcomingBookingDetail;
