import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useLanguage } from '@/i18n/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useQueryClient } from '@tanstack/react-query';
import PortalHeader from '@/components/PortalHeader';
import { MobileAlertSheet } from '@/components/ui/mobile-alert-sheet';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Repeat, Calendar, Clock, MapPin, Pause, Play, XCircle,
  ChevronRight, AlertCircle,
} from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { pt as ptLocale } from 'date-fns/locale';
import { formatTime12h } from '@/lib/utils';
import { cn } from '@/lib/utils';
import { statusConfig } from '@/lib/booking-types';
import { formatDuration } from '@/components/booking/BookingDetailShared';
import { toast } from 'sonner';

interface ScheduleData {
  id: string;
  frequency: string;
  status: string;
  preferred_time: string;
  preferred_day: number;
  start_date: string;
  end_date: string | null;
  total_price_per_visit: number;
  discount_percent: number;
  notes: string | null;
  extras: any;
  packages: { name_en: string; name_pt: string } | null;
  addresses: { label: string; city: string; street: string } | null;
}

interface LinkedBooking {
  id: string;
  status: string;
  scheduled_date: string;
  scheduled_time: string;
  total_price: number;
  total_time_minutes: number;
}

const CustomerScheduleDetail = () => {
  const { scheduleId } = useParams<{ scheduleId: string }>();
  const navigate = useNavigate();
  const { language } = useLanguage();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const pt = language === 'pt';

  const [schedule, setSchedule] = useState<ScheduleData | null>(null);
  const [bookings, setBookings] = useState<LinkedBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [cancelSheet, setCancelSheet] = useState(false);

  useEffect(() => {
    if (!scheduleId) return;
    const fetch = async () => {
      const [{ data: sData }, { data: bData }] = await Promise.all([
        supabase.from('recurring_schedules')
          .select('*, packages(name_en, name_pt), addresses(label, city, street)')
          .eq('id', scheduleId).single(),
        supabase.from('bookings')
          .select('id, status, scheduled_date, scheduled_time, total_price, total_time_minutes')
          .eq('schedule_id', scheduleId)
          .order('scheduled_date', { ascending: true }),
      ]);
      setSchedule(sData as any);
      setBookings(bData || []);
      setLoading(false);
    };
    fetch();
  }, [scheduleId]);

  const togglePause = async () => {
    if (!schedule) return;
    const newStatus = schedule.status === 'active' ? 'paused' : 'active';
    await supabase.from('recurring_schedules').update({ status: newStatus }).eq('id', schedule.id);
    setSchedule(prev => prev ? { ...prev, status: newStatus } : null);
    queryClient.invalidateQueries({ queryKey: ['schedules'] });
    toast.success(pt ? 'Agenda atualizada' : 'Schedule updated');
  };

  const handleCancel = async () => {
    if (!schedule) return;
    await supabase.from('recurring_schedules').update({ status: 'cancelled' }).eq('id', schedule.id);
    queryClient.invalidateQueries({ queryKey: ['schedules'] });
    toast.success(pt ? 'Agenda cancelada' : 'Schedule cancelled');
    navigate('/customer/bookings');
  };

  const freqLabel = (f: string) => {
    const map: Record<string, { en: string; pt: string }> = {
      weekly: { en: 'Weekly', pt: 'Semanal' },
      biweekly: { en: 'Bi-weekly', pt: 'Quinzenal' },
      monthly: { en: 'Monthly', pt: 'Mensal' },
    };
    return map[f]?.[pt ? 'pt' : 'en'] || f;
  };

  const dayLabel = (day: number) => {
    const days = pt ? ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'] : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    return days[day] || '';
  };

  const statusBadge = (s: string) => {
    if (s === 'active') return { color: 'bg-chart-2/15 text-chart-2', label: pt ? 'Ativo' : 'Active' };
    if (s === 'paused') return { color: 'bg-chart-4/15 text-chart-4', label: pt ? 'Pausado' : 'Paused' };
    return { color: 'bg-destructive/15 text-destructive', label: pt ? 'Cancelado' : 'Cancelled' };
  };

  if (loading) {
    return (
      <div className="min-h-[100dvh] bg-background">
        <PortalHeader title={pt ? 'Agenda' : 'Schedule'} showBack />
        <div className="px-5 pt-5 space-y-4">
          <Skeleton className="h-40 w-full rounded-2xl" />
          <Skeleton className="h-20 w-full rounded-2xl" />
          <Skeleton className="h-20 w-full rounded-2xl" />
        </div>
      </div>
    );
  }

  if (!schedule) {
    return (
      <div className="min-h-[100dvh] bg-background">
        <PortalHeader title={pt ? 'Agenda' : 'Schedule'} showBack />
        <div className="flex flex-col items-center justify-center py-20">
          <AlertCircle className="h-12 w-12 text-muted-foreground/40 mb-3" />
          <p className="text-muted-foreground">{pt ? 'Agenda não encontrada' : 'Schedule not found'}</p>
        </div>
      </div>
    );
  }

  const sb = statusBadge(schedule.status);
  const pkgName = schedule.packages ? (pt ? schedule.packages.name_pt : schedule.packages.name_en) : '';
  const totalValue = bookings.reduce((sum, b) => sum + Number(b.total_price), 0);

  return (
    <div className="min-h-[100dvh] bg-background pb-8">
      <PortalHeader title={pt ? 'Detalhes da agenda' : 'Schedule Details'} showBack />

      <div className="px-5 pt-4">
        {/* Hero card */}
        <div className="rounded-2xl border border-primary/20 bg-primary/5 p-5 mb-5">
          <div className="flex items-start justify-between mb-3">
            <div>
              <p className="text-xl font-black text-foreground tracking-tight">{pkgName}</p>
              <div className="flex items-center gap-2 mt-2 flex-wrap">
                <Badge variant="secondary" className={cn('rounded-full text-xs font-bold px-3 py-1 border-0', sb.color)}>
                  {sb.label}
                </Badge>
                <Badge variant="secondary" className="rounded-full text-xs font-bold px-3 py-1 border-0 bg-primary/10 text-primary">
                  <Repeat className="h-3 w-3 mr-1" />
                  {freqLabel(schedule.frequency)}
                </Badge>
                {schedule.discount_percent > 0 && (
                  <Badge className="rounded-full text-xs font-bold px-3 py-1 border-0 bg-chart-2/15 text-chart-2">
                    -{schedule.discount_percent}%
                  </Badge>
                )}
              </div>
            </div>
            <p className="text-2xl font-black text-foreground">€{Number(schedule.total_price_per_visit).toFixed(2)}</p>
          </div>
          <p className="text-[10px] text-muted-foreground text-right -mt-2">{pt ? 'por visita' : 'per visit'}</p>
        </div>

        {/* Details */}
        <div className="space-y-4 mb-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
              <Calendar className="h-4 w-4 text-primary" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">{pt ? 'Dia preferido' : 'Preferred day'}</p>
              <p className="text-sm font-bold text-foreground">{dayLabel(schedule.preferred_day)}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
              <Clock className="h-4 w-4 text-primary" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">{pt ? 'Hora preferida' : 'Preferred time'}</p>
              <p className="text-sm font-bold text-foreground">{formatTime12h(schedule.preferred_time)}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
              <Calendar className="h-4 w-4 text-primary" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">{pt ? 'Período' : 'Period'}</p>
              <p className="text-sm font-bold text-foreground">
                {format(parseISO(schedule.start_date), 'PPP', { locale: pt ? ptLocale : undefined })}
                {schedule.end_date ? ` → ${format(parseISO(schedule.end_date), 'PPP', { locale: pt ? ptLocale : undefined })}` : ` → ${pt ? 'Sem fim' : 'Ongoing'}`}
              </p>
            </div>
          </div>
          {schedule.addresses && (
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
                <MapPin className="h-4 w-4 text-primary" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">{pt ? 'Endereço' : 'Address'}</p>
                <p className="text-sm font-bold text-foreground">{schedule.addresses.label}</p>
                <p className="text-xs text-muted-foreground">{schedule.addresses.street}, {schedule.addresses.city}</p>
              </div>
            </div>
          )}
          {schedule.notes && (
            <div className="rounded-xl border border-border p-3">
              <p className="text-xs font-bold text-muted-foreground mb-1">{pt ? 'Notas' : 'Notes'}</p>
              <p className="text-sm text-foreground">{schedule.notes}</p>
            </div>
          )}
        </div>

        <Separator className="mb-6" />

        {/* Linked bookings */}
        <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-4">
          {pt ? 'Visitas agendadas' : 'Scheduled Visits'} ({bookings.length})
        </p>
        <div className="flex justify-between text-sm mb-4">
          <span className="text-muted-foreground">{pt ? 'Valor total' : 'Total value'}</span>
          <span className="font-black text-foreground">€{totalValue.toFixed(2)}</span>
        </div>
        <div className="space-y-2 mb-6">
          {bookings.map((b, idx) => {
            const cfg = statusConfig[b.status] || statusConfig.posted;
            return (
              <button
                key={b.id}
                onClick={() => navigate(`/customer/booking/${b.id}`)}
                className="w-full flex items-center justify-between p-3.5 rounded-xl border border-border bg-card text-left transition-all active:scale-[0.98]"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-muted text-muted-foreground text-xs font-black">
                    {idx + 1}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-foreground">
                      {format(parseISO(b.scheduled_date), 'EEE, MMM d', { locale: pt ? ptLocale : undefined })}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {formatTime12h(b.scheduled_time)} · {formatDuration(b.total_time_minutes)} · €{Number(b.total_price).toFixed(2)}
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

        {/* Actions */}
        {schedule.status !== 'cancelled' && (
          <div className="space-y-3">
            <Button
              variant="outline"
              className="w-full rounded-xl gap-2 h-12"
              onClick={togglePause}
            >
              {schedule.status === 'active' ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              {schedule.status === 'active' ? (pt ? 'Pausar agenda' : 'Pause schedule') : (pt ? 'Retomar agenda' : 'Resume schedule')}
            </Button>
            <Button
              variant="outline"
              className="w-full rounded-xl gap-2 text-destructive border-destructive/30 hover:bg-destructive/10 h-12"
              onClick={() => setCancelSheet(true)}
            >
              <XCircle className="h-4 w-4" />
              {pt ? 'Cancelar agenda' : 'Cancel schedule'}
            </Button>
          </div>
        )}
      </div>

      <MobileAlertSheet
        open={cancelSheet}
        onOpenChange={setCancelSheet}
        title={pt ? 'Cancelar agenda?' : 'Cancel schedule?'}
        description={pt ? 'Isto cancelará todas as futuras limpezas desta agenda.' : 'This will cancel all future cleanings from this schedule.'}
        actionLabel={pt ? 'Sim, cancelar' : 'Yes, cancel'}
        cancelLabel={pt ? 'Voltar' : 'Go back'}
        onAction={handleCancel}
        destructive
      />
    </div>
  );
};

export default CustomerScheduleDetail;
