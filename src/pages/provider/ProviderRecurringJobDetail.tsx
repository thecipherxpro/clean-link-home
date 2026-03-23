import { useState, useEffect, useMemo } from 'react';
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
  SectionDivider, SectionTitle, IconInfoRow,
  PropertyDetailsSection, formatDuration,
  type BookingFull,
} from '@/components/booking/BookingDetailShared';
import { calcPlatformFee, calcProviderEarnings } from '@/lib/earnings';
import {
  Send, CheckCircle, Calendar, Clock, Timer,
  Repeat, Percent, CalendarRange, ChevronDown, ChevronUp,
  DollarSign, TrendingDown, AlertCircle, Package,
} from 'lucide-react';
import { format, parseISO, isToday, isPast, isFuture } from 'date-fns';
import { pt as ptLocale } from 'date-fns/locale';
import { cn, formatTime12h } from '@/lib/utils';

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

      // Notify the customer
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
  const last = bookings[bookings.length - 1];
  const sched = first.recurring_schedules;
  const pkgName = first.packages ? (pt ? first.packages.name_pt : first.packages.name_en) : '';
  const totalPrice = bookings.reduce((sum: number, b: any) => sum + Number(b.total_price), 0);
  const totalEarnings = calcProviderEarnings(totalPrice);
  const totalFee = calcPlatformFee(totalPrice);
  const allApplied = bookings.every((b: any) => appliedIds.has(b.id));
  const appliedCount = bookings.filter((b: any) => appliedIds.has(b.id)).length;

  const freqLabel = sched?.frequency === 'weekly' ? (pt ? 'Semanal' : 'Weekly')
    : sched?.frequency === 'biweekly' ? (pt ? 'Quinzenal' : 'Bi-weekly')
    : (pt ? 'Mensal' : 'Monthly');

  const dayNames = pt
    ? ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']
    : ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const prefDay = sched ? dayNames[sched.preferred_day] || '' : '';

  const formatDate = (d: string) => {
    try { return format(parseISO(d), 'EEE, MMM d', { locale: pt ? ptLocale : undefined }); }
    catch { return d; }
  };

  const visibleDates = showAllDates ? bookings : bookings.slice(0, 5);

  return (
    <div className="min-h-[100dvh] bg-background pb-28">
      <PortalHeader title={pt ? 'Trabalho Recorrente' : 'Recurring Job'} showBack />

      {/* ── Earnings Hero ── */}
      <div className="px-5 pt-4 pb-2">
        <div className="rounded-2xl bg-foreground p-5 text-background">
          <div className="flex items-center gap-2 mb-2 flex-wrap">
            <Badge className="bg-background/20 text-background border-0 text-[11px] font-bold gap-1 rounded-full px-3 py-1">
              <Repeat className="h-3.5 w-3.5" />
              {freqLabel}
            </Badge>
            {sched?.discount_percent > 0 && (
              <Badge className="bg-background/20 text-background border-0 text-[11px] font-bold gap-1 rounded-full px-3 py-1">
                <Percent className="h-3.5 w-3.5" />
                {sched.discount_percent}% {pt ? 'desc.' : 'off'}
              </Badge>
            )}
            <Badge className="bg-background/20 text-background border-0 text-[11px] font-bold rounded-full px-3 py-1">
              {bookings.length} {pt ? 'visitas' : 'visits'}
            </Badge>
          </div>
          <p className="text-xs font-semibold text-background/60 uppercase tracking-wider mb-1">
            {pt ? 'Ganhos Totais' : 'Total Earnings'}
          </p>
          <p className="text-4xl font-black tracking-tight">€{totalEarnings.toFixed(2)}</p>
          <div className="flex items-center gap-4 mt-2 text-sm text-background/60">
            <span className="flex items-center gap-1">
              <DollarSign className="h-3.5 w-3.5" />
              Total: €{totalPrice.toFixed(2)}
            </span>
            <span className="flex items-center gap-1">
              <TrendingDown className="h-3.5 w-3.5" />
              Fee: €{totalFee.toFixed(2)}
            </span>
          </div>
        </div>
      </div>

      <SectionDivider />

      {/* ── Schedule Info ── */}
      <div className="px-5">
        <SectionTitle icon={<Repeat className="h-3.5 w-3.5" />} label={pt ? 'Horário' : 'Schedule'} />
        <div className="space-y-3.5">
          <IconInfoRow
            icon={<Calendar className="h-4 w-4 text-muted-foreground" />}
            label={pt ? 'Dia preferido' : 'Preferred day'}
            value={prefDay}
          />
          <IconInfoRow
            icon={<Clock className="h-4 w-4 text-muted-foreground" />}
            label={pt ? 'Hora' : 'Time'}
            value={sched ? formatTime12h(sched.preferred_time) : '—'}
          />
          <IconInfoRow
            icon={<CalendarRange className="h-4 w-4 text-muted-foreground" />}
            label={pt ? 'Período' : 'Period'}
            value={`${formatDate(first.scheduled_date)} → ${formatDate(last.scheduled_date)}`}
          />
          <IconInfoRow
            icon={<Timer className="h-4 w-4 text-muted-foreground" />}
            label={pt ? 'Duração por visita' : 'Duration per visit'}
            value={formatDuration(first.total_time_minutes)}
          />
        </div>
      </div>

      <SectionDivider />

      {/* ── All Visits Timeline ── */}
      <div className="px-5">
        <SectionTitle icon={<Calendar className="h-3.5 w-3.5" />} label={pt ? 'Todas as Visitas' : 'All Visits'} />
        <div className="rounded-2xl border border-border bg-card overflow-hidden">
          {visibleDates.map((b: any, i: number) => {
            const dateObj = parseISO(b.scheduled_date);
            const todayFlag = isToday(dateObj);
            const pastFlag = isPast(dateObj) && !todayFlag;
            const isApplied = appliedIds.has(b.id);

            return (
              <div
                key={b.id}
                className={cn(
                  'flex items-center gap-3 px-4 py-3',
                  i !== visibleDates.length - 1 && 'border-b border-border',
                  todayFlag && 'bg-primary/5',
                  pastFlag && 'opacity-50'
                )}
              >
                <div className={cn(
                  'flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-black',
                  todayFlag ? 'bg-primary text-primary-foreground' :
                  isApplied ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'
                )}>
                  {i + 1}
                </div>
                <div className="min-w-0 flex-1">
                  <p className={cn('text-sm font-semibold', todayFlag ? 'text-primary' : 'text-foreground')}>
                    {formatDate(b.scheduled_date)}
                    {todayFlag && <span className="ml-1.5 text-[10px] font-bold text-primary uppercase">{pt ? 'HOJE' : 'TODAY'}</span>}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {formatTime12h(b.scheduled_time)} · €{Number(b.total_price).toFixed(2)}
                  </p>
                </div>
                {isApplied ? (
                  <CheckCircle className="h-4 w-4 text-primary shrink-0" />
                ) : pastFlag ? (
                  <span className="text-[10px] text-muted-foreground font-semibold">{pt ? 'Passado' : 'Past'}</span>
                ) : (
                  <div className="h-2 w-2 rounded-full bg-muted-foreground/20 shrink-0" />
                )}
              </div>
            );
          })}
          {bookings.length > 5 && (
            <button
              onClick={() => setShowAllDates(!showAllDates)}
              className="flex items-center justify-center gap-1.5 w-full py-3 text-xs font-bold text-primary border-t border-border active:bg-muted/50"
            >
              {showAllDates ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
              {showAllDates ? (pt ? 'Menos' : 'Less') : `${pt ? 'Ver todas' : 'View all'} ${bookings.length}`}
            </button>
          )}
        </div>

        {/* Progress */}
        {appliedCount > 0 && (
          <div className="mt-3 flex items-center gap-3">
            <div className="flex-1 h-1.5 rounded-full bg-muted overflow-hidden">
              <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${(appliedCount / bookings.length) * 100}%` }} />
            </div>
            <span className="text-xs font-bold text-primary">{appliedCount}/{bookings.length}</span>
          </div>
        )}
      </div>

      <SectionDivider />

      {/* ── Service ── */}
      <div className="px-5">
        <SectionTitle icon={<Package className="h-3.5 w-3.5" />} label={pt ? 'Serviço' : 'Service'} />
        <IconInfoRow
          icon={<Package className="h-4 w-4 text-muted-foreground" />}
          label={pt ? 'Pacote' : 'Package'}
          value={pkgName}
        />
      </div>

      <SectionDivider />

      {/* ── Property ── */}
      <PropertyDetailsSection booking={first as any} language={language} />

      <SectionDivider />

      {/* ── Customer ── */}
      {customer && (
        <>
          <div className="px-5">
            <SectionTitle label={pt ? 'Cliente' : 'Customer'} />
            <CustomerBannerCard
              customerId={first.customer_id}
              firstName={customer.first_name}
              lastName={customer.last_name}
              avatarUrl={customer.avatar_url}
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
            {pt ? 'Candidatar-se a Todas' : 'Apply for All Visits'}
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
