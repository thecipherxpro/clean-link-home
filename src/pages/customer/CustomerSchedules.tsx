import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '@/i18n/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import PortalHeader from '@/components/PortalHeader';
import BottomNav from '@/components/BottomNav';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { MobileAlertSheet } from '@/components/ui/mobile-alert-sheet';
import { Calendar, Clock, Repeat, Pause, Play, XCircle, MapPin } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { pt as ptLocale } from 'date-fns/locale';
import { cn, formatTime12h } from '@/lib/utils';
import { toast } from 'sonner';

const CustomerSchedules = () => {
  const { language } = useLanguage();
  const { user } = useAuth();
  const navigate = useNavigate();
  const pt = language === 'pt';
  const [schedules, setSchedules] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [cancelSheet, setCancelSheet] = useState<{ open: boolean; id: string }>({ open: false, id: '' });

  useEffect(() => {
    if (!user) return;
    const fetch = async () => {
      const { data } = await supabase
        .from('recurring_schedules')
        .select('*, packages(name_en, name_pt), addresses(label, city)')
        .eq('customer_id', user.id)
        .order('created_at', { ascending: false });
      setSchedules(data || []);
      setLoading(false);
    };
    fetch();
  }, [user]);

  const freqLabel = (f: string) => {
    const map: Record<string, { en: string; pt: string }> = {
      weekly: { en: 'Weekly', pt: 'Semanal' },
      biweekly: { en: 'Bi-weekly', pt: 'Quinzenal' },
      monthly: { en: 'Monthly', pt: 'Mensal' },
    };
    return map[f]?.[pt ? 'pt' : 'en'] || f;
  };

  const statusBadge = (s: string) => {
    if (s === 'active') return { color: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300', label: pt ? 'Ativo' : 'Active' };
    if (s === 'paused') return { color: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300', label: pt ? 'Pausado' : 'Paused' };
    return { color: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300', label: pt ? 'Cancelado' : 'Cancelled' };
  };

  const togglePause = async (id: string, current: string) => {
    const newStatus = current === 'active' ? 'paused' : 'active';
    await supabase.from('recurring_schedules').update({ status: newStatus }).eq('id', id);
    // Also update all future posted bookings linked to this schedule
    if (newStatus === 'paused') {
      await supabase.from('bookings').update({ status: 'cancelled' }).eq('schedule_id', id).eq('status', 'posted');
    }
    setSchedules(prev => prev.map(s => s.id === id ? { ...s, status: newStatus } : s));
    toast.success(pt ? 'Agenda atualizada' : 'Schedule updated');
  };

  const handleCancel = async () => {
    await supabase.from('recurring_schedules').update({ status: 'cancelled' }).eq('id', cancelSheet.id);
    // Cancel all future posted bookings linked to this schedule
    await supabase.from('bookings').update({ status: 'cancelled' }).eq('schedule_id', cancelSheet.id).eq('status', 'posted');
    setSchedules(prev => prev.map(s => s.id === cancelSheet.id ? { ...s, status: 'cancelled' } : s));
    toast.success(pt ? 'Agenda cancelada' : 'Schedule cancelled');
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      <PortalHeader title={pt ? 'Minhas Agendas' : 'My Schedules'} showBack />

      <div className="px-5 pt-4">
        {loading ? (
          <div className="space-y-3">
            {[1, 2].map(i => (
              <div key={i} className="rounded-2xl border border-border bg-card p-4 space-y-3">
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
              </div>
            ))}
          </div>
        ) : schedules.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-muted mb-4">
              <Repeat className="h-9 w-9 text-muted-foreground/40" />
            </div>
            <p className="text-lg font-black text-foreground mb-1">{pt ? 'Sem agendas recorrentes' : 'No recurring schedules'}</p>
            <p className="text-sm text-muted-foreground text-center max-w-[260px]">
              {pt ? 'Crie uma reserva recorrente para ver aqui' : 'Create a recurring booking to see it here'}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {schedules.map(s => {
              const sb = statusBadge(s.status);
              const pkgName = s.packages ? (pt ? s.packages.name_pt : s.packages.name_en) : '';
              return (
                <div key={s.id} className="rounded-2xl border border-border bg-card p-4">
                  <div className="flex items-start justify-between mb-2">
                    <div className="min-w-0 flex-1">
                      <p className="text-base font-black text-foreground tracking-tight truncate">{pkgName}</p>
                      <div className="flex items-center gap-1.5 mt-1">
                        <Badge variant="secondary" className={cn('rounded-full text-[10px] font-bold px-2.5 py-0.5 border-0', sb.color)}>
                          {sb.label}
                        </Badge>
                        <Badge variant="secondary" className="rounded-full text-[10px] font-bold px-2.5 py-0.5 border-0 bg-primary/10 text-primary">
                          <Repeat className="h-2.5 w-2.5 mr-0.5" />
                          {freqLabel(s.frequency)}
                        </Badge>
                        {s.discount_percent > 0 && (
                          <Badge variant="secondary" className="rounded-full text-[10px] font-bold px-2 py-0.5 border-0 bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300">
                            -{s.discount_percent}%
                          </Badge>
                        )}
                      </div>
                    </div>
                    <p className="text-lg font-black text-foreground shrink-0 ml-3">€{Number(s.total_price_per_visit).toFixed(2)}</p>
                  </div>

                  <div className="flex items-center gap-4 text-xs text-muted-foreground mt-3">
                    <span className="flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-primary/60" />
                      {format(parseISO(s.start_date), 'MMM d', { locale: pt ? ptLocale : undefined })}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-primary/60" />
                      {formatTime12h(s.preferred_time)}
                    </span>
                    {s.addresses && (
                      <span className="flex items-center gap-1.5 truncate">
                        <MapPin className="h-3.5 w-3.5 text-primary/60 shrink-0" />
                        <span className="truncate">{s.addresses.label}</span>
                      </span>
                    )}
                  </div>

                  {s.status !== 'cancelled' && (
                    <div className="flex gap-2 mt-3">
                      <button
                        onClick={() => togglePause(s.id, s.status)}
                        className="flex-1 flex items-center justify-center gap-1.5 rounded-xl border border-border py-2.5 text-xs font-bold text-foreground transition-all active:scale-95"
                      >
                        {s.status === 'active' ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                        {s.status === 'active' ? (pt ? 'Pausar' : 'Pause') : (pt ? 'Retomar' : 'Resume')}
                      </button>
                      <button
                        onClick={() => setCancelSheet({ open: true, id: s.id })}
                        className="flex items-center justify-center gap-1.5 rounded-xl border border-destructive/30 px-4 py-2.5 text-xs font-bold text-destructive transition-all active:scale-95"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        {pt ? 'Cancelar' : 'Cancel'}
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      <MobileAlertSheet
        open={cancelSheet.open}
        onOpenChange={(open) => setCancelSheet(prev => ({ ...prev, open }))}
        title={pt ? 'Cancelar agenda?' : 'Cancel schedule?'}
        description={pt ? 'Isto cancelará todas as futuras limpezas desta agenda.' : 'This will cancel all future cleanings from this schedule.'}
        actionLabel={pt ? 'Sim, cancelar' : 'Yes, cancel'}
        cancelLabel={pt ? 'Voltar' : 'Go back'}
        onAction={handleCancel}
        destructive
      />

      <BottomNav />
    </div>
  );
};

export default CustomerSchedules;
