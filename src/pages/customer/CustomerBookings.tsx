import { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '@/i18n/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useCustomerBookings, useCustomerSchedules } from '@/hooks/use-bookings';
import { useQueryClient } from '@tanstack/react-query';
import PortalHeader from '@/components/PortalHeader';
import BottomNav from '@/components/BottomNav';
import { Badge } from '@/components/ui/badge';
import { MobileAlertSheet } from '@/components/ui/mobile-alert-sheet';
import {
  Calendar, Clock, MapPin, Timer, ChevronRight, Briefcase,
  Play, ArrowRight, Zap, Repeat, Pause,
} from 'lucide-react';
import { format, parseISO, isToday } from 'date-fns';
import { pt as ptLocale } from 'date-fns/locale';
import { cn, formatTime12h } from '@/lib/utils';
import SwipeableTabContent from '@/components/SwipeableTabContent';
import { statusConfig, type BookingWithRelations, type ProviderInfo } from '@/lib/booking-types';
import { toast } from 'sonner';
import PaymentConfirmSheet from '@/components/payment/PaymentConfirmSheet';
import { useAcceptApplication } from '@/hooks/use-accept-application';
import ActiveBookingCard from '@/components/booking/ActiveBookingCard';
import SmartBookingCard from '@/components/booking/SmartBookingCard';
import { LoadingSkeleton, EmptyState } from '@/components/booking/BookingEmptyState';

const ACTIVE_STATUSES = ['accepted', 'on_the_way', 'arrived', 'job_started', 'in_progress'];

type TabKey = 'active' | 'posted' | 'upcoming' | 'history' | 'schedules';
const tabOrder: TabKey[] = ['active', 'posted', 'upcoming', 'history', 'schedules'];

const CustomerBookings = () => {
  const { t, language } = useLanguage();
  const { user } = useAuth();
  const navigate = useNavigate();
  const pt = language === 'pt';

  const { data: bookings = [], isLoading: loading, refetch: refetchBookings } = useCustomerBookings(user?.id);
  const { data: schedules = [], isLoading: schedulesLoading } = useCustomerSchedules(user?.id);
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<TabKey>('active');
  const [cancelSheet, setCancelSheet] = useState<{ open: boolean; id: string }>({ open: false, id: '' });

  // Provider map for upcoming/history cards
  const [providerMap, setProviderMap] = useState<Record<string, ProviderInfo>>({});
  const [reviewedIds, setReviewedIds] = useState<Set<string>>(new Set());

  const {
    paymentFlow,
    cancelFlow,
    handlePaymentConfirmed: onPaymentDone,
  } = useAcceptApplication(() => { refetchBookings(); });

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // Categorize bookings
  const activeBookings = bookings.filter(b => ACTIVE_STATUSES.includes(b.status));
  const allPostedBookings = bookings.filter(b => ['posted', 'applied'].includes(b.status));
  const oneOffPosted = allPostedBookings.filter(b => !b.schedule_id);
  const recurringGroups = useMemo(() => {
    const groups: Record<string, BookingWithRelations[]> = {};
    allPostedBookings.forEach(b => {
      if (b.schedule_id) {
        if (!groups[b.schedule_id]) groups[b.schedule_id] = [];
        groups[b.schedule_id].push(b);
      }
    });
    Object.values(groups).forEach(arr => arr.sort((a, b) => a.scheduled_date.localeCompare(b.scheduled_date)));
    return groups;
  }, [allPostedBookings]);
  const recurringGroupEntries = Object.entries(recurringGroups);
  const postedCount = oneOffPosted.length + recurringGroupEntries.length;

  const upcomingAccepted = bookings.filter(b => ['accepted', 'on_the_way', 'arrived'].includes(b.status));
  const historyBookings = bookings.filter(b => ['completed', 'cancelled'].includes(b.status));

  // Fetch provider profiles
  useEffect(() => {
    const relevantBookings = bookings.filter(b => b.provider_id && ['accepted', 'on_the_way', 'arrived', 'completed', 'cancelled'].includes(b.status));
    const providerIds = [...new Set(relevantBookings.map(b => b.provider_id!))];
    const missingIds = providerIds.filter(id => !providerMap[id]);
    if (missingIds.length === 0) return;
    supabase.from('profiles').select('user_id, first_name, last_name, avatar_url').in('user_id', missingIds)
      .then(({ data }) => {
        if (data) {
          const map: Record<string, ProviderInfo> = {};
          data.forEach(p => { map[p.user_id] = { first_name: p.first_name, last_name: p.last_name, avatar_url: p.avatar_url }; });
          setProviderMap(prev => ({ ...prev, ...map }));
        }
      });
  }, [bookings]);

  // Fetch reviewed booking IDs
  useEffect(() => {
    const completedIds = historyBookings.filter(b => b.status === 'completed').map(b => b.id);
    if (completedIds.length === 0) return;
    supabase.from('reviews').select('booking_id').in('booking_id', completedIds)
      .then(({ data }) => {
        if (data) setReviewedIds(new Set(data.map(r => r.booking_id)));
      });
  }, [historyBookings.length]);

  const getFiltered = (): BookingWithRelations[] => {
    switch (tab) {
      case 'active': return activeBookings;
      case 'posted': return oneOffPosted;
      case 'upcoming': return upcomingAccepted;
      case 'history': return historyBookings;
      default: return [];
    }
  };

  const filtered = getFiltered();
  const liveJob = activeBookings.find(b => ['on_the_way', 'arrived', 'job_started', 'in_progress'].includes(b.status)) || activeBookings[0];

  const tabs = [
    { key: 'active' as const, label: pt ? 'Ativos' : 'Active', icon: <Zap className="h-4 w-4" /> },
    { key: 'posted' as const, label: pt ? 'Publicados' : 'Posted', icon: <Briefcase className="h-4 w-4" /> },
    { key: 'upcoming' as const, label: pt ? 'Próximas' : 'Upcoming', icon: <Calendar className="h-4 w-4" /> },
    { key: 'history' as const, label: pt ? 'Histórico' : 'History', icon: <Clock className="h-4 w-4" /> },
    { key: 'schedules' as const, label: pt ? 'Agendas' : 'Schedules', icon: <Repeat className="h-4 w-4" /> },
  ];

  const freqLabel = (f: string) => {
    const map: Record<string, { en: string; pt: string }> = {
      weekly: { en: 'Weekly', pt: 'Semanal' },
      biweekly: { en: 'Bi-weekly', pt: 'Quinzenal' },
      monthly: { en: 'Monthly', pt: 'Mensal' },
    };
    return map[f]?.[pt ? 'pt' : 'en'] || f;
  };

  const scheduleStatusBadge = (s: string) => {
    if (s === 'active') return { color: 'bg-chart-2/15 text-chart-2', label: pt ? 'Ativo' : 'Active' };
    if (s === 'paused') return { color: 'bg-chart-4/15 text-chart-4', label: pt ? 'Pausado' : 'Paused' };
    return { color: 'bg-destructive/15 text-destructive', label: pt ? 'Cancelado' : 'Cancelled' };
  };

  const handleCancelSchedule = async () => {
    await supabase.from('recurring_schedules').update({ status: 'cancelled' }).eq('id', cancelSheet.id);
    queryClient.invalidateQueries({ queryKey: ['schedules', 'customer', user?.id] });
    toast.success(pt ? 'Agenda cancelada' : 'Schedule cancelled');
  };

  const statusLabel = (status: string) => {
    const cfg = statusConfig[status];
    if (cfg) return pt ? cfg.label_pt : cfg.label_en;
    return status.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  const formatDuration = (mins: number) => {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return h > 0 ? `${h}h${m > 0 ? ` ${m}m` : ''}` : `${m}m`;
  };

  const formatDateHeader = (dateStr: string) => {
    const d = parseISO(dateStr);
    if (isToday(d)) return pt ? 'Hoje' : 'Today';
    return format(d, 'EEEE, MMM d', { locale: pt ? ptLocale : undefined });
  };

  const grouped = filtered.reduce<Record<string, BookingWithRelations[]>>((acc, b) => {
    const dateKey = b.scheduled_date;
    if (!acc[dateKey]) acc[dateKey] = [];
    acc[dateKey].push(b);
    return acc;
  }, {});
  const sortedDates = Object.keys(grouped).sort((a, b) => tab === 'upcoming' ? a.localeCompare(b) : b.localeCompare(a));

  return (
    <div className="min-h-screen bg-background pb-24">
      <PortalHeader title={t('bookings')} />

      {/* Tab bar */}
      <div className="px-5 pt-3 pb-2">
        <div className="flex gap-2 overflow-x-auto scrollbar-none">
          {tabs.map(tb => {
            const count = tb.key === 'active' ? activeBookings.length
              : tb.key === 'posted' ? postedCount
              : tb.key === 'upcoming' ? upcomingAccepted.length
              : tb.key === 'schedules' ? schedules.length
              : historyBookings.length;
            return (
              <button
                key={tb.key}
                onClick={() => setTab(tb.key)}
                className={cn(
                  'flex items-center gap-1.5 shrink-0 rounded-full px-4 py-2 text-xs font-bold transition-all',
                  tab === tb.key ? 'bg-foreground text-background' : 'bg-muted text-muted-foreground'
                )}
              >
                {tb.icon}
                {tb.label}
                {count > 0 && (
                  <span className={cn(
                    'ml-0.5 rounded-full px-1.5 py-0.5 text-[9px] font-black min-w-[18px] text-center',
                    tab === tb.key ? 'bg-background text-foreground' : 'bg-foreground/10 text-foreground/60'
                  )}>
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <SwipeableTabContent tabKeys={tabOrder} activeTab={tab} onTabChange={setTab} className="px-5">
        {/* ══════ ACTIVE TAB ══════ */}
        {tab === 'active' && (
          <>
            {liveJob && (
              <button
                onClick={() => navigate(`/customer/active-job/${liveJob.id}`)}
                className="relative w-full rounded-2xl bg-primary p-5 text-left text-primary-foreground mb-4 transition-transform active:scale-[0.98] overflow-hidden"
              >
                <div className="absolute top-5 right-5">
                  <span className="relative flex h-3 w-3">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary-foreground opacity-75" />
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-primary-foreground" />
                  </span>
                </div>
                <div className="flex items-center gap-2 mb-2">
                  <Play className="h-3.5 w-3.5 fill-primary-foreground" />
                  <p className="text-xs font-bold uppercase tracking-wider opacity-80">
                    {pt ? 'Serviço ao vivo' : 'Live Service'}
                  </p>
                </div>
                <p className="text-xl font-black tracking-tight pr-8">
                  {liveJob.packages ? (pt ? liveJob.packages.name_pt : liveJob.packages.name_en) : 'Booking'}
                </p>
                {liveJob.addresses && (
                  <div className="flex items-center gap-1.5 mt-2 text-sm opacity-80">
                    <MapPin className="h-3.5 w-3.5" />
                    <span className="truncate">{liveJob.addresses.street}, {liveJob.addresses.city}</span>
                  </div>
                )}
                <div className="flex items-center gap-4 mt-2 text-sm opacity-80">
                  <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" />{formatTime12h(liveJob.scheduled_time)}</span>
                  <span className="flex items-center gap-1"><Timer className="h-3.5 w-3.5" />{formatDuration(liveJob.total_time_minutes)}</span>
                </div>
                <div className="flex items-center justify-between mt-3">
                  <Badge className="bg-primary-foreground/20 text-primary-foreground border-0 text-[10px] font-bold">
                    {statusLabel(liveJob.status)}
                  </Badge>
                  <ArrowRight className="h-5 w-5 opacity-60" />
                </div>
              </button>
            )}
            {loading ? (
              <LoadingSkeleton />
            ) : activeBookings.length === 0 ? (
              <EmptyState
                icon={<Zap className="h-9 w-9 text-muted-foreground/40" />}
                title={pt ? 'Tudo calmo!' : 'All clear!'}
                subtitle={pt ? 'Não tem serviços ativos de momento' : 'No active services right now'}
                actionLabel={pt ? 'Agendar serviço' : 'Book a Service'}
                onAction={() => navigate('/customer/book')}
              />
            ) : (
              <div className="space-y-3">
                {activeBookings
                  .filter(b => b.id !== liveJob?.id)
                  .map(booking => (
                    <ActiveBookingCard
                      key={booking.id}
                      booking={booking}
                      language={language}
                      statusLabel={statusLabel}
                      formatDuration={formatDuration}
                      onClick={() => navigate(`/customer/active-job/${booking.id}`)}
                    />
                  ))}
              </div>
            )}
          </>
        )}

        {/* ══════ POSTED TAB ══════ */}
        {tab === 'posted' && (
          <>
            {loading ? (
              <LoadingSkeleton />
            ) : postedCount === 0 ? (
              <EmptyState
                icon={<Briefcase className="h-9 w-9 text-muted-foreground/40" />}
                title={pt ? 'Sem trabalhos publicados' : 'No posted jobs'}
                subtitle={pt ? 'Quando publicar um serviço, ele aparecerá aqui' : 'When you post a service, it will appear here'}
                actionLabel={pt ? 'Publicar serviço' : 'Post a Service'}
                onAction={() => navigate('/customer/book')}
              />
            ) : (
              <div className="space-y-3">
                {/* Recurring Groups — navigate to detail */}
                {recurringGroupEntries.map(([scheduleId, groupBookings]) => {
                  const first = groupBookings[0];
                  const last = groupBookings[groupBookings.length - 1];
                  const pkgName = first.packages ? (pt ? first.packages.name_pt : first.packages.name_en) : 'Booking';
                  const addr = first.addresses;
                  const totalPrice = groupBookings.reduce((sum, b) => sum + Number(b.total_price), 0);

                  return (
                    <button
                      key={`recurring_${scheduleId}`}
                      onClick={() => navigate(`/customer/booking/${first.id}`)}
                      className="w-full rounded-2xl border border-border bg-card p-4 text-left transition-all active:scale-[0.98]"
                    >
                      <div className="flex items-start justify-between mb-2">
                        <div className="min-w-0 flex-1">
                          <p className="text-base font-black text-foreground tracking-tight truncate">{pkgName}</p>
                          <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                            <Badge variant="secondary" className={cn('rounded-full text-[10px] font-bold px-2.5 py-0.5 border-0', statusConfig.posted.color)}>
                              <span className={cn('h-1.5 w-1.5 rounded-full mr-1', statusConfig.posted.dot)} />
                              {pt ? 'Publicado' : 'Posted'}
                            </Badge>
                            <Badge variant="secondary" className="rounded-full text-[9px] font-bold px-2 py-0.5 border-0 bg-primary/10 text-primary">
                              <Repeat className="h-2.5 w-2.5 mr-0.5" />
                              {pt ? 'Recorrente' : 'Recurring'}
                            </Badge>
                            <Badge variant="secondary" className="rounded-full text-[9px] font-bold px-2 py-0.5 border-0 bg-muted text-muted-foreground">
                              {groupBookings.length} {pt ? 'visitas' : 'visits'}
                            </Badge>
                          </div>
                        </div>
                        <div className="flex flex-col items-end shrink-0 ml-3">
                          <p className="text-lg font-black text-foreground">€{totalPrice.toFixed(2)}</p>
                          <p className="text-[10px] text-muted-foreground">total</p>
                          <ChevronRight className="h-4 w-4 text-muted-foreground/40 mt-0.5" />
                        </div>
                      </div>
                      <div className="flex items-center gap-4 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5 text-primary/60" />
                          {format(parseISO(first.scheduled_date), 'MMM d', { locale: pt ? ptLocale : undefined })}
                          {' → '}
                          {format(parseISO(last.scheduled_date), 'MMM d', { locale: pt ? ptLocale : undefined })}
                        </span>
                        <span className="flex items-center gap-1.5">
                          <Clock className="h-3.5 w-3.5 text-primary/60" />
                          {formatTime12h(first.scheduled_time)}
                        </span>
                      </div>
                      {addr && (
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-1.5">
                          <MapPin className="h-3.5 w-3.5 text-primary/60 shrink-0" />
                          <span className="truncate">{addr.label} — {addr.street}, {addr.city}</span>
                        </div>
                      )}
                    </button>
                  );
                })}

                {/* One-off Posted — navigate to detail */}
                {oneOffPosted.map(booking => {
                  const pkgName = booking.packages ? (pt ? booking.packages.name_pt : booking.packages.name_en) : 'Booking';
                  const addr = booking.addresses;
                  const cfg = statusConfig[booking.status] || statusConfig.posted;

                  return (
                    <button
                      key={booking.id}
                      onClick={() => navigate(`/customer/booking/${booking.id}`)}
                      className="w-full rounded-2xl border border-border bg-card p-4 text-left transition-all active:scale-[0.98]"
                    >
                      <div className="flex items-start justify-between mb-2">
                        <div className="min-w-0 flex-1">
                          <p className="text-base font-black text-foreground tracking-tight truncate">{pkgName}</p>
                          <Badge variant="secondary" className={cn('rounded-full text-[10px] font-bold px-2.5 py-0.5 border-0 mt-1', cfg.color)}>
                            <span className={cn('h-1.5 w-1.5 rounded-full mr-1', cfg.dot)} />
                            {booking.status === 'posted' ? (pt ? 'Publicado' : 'Posted') : (pt ? 'Com candidaturas' : 'Has applicants')}
                          </Badge>
                        </div>
                        <div className="flex flex-col items-end shrink-0 ml-3">
                          <p className="text-lg font-black text-foreground">€{Number(booking.total_price).toFixed(2)}</p>
                          <ChevronRight className="h-4 w-4 text-muted-foreground/40 mt-1" />
                        </div>
                      </div>
                      <div className="flex items-center gap-4 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5 text-primary/60" />
                          {format(parseISO(booking.scheduled_date), 'MMM d', { locale: pt ? ptLocale : undefined })}
                        </span>
                        <span className="flex items-center gap-1.5">
                          <Clock className="h-3.5 w-3.5 text-primary/60" />
                          {formatTime12h(booking.scheduled_time)}
                        </span>
                        <span className="flex items-center gap-1.5">
                          <Timer className="h-3.5 w-3.5 text-primary/60" />
                          {formatDuration(booking.total_time_minutes)}
                        </span>
                      </div>
                      {addr && (
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-1.5">
                          <MapPin className="h-3.5 w-3.5 text-primary/60 shrink-0" />
                          <span className="truncate">{addr.label} — {addr.street}, {addr.city}</span>
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </>
        )}

        {/* ══════ UPCOMING / HISTORY TAB ══════ */}
        {(tab === 'upcoming' || tab === 'history') && (
          <>
            {loading ? (
              <LoadingSkeleton />
            ) : filtered.length === 0 ? (
              <EmptyState
                icon={<Calendar className="h-9 w-9 text-muted-foreground/40" />}
                title={pt ? 'Sem reservas' : 'No bookings yet'}
                subtitle={
                  tab === 'upcoming'
                    ? (pt ? 'Agende um serviço e ele aparecerá aqui' : 'Schedule a service and it will appear here')
                    : (pt ? 'As suas reservas passadas aparecerão aqui' : 'Your past bookings will appear here')
                }
                actionLabel={tab === 'upcoming' ? t('book_now') : undefined}
                onAction={tab === 'upcoming' ? () => navigate('/customer/book') : undefined}
              />
            ) : (
              <div className="space-y-6">
                {sortedDates.map(dateKey => (
                  <div key={dateKey}>
                    <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-3">
                      {formatDateHeader(dateKey)}
                    </p>
                    <div className="space-y-2">
                      {grouped[dateKey].map(booking => (
                        <SmartBookingCard
                          key={booking.id}
                          booking={booking}
                          language={language}
                          statusLabel={statusLabel}
                          formatDuration={formatDuration}
                          onClick={() => navigate(`/customer/booking/${booking.id}`)}
                          providerInfo={booking.provider_id ? providerMap[booking.provider_id] : undefined}
                          isReviewed={booking.status === 'completed' ? reviewedIds.has(booking.id) : undefined}
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {/* ══════ SCHEDULES TAB ══════ */}
        {tab === 'schedules' && (
          <>
            {schedulesLoading ? (
              <LoadingSkeleton />
            ) : schedules.length === 0 ? (
              <EmptyState
                icon={<Repeat className="h-9 w-9 text-muted-foreground/40" />}
                title={pt ? 'Sem agendas recorrentes' : 'No recurring schedules'}
                subtitle={pt ? 'Crie uma reserva recorrente para ver aqui' : 'Create a recurring booking to see it here'}
                actionLabel={pt ? 'Agendar serviço' : 'Book a Service'}
                onAction={() => navigate('/customer/book')}
              />
            ) : (
              <div className="space-y-3">
                {schedules.map(s => {
                  const sb = scheduleStatusBadge(s.status);
                  const pkgName = s.packages ? (pt ? s.packages.name_pt : s.packages.name_en) : '';
                  return (
                    <button
                      key={s.id}
                      onClick={() => navigate(`/customer/schedule/${s.id}`)}
                      className="w-full rounded-2xl border border-border bg-card p-4 text-left transition-all active:scale-[0.98]"
                    >
                      <div className="flex items-start justify-between mb-2">
                        <div className="min-w-0 flex-1">
                          <p className="text-base font-black text-foreground tracking-tight truncate">{pkgName}</p>
                          <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                            <Badge variant="secondary" className={cn('rounded-full text-[10px] font-bold px-2.5 py-0.5 border-0', sb.color)}>
                              {sb.label}
                            </Badge>
                            <Badge variant="secondary" className="rounded-full text-[10px] font-bold px-2.5 py-0.5 border-0 bg-primary/10 text-primary">
                              <Repeat className="h-2.5 w-2.5 mr-0.5" />
                              {freqLabel(s.frequency)}
                            </Badge>
                            {s.discount_percent > 0 && (
                              <Badge variant="secondary" className="rounded-full text-[10px] font-bold px-2 py-0.5 border-0 bg-chart-2/15 text-chart-2">
                                -{s.discount_percent}%
                              </Badge>
                            )}
                          </div>
                        </div>
                        <div className="flex flex-col items-end shrink-0 ml-3">
                          <p className="text-lg font-black text-foreground">€{Number(s.total_price_per_visit).toFixed(2)}</p>
                          <ChevronRight className="h-4 w-4 text-muted-foreground/40 mt-1" />
                        </div>
                      </div>
                      <div className="flex items-center gap-4 text-xs text-muted-foreground mt-2">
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
                    </button>
                  );
                })}
              </div>
            )}
          </>
        )}
      </SwipeableTabContent>

      {/* Cancel schedule sheet */}
      <MobileAlertSheet
        open={cancelSheet.open}
        onOpenChange={(open) => setCancelSheet(prev => ({ ...prev, open }))}
        title={pt ? 'Cancelar agenda?' : 'Cancel schedule?'}
        description={pt ? 'Isto cancelará todas as futuras limpezas desta agenda.' : 'This will cancel all future cleanings from this schedule.'}
        actionLabel={pt ? 'Sim, cancelar' : 'Yes, cancel'}
        cancelLabel={pt ? 'Voltar' : 'Go back'}
        onAction={handleCancelSchedule}
        destructive
      />

      <PaymentConfirmSheet
        open={paymentFlow.isOpen}
        onOpenChange={(open) => { if (!open) cancelFlow(); }}
        amount={paymentFlow.amount}
        bookingId={paymentFlow.bookingId}
        onPaymentConfirmed={onPaymentDone}
      />

      <BottomNav />
    </div>
  );
};

export default CustomerBookings;
