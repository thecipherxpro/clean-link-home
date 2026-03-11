import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '@/i18n/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useRegisterRefresh } from '@/contexts/RefreshContext';
import PortalHeader from '@/components/PortalHeader';
import BottomNav from '@/components/BottomNav';
import StickyTabBar from '@/components/StickyTabBar';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { MobileAlertSheet } from '@/components/ui/mobile-alert-sheet';
import {
  MobileSheet, MobileSheetContent, MobileSheetHeader, MobileSheetTitle,
  MobileSheetDescription, MobileSheetBody, MobileSheetFooter,
} from '@/components/ui/mobile-sheet';
import {
  Calendar, Clock, MapPin, Timer, ChevronRight, Users, Briefcase,
  CheckCircle2, XCircle, Eye, Sparkles, Play, ArrowRight, Zap,
  Package, Repeat, Pause,
} from 'lucide-react';
import { format, parseISO, isAfter, isBefore, isToday } from 'date-fns';
import { pt as ptLocale } from 'date-fns/locale';
import { cn, formatTime12h } from '@/lib/utils';
import { useSwipeNavigation } from '@/hooks/use-swipe-navigation';
import { statusConfig, type BookingWithRelations } from '@/lib/booking-types';
import { toast } from 'sonner';
import PaymentConfirmSheet from '@/components/payment/PaymentConfirmSheet';
import { useAcceptApplication } from '@/hooks/use-accept-application';

const ACTIVE_STATUSES = ['accepted', 'on_the_way', 'arrived', 'job_started', 'in_progress'];

interface Applicant {
  id: string;
  message: string | null;
  status: string;
  created_at: string;
  provider_id: string;
  profile?: {
    first_name: string;
    last_name: string;
    avatar_url: string | null;
    years_experience: number | null;
    bio: string | null;
  };
}

type TabKey = 'active' | 'posted' | 'upcoming' | 'history' | 'schedules';
const tabOrder: TabKey[] = ['active', 'posted', 'upcoming', 'history', 'schedules'];

interface ScheduleWithRelations {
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
  packages?: { name_en: string; name_pt: string } | null;
  addresses?: { label: string; city: string; street: string } | null;
}

const CustomerBookings = () => {
  const { t, language } = useLanguage();
  const { user } = useAuth();
  const navigate = useNavigate();
  const pt = language === 'pt';

  const [bookings, setBookings] = useState<BookingWithRelations[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<TabKey>('active');

  // Schedules state
  const [schedules, setSchedules] = useState<ScheduleWithRelations[]>([]);
  const [schedulesLoading, setSchedulesLoading] = useState(true);
  const [selectedSchedule, setSelectedSchedule] = useState<ScheduleWithRelations | null>(null);
  const [cancelSheet, setCancelSheet] = useState<{ open: boolean; id: string }>({ open: false, id: '' });

  // Posted jobs state
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [applicants, setApplicants] = useState<Record<string, Applicant[]>>({});
  const [loadingApplicants, setLoadingApplicants] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [acceptSheet, setAcceptSheet] = useState<{ open: boolean; app: Applicant | null; bookingId: string }>({ open: false, app: null, bookingId: '' });
  const [rejectSheet, setRejectSheet] = useState<{ open: boolean; app: Applicant | null; bookingId: string }>({ open: false, app: null, bookingId: '' });

  // Shared acceptance + payment hook
  const {
    paymentFlow,
    startAcceptFlow,
    cancelFlow,
    handlePaymentConfirmed: onPaymentDone,
    rejectApplication,
  } = useAcceptApplication(() => {
    fetchBookings();
    setExpandedId(null);
  });

  const swipeHandlers = useSwipeNavigation({
    onSwipeLeft: () => {
      const idx = tabOrder.indexOf(tab);
      if (idx < tabOrder.length - 1) setTab(tabOrder[idx + 1]);
    },
    onSwipeRight: () => {
      const idx = tabOrder.indexOf(tab);
      if (idx > 0) setTab(tabOrder[idx - 1]);
    },
  });

  const fetchBookings = useCallback(async () => {
    if (!user) return;
    const { data } = await supabase
      .from('bookings')
      .select('*, addresses(label, street, city, postal_code, state_province, country, property_type, num_bedrooms, has_pets, pet_type, pet_caged, instructions, contact_name, contact_phone, is_self), packages(name_en, name_pt)')
      .eq('customer_id', user.id)
      .order('scheduled_date', { ascending: false });
    setBookings((data as BookingWithRelations[]) || []);
    setLoading(false);
  }, [user]);

  useEffect(() => { fetchBookings(); }, [fetchBookings]);

  // Fetch schedules
  const fetchSchedules = useCallback(async () => {
    if (!user) return;
    const { data } = await supabase
      .from('recurring_schedules')
      .select('*, packages(name_en, name_pt), addresses(label, city, street)')
      .eq('customer_id', user.id)
      .order('created_at', { ascending: false });
    setSchedules((data as ScheduleWithRelations[]) || []);
    setSchedulesLoading(false);
  }, [user]);

  useEffect(() => { fetchSchedules(); }, [fetchSchedules]);

  const refreshAll = useCallback(async () => {
    await Promise.all([fetchBookings(), fetchSchedules()]);
  }, [fetchBookings, fetchSchedules]);
  useRegisterRefresh(refreshAll);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // Categorize bookings
  const activeBookings = bookings.filter(b => ACTIVE_STATUSES.includes(b.status));
  const allPostedBookings = bookings.filter(b => ['posted', 'applied'].includes(b.status));
  
  // Split posted into one-off and recurring groups
  const oneOffPosted = allPostedBookings.filter(b => !b.schedule_id);
  const recurringGroups = useMemo(() => {
    const groups: Record<string, BookingWithRelations[]> = {};
    allPostedBookings.forEach(b => {
      if (b.schedule_id) {
        if (!groups[b.schedule_id]) groups[b.schedule_id] = [];
        groups[b.schedule_id].push(b);
      }
    });
    // Sort each group by date ascending
    Object.values(groups).forEach(arr => arr.sort((a, b) => a.scheduled_date.localeCompare(b.scheduled_date)));
    return groups;
  }, [allPostedBookings]);
  const recurringGroupEntries = Object.entries(recurringGroups);
  const postedCount = oneOffPosted.length + recurringGroupEntries.length;

  const upcomingAccepted = bookings.filter(b => b.status === 'accepted');
  const historyBookings = bookings.filter(b => ['completed', 'cancelled'].includes(b.status));

  const getFiltered = (): BookingWithRelations[] => {
    switch (tab) {
      case 'active': return activeBookings;
      case 'posted': return oneOffPosted; // recurring handled separately
      case 'upcoming': return upcomingAccepted;
      case 'history': return historyBookings;
      default: return [];
    }
  };

  const filtered = getFiltered();

  // Live job for hero
  const liveJob = activeBookings.find(b => ['on_the_way', 'arrived', 'job_started', 'in_progress'].includes(b.status)) || activeBookings[0];

  const tabs = [
    { key: 'active' as const, label: pt ? 'Ativos' : 'Active', icon: <Zap className="h-4 w-4" /> },
    { key: 'posted' as const, label: pt ? 'Publicados' : 'Posted', icon: <Briefcase className="h-4 w-4" /> },
    { key: 'upcoming' as const, label: pt ? 'Próximas' : 'Upcoming', icon: <Calendar className="h-4 w-4" /> },
    { key: 'history' as const, label: pt ? 'Histórico' : 'History', icon: <Clock className="h-4 w-4" /> },
    { key: 'schedules' as const, label: pt ? 'Agendas' : 'Schedules', icon: <Repeat className="h-4 w-4" /> },
  ];

  // Schedule helpers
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

  const toggleSchedulePause = async (id: string, current: string) => {
    const newStatus = current === 'active' ? 'paused' : 'active';
    await supabase.from('recurring_schedules').update({ status: newStatus }).eq('id', id);
    setSchedules(prev => prev.map(s => s.id === id ? { ...s, status: newStatus } : s));
    if (selectedSchedule?.id === id) setSelectedSchedule(prev => prev ? { ...prev, status: newStatus } : null);
    toast.success(pt ? 'Agenda atualizada' : 'Schedule updated');
  };

  const handleCancelSchedule = async () => {
    await supabase.from('recurring_schedules').update({ status: 'cancelled' }).eq('id', cancelSheet.id);
    setSchedules(prev => prev.map(s => s.id === cancelSheet.id ? { ...s, status: 'cancelled' } : s));
    if (selectedSchedule?.id === cancelSheet.id) setSelectedSchedule(prev => prev ? { ...prev, status: 'cancelled' } : null);
    toast.success(pt ? 'Agenda cancelada' : 'Schedule cancelled');
  };

  const dayLabel = (day: number) => {
    const days = pt
      ? ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']
      : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    return days[day] || '';
  };

  const statusLabel = (status: string) => {
    const key = `status_${status}` as any;
    return t(key) || status.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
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

  // Posted jobs applicant logic
  const fetchApplicants = async (bookingId: string) => {
    if (applicants[bookingId]) return;
    setLoadingApplicants(bookingId);
    const { data } = await supabase
      .from('job_applications')
      .select('id, message, status, created_at, provider_id')
      .eq('booking_id', bookingId)
      .order('created_at', { ascending: false });

    if (data && data.length > 0) {
      const providerIds = data.map(a => a.provider_id);
      const { data: profiles } = await supabase
        .from('profiles')
        .select('user_id, first_name, last_name, avatar_url, years_experience, bio')
        .in('user_id', providerIds);
      const profileMap = (profiles || []).reduce<Record<string, any>>((acc, p) => {
        acc[p.user_id] = p;
        return acc;
      }, {});
      setApplicants(prev => ({
        ...prev,
        [bookingId]: data.map(a => ({ ...a, profile: profileMap[a.provider_id] })),
      }));
    } else {
      setApplicants(prev => ({ ...prev, [bookingId]: [] }));
    }
    setLoadingApplicants(null);
  };

  const toggleExpand = (bookingId: string) => {
    if (expandedId === bookingId) {
      setExpandedId(null);
    } else {
      setExpandedId(bookingId);
      fetchApplicants(bookingId);
    }
  };

  const handleAcceptConfirm = useCallback(() => {
    const { app, bookingId } = acceptSheet;
    if (!app) return;
    // Close accept confirmation, open payment sheet
    setAcceptSheet(prev => ({ ...prev, open: false }));
    const booking = bookings.find(b => b.id === bookingId);
    const amount = booking ? Number(booking.total_price) : 0;
    setPaymentSheet({ open: true, app, bookingId, amount });
  }, [acceptSheet, bookings]);

  const handlePaymentConfirmed = useCallback(async () => {
    const { app, bookingId } = paymentSheet;
    if (!app) return;
    setActionLoading(app.id);
    try {
      await supabase.from('job_applications').update({ status: 'accepted' }).eq('id', app.id);
      await supabase.from('bookings').update({ provider_id: app.provider_id, status: 'accepted' }).eq('id', bookingId);
      await supabase.from('job_applications').update({ status: 'rejected' }).eq('booking_id', bookingId).neq('id', app.id).eq('status', 'pending');
      toast.success(pt ? 'Prestador aceite com sucesso!' : 'Provider accepted successfully!');
      fetchBookings();
      setExpandedId(null);
    } catch {
      toast.error(pt ? 'Erro ao aceitar candidatura' : 'Failed to accept application');
    } finally {
      setActionLoading(null);
      setPaymentSheet({ open: false, app: null, bookingId: '', amount: 0 });
    }
  }, [paymentSheet, pt, fetchBookings]);

  const handleReject = useCallback(async () => {
    const { app, bookingId } = rejectSheet;
    if (!app) return;
    setActionLoading(app.id);
    try {
      await supabase.from('job_applications').update({ status: 'rejected' }).eq('id', app.id);
      setApplicants(prev => ({
        ...prev,
        [bookingId]: (prev[bookingId] || []).map(a => a.id === app.id ? { ...a, status: 'rejected' } : a),
      }));
      toast.success(pt ? 'Candidatura rejeitada' : 'Application rejected');
    } catch {
      toast.error(pt ? 'Erro ao rejeitar' : 'Failed to reject');
    } finally {
      setActionLoading(null);
    }
  }, [rejectSheet, pt]);

  const applicantStatusBadge = (status: string) => {
    if (status === 'accepted') return { color: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300', label: pt ? 'Aceite' : 'Accepted' };
    if (status === 'rejected') return { color: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300', label: pt ? 'Rejeitado' : 'Rejected' };
    return { color: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300', label: pt ? 'Pendente' : 'Pending' };
  };

  // Group by date for history / upcoming
  const grouped = filtered.reduce<Record<string, BookingWithRelations[]>>((acc, b) => {
    const dateKey = b.scheduled_date;
    if (!acc[dateKey]) acc[dateKey] = [];
    acc[dateKey].push(b);
    return acc;
  }, {});
  const sortedDates = Object.keys(grouped).sort((a, b) => tab === 'upcoming' ? a.localeCompare(b) : b.localeCompare(a));

  const renderApplicantsList = (bookingId: string) => {
    const apps = applicants[bookingId] || [];
    if (loadingApplicants === bookingId) {
      return (
        <div className="space-y-3">
          {[1, 2].map(i => (
            <div key={i} className="flex items-center gap-3">
              <Skeleton className="h-10 w-10 rounded-full" />
              <div className="space-y-1.5 flex-1">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-3 w-20" />
              </div>
            </div>
          ))}
        </div>
      );
    }
    if (apps.length === 0) {
      return (
        <div className="py-4 text-center">
          <Users className="h-7 w-7 text-muted-foreground/30 mx-auto mb-1.5" />
          <p className="text-xs text-muted-foreground">{pt ? 'Nenhuma candidatura ainda' : 'No applications yet'}</p>
        </div>
      );
    }
    return (
      <div className="space-y-2">
        {apps.map(app => {
          const profile = app.profile;
          const initials = profile ? `${profile.first_name?.[0] || ''}${profile.last_name?.[0] || ''}`.toUpperCase() : '??';
          const statusBadge = applicantStatusBadge(app.status);
          const isPending = app.status === 'pending';
          const isLoading = actionLoading === app.id;
          return (
            <div key={app.id} className={cn('rounded-xl bg-card border border-border p-3 transition-opacity', isLoading && 'opacity-50 pointer-events-none')}>
              <div className="flex items-center gap-3">
                <Avatar className="h-11 w-11 border-2 border-border">
                  <AvatarImage src={profile?.avatar_url || ''} />
                  <AvatarFallback className="bg-muted text-muted-foreground text-sm font-bold">{initials}</AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-foreground truncate">
                    {profile ? `${profile.first_name} ${profile.last_name}` : (pt ? 'Prestador' : 'Provider')}
                  </p>
                  <div className="flex items-center gap-2 mt-0.5">
                    {profile?.years_experience != null && (
                      <span className="text-[11px] text-muted-foreground">
                        {profile.years_experience} {pt ? 'anos exp.' : 'yrs exp.'}
                      </span>
                    )}
                    <Badge variant="secondary" className={cn('rounded-full text-[9px] font-bold px-2 py-0 border-0', statusBadge.color)}>
                      {statusBadge.label}
                    </Badge>
                  </div>
                </div>
                {isPending ? (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={(e) => { e.stopPropagation(); setAcceptSheet({ open: true, app, bookingId }); }}
                      className="flex items-center justify-center h-9 w-9 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300 transition-all active:scale-90"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                    </button>
                    <button
                      onClick={(e) => { e.stopPropagation(); setRejectSheet({ open: true, app, bookingId }); }}
                      className="flex items-center justify-center h-9 w-9 rounded-full bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300 transition-all active:scale-90"
                    >
                      <XCircle className="h-4 w-4" />
                    </button>
                    <button
                      onClick={(e) => { e.stopPropagation(); navigate(`/provider-profile/${app.provider_id}`); }}
                      className="flex items-center justify-center h-9 w-9 rounded-full border border-border bg-card text-foreground transition-all active:scale-90"
                    >
                      <Eye className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={(e) => { e.stopPropagation(); navigate(`/provider-profile/${app.provider_id}`); }}
                    className="flex items-center gap-1 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-semibold text-foreground transition-all active:scale-95 shrink-0"
                  >
                    <Eye className="h-3 w-3" />
                    {pt ? 'Ver' : 'View'}
                  </button>
                )}
              </div>
              {app.message && (
                <p className="text-xs text-muted-foreground mt-2 pl-14 line-clamp-2 italic">"{app.message}"</p>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      <PortalHeader title={t('bookings')} />

      {/* Tab bar — scrollable pills */}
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
                  tab === tb.key
                    ? 'bg-foreground text-background'
                    : 'bg-muted text-muted-foreground'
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

      <div className="px-5" {...swipeHandlers}>
        {/* ══════ ACTIVE TAB ══════ */}
        {tab === 'active' && (
          <>
            {/* Live Job Hero */}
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
                  <span className="flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    {formatTime12h(liveJob.scheduled_time)}
                  </span>
                  <span className="flex items-center gap-1">
                    <Timer className="h-3.5 w-3.5" />
                    {formatDuration(liveJob.total_time_minutes)}
                  </span>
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
                {/* ── Recurring Groups ── */}
                {recurringGroupEntries.map(([scheduleId, groupBookings]) => {
                  const first = groupBookings[0];
                  const last = groupBookings[groupBookings.length - 1];
                  const pkgName = first.packages ? (pt ? first.packages.name_pt : first.packages.name_en) : 'Booking';
                  const addr = first.addresses;
                  const totalPrice = groupBookings.reduce((sum, b) => sum + Number(b.total_price), 0);
                  const isExpanded = expandedId === `recurring_${scheduleId}`;

                  return (
                    <div key={`recurring_${scheduleId}`} className="rounded-2xl border border-border bg-card overflow-hidden transition-all">
                      <button
                        onClick={() => {
                          const key = `recurring_${scheduleId}`;
                          setExpandedId(prev => prev === key ? null : key);
                        }}
                        className="w-full text-left p-4 transition-all active:bg-muted/50"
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
                            <p className="text-[10px] text-muted-foreground">{pt ? 'total' : 'total'}</p>
                            <ChevronRight className={cn('h-4 w-4 text-muted-foreground/40 transition-transform mt-0.5', isExpanded && 'rotate-90')} />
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

                      {/* Expanded: List all dates */}
                      {isExpanded && (
                        <div className="border-t border-border bg-muted/30 px-4 py-3">
                          <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-3">
                            {pt ? 'Datas agendadas' : 'Scheduled Dates'} ({groupBookings.length})
                          </p>
                          <div className="space-y-2">
                            {groupBookings.map(b => {
                              const bApps = applicants[b.id] || [];
                              const bExpanded = expandedId === b.id;
                              return (
                                <div key={b.id} className="rounded-xl border border-border bg-card overflow-hidden">
                                  <button
                                    onClick={(e) => { e.stopPropagation(); toggleExpand(b.id); }}
                                    className="w-full flex items-center justify-between p-3 text-left active:bg-muted/50"
                                  >
                                    <div className="flex items-center gap-3">
                                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10">
                                        <Calendar className="h-4 w-4 text-primary" />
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
                                      <Users className="h-3.5 w-3.5 text-primary" />
                                      <span className="text-xs font-bold text-primary">{bApps.length || '…'}</span>
                                      <ChevronRight className={cn('h-4 w-4 text-muted-foreground/40 transition-transform', bExpanded && 'rotate-90')} />
                                    </div>
                                  </button>
                                  {/* Per-date applicants */}
                                  {bExpanded && (
                                    <div className="border-t border-border bg-muted/20 px-3 py-2.5">
                                      {renderApplicantsList(b.id)}
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                          <button
                            onClick={() => navigate(`/customer/booking/${first.id}`)}
                            className="w-full mt-3 flex items-center justify-center gap-2 rounded-xl bg-primary/5 border border-primary/20 py-2.5 text-sm font-semibold text-primary transition-all active:scale-[0.98]"
                          >
                            {pt ? 'Ver detalhes completos' : 'View full details'}
                            <ChevronRight className="h-4 w-4" />
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}

                {/* ── One-off Posted Bookings ── */}
                {oneOffPosted.map(booking => {
                  const pkgName = booking.packages ? (pt ? booking.packages.name_pt : booking.packages.name_en) : 'Booking';
                  const addr = booking.addresses;
                  const cfg = statusConfig[booking.status] || statusConfig.posted;
                  const isExpanded = expandedId === booking.id;
                  const apps = applicants[booking.id] || [];
                  const pendingCount = apps.filter(a => a.status === 'pending').length;

                  return (
                    <div key={booking.id} className="rounded-2xl border border-border bg-card overflow-hidden transition-all">
                      <button
                        onClick={() => toggleExpand(booking.id)}
                        className="w-full text-left p-4 transition-all active:bg-muted/50"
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
                            <div className="flex items-center gap-1 mt-1">
                              <Users className="h-3.5 w-3.5 text-primary" />
                              <span className="text-xs font-bold text-primary">{applicants[booking.id]?.length ?? '…'}</span>
                              <ChevronRight className={cn('h-4 w-4 text-muted-foreground/40 transition-transform ml-1', isExpanded && 'rotate-90')} />
                            </div>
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

                      {/* Expanded applicants */}
                      {isExpanded && (
                        <div className="border-t border-border bg-muted/30">
                          <div className="px-4 py-3">
                            <div className="flex items-center justify-between mb-3">
                              <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                                {pt ? 'Candidaturas' : 'Applications'} ({apps.length})
                              </p>
                              {pendingCount > 0 && (
                                <Badge className="bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300 border-0 text-[10px] font-bold">
                                  {pendingCount} {pt ? 'pendentes' : 'pending'}
                                </Badge>
                              )}
                            </div>
                            {renderApplicantsList(booking.id)}
                            <button
                              onClick={() => navigate(`/customer/booking/${booking.id}`)}
                              className="w-full mt-3 flex items-center justify-center gap-2 rounded-xl bg-primary/5 border border-primary/20 py-2.5 text-sm font-semibold text-primary transition-all active:scale-[0.98]"
                            >
                              {pt ? 'Ver detalhes completos' : 'View full details'}
                              <ChevronRight className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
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
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>

        {/* ══════ SCHEDULES TAB ══════ */}
        {tab === 'schedules' && (
          <div className="px-5">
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
                      onClick={() => setSelectedSchedule(s)}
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
          </div>
        )}

      {/* Schedule Detail Bottom Sheet */}
      <MobileSheet open={!!selectedSchedule} onOpenChange={(open) => { if (!open) setSelectedSchedule(null); }}>
        <MobileSheetContent>
          <MobileSheetHeader>
            <MobileSheetTitle>
              {selectedSchedule?.packages ? (pt ? selectedSchedule.packages.name_pt : selectedSchedule.packages.name_en) : ''}
            </MobileSheetTitle>
            <MobileSheetDescription>
              {pt ? 'Detalhes da agenda recorrente' : 'Recurring schedule details'}
            </MobileSheetDescription>
          </MobileSheetHeader>
          {selectedSchedule && (
            <>
              <MobileSheetBody>
                <div className="space-y-4">
                  {/* Status & Frequency */}
                  <div className="flex items-center gap-2 flex-wrap">
                    {(() => { const sb = scheduleStatusBadge(selectedSchedule.status); return (
                      <Badge variant="secondary" className={cn('rounded-full text-xs font-bold px-3 py-1 border-0', sb.color)}>
                        {sb.label}
                      </Badge>
                    ); })()}
                    <Badge variant="secondary" className="rounded-full text-xs font-bold px-3 py-1 border-0 bg-primary/10 text-primary">
                      <Repeat className="h-3 w-3 mr-1" />
                      {freqLabel(selectedSchedule.frequency)}
                    </Badge>
                    {selectedSchedule.discount_percent > 0 && (
                      <Badge variant="secondary" className="rounded-full text-xs font-bold px-3 py-1 border-0 bg-chart-2/15 text-chart-2">
                        -{selectedSchedule.discount_percent}% {pt ? 'desconto' : 'discount'}
                      </Badge>
                    )}
                  </div>

                  {/* Price */}
                  <div className="rounded-xl bg-muted/50 p-4">
                    <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1">
                      {pt ? 'Preço por visita' : 'Price per visit'}
                    </p>
                    <p className="text-2xl font-black text-foreground">€{Number(selectedSchedule.total_price_per_visit).toFixed(2)}</p>
                  </div>

                  {/* Details */}
                  <div className="space-y-3">
                    <div className="flex items-center gap-3 text-sm">
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10">
                        <Calendar className="h-4 w-4 text-primary" />
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">{pt ? 'Dia preferido' : 'Preferred day'}</p>
                        <p className="font-bold text-foreground">{dayLabel(selectedSchedule.preferred_day)}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 text-sm">
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10">
                        <Clock className="h-4 w-4 text-primary" />
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">{pt ? 'Hora preferida' : 'Preferred time'}</p>
                        <p className="font-bold text-foreground">{formatTime12h(selectedSchedule.preferred_time)}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 text-sm">
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10">
                        <Calendar className="h-4 w-4 text-primary" />
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">{pt ? 'Início' : 'Start date'}</p>
                        <p className="font-bold text-foreground">
                          {format(parseISO(selectedSchedule.start_date), 'PPP', { locale: pt ? ptLocale : undefined })}
                        </p>
                      </div>
                    </div>
                    {selectedSchedule.end_date && (
                      <div className="flex items-center gap-3 text-sm">
                        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-muted">
                          <Calendar className="h-4 w-4 text-muted-foreground" />
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">{pt ? 'Fim' : 'End date'}</p>
                          <p className="font-bold text-foreground">
                            {format(parseISO(selectedSchedule.end_date), 'PPP', { locale: pt ? ptLocale : undefined })}
                          </p>
                        </div>
                      </div>
                    )}
                    {selectedSchedule.addresses && (
                      <div className="flex items-center gap-3 text-sm">
                        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10">
                          <MapPin className="h-4 w-4 text-primary" />
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">{pt ? 'Endereço' : 'Address'}</p>
                          <p className="font-bold text-foreground">{selectedSchedule.addresses.label}</p>
                          <p className="text-xs text-muted-foreground">{selectedSchedule.addresses.street}, {selectedSchedule.addresses.city}</p>
                        </div>
                      </div>
                    )}
                    {selectedSchedule.notes && (
                      <div className="rounded-xl border border-border p-3">
                        <p className="text-xs font-bold text-muted-foreground mb-1">{pt ? 'Notas' : 'Notes'}</p>
                        <p className="text-sm text-foreground">{selectedSchedule.notes}</p>
                      </div>
                    )}
                  </div>
                </div>
              </MobileSheetBody>
              {selectedSchedule.status !== 'cancelled' && (
                <MobileSheetFooter>
                  <button
                    onClick={() => toggleSchedulePause(selectedSchedule.id, selectedSchedule.status)}
                    className="w-full flex items-center justify-center gap-2 rounded-2xl border border-border py-3.5 text-sm font-bold text-foreground transition-all active:scale-95"
                  >
                    {selectedSchedule.status === 'active' ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                    {selectedSchedule.status === 'active' ? (pt ? 'Pausar agenda' : 'Pause schedule') : (pt ? 'Retomar agenda' : 'Resume schedule')}
                  </button>
                  <button
                    onClick={() => { setCancelSheet({ open: true, id: selectedSchedule.id }); setSelectedSchedule(null); }}
                    className="w-full flex items-center justify-center gap-2 rounded-2xl border border-destructive/30 py-3.5 text-sm font-bold text-destructive transition-all active:scale-95"
                  >
                    <XCircle className="h-4 w-4" />
                    {pt ? 'Cancelar agenda' : 'Cancel schedule'}
                  </button>
                </MobileSheetFooter>
              )}
            </>
          )}
        </MobileSheetContent>
      </MobileSheet>

      {/* Confirm sheets */}
      <MobileAlertSheet
        open={acceptSheet.open}
        onOpenChange={(open) => setAcceptSheet(prev => ({ ...prev, open }))}
        title={pt ? 'Aceitar prestador?' : 'Accept provider?'}
        description={acceptSheet.app?.profile ? (pt
          ? `${acceptSheet.app.profile.first_name} ${acceptSheet.app.profile.last_name} será atribuído(a) a este trabalho.`
          : `${acceptSheet.app.profile.first_name} ${acceptSheet.app.profile.last_name} will be assigned to this job.`) : ''}
        actionLabel={pt ? 'Sim, aceitar' : 'Yes, accept'}
        cancelLabel={pt ? 'Cancelar' : 'Cancel'}
        onAction={handleAcceptConfirm}
      />
      <MobileAlertSheet
        open={rejectSheet.open}
        onOpenChange={(open) => setRejectSheet(prev => ({ ...prev, open }))}
        title={pt ? 'Rejeitar candidatura?' : 'Reject application?'}
        description={rejectSheet.app?.profile ? (pt
          ? `Tem a certeza que deseja rejeitar ${rejectSheet.app.profile.first_name}?`
          : `Are you sure you want to reject ${rejectSheet.app.profile.first_name}?`) : ''}
        actionLabel={pt ? 'Sim, rejeitar' : 'Yes, reject'}
        cancelLabel={pt ? 'Cancelar' : 'Cancel'}
        onAction={handleReject}
        destructive
      />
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
        open={paymentSheet.open}
        onOpenChange={(open) => {
          if (!open) setPaymentSheet({ open: false, app: null, bookingId: '', amount: 0 });
        }}
        amount={paymentSheet.amount}
        bookingId={paymentSheet.bookingId}
        onPaymentConfirmed={handlePaymentConfirmed}
      />

      <BottomNav />
    </div>
  );
};

/* ── Active Booking Card ── */
const ActiveBookingCard = ({
  booking, language, statusLabel, formatDuration, onClick,
}: {
  booking: BookingWithRelations; language: string; statusLabel: (s: string) => string;
  formatDuration: (m: number) => string; onClick: () => void;
}) => {
  const pt = language === 'pt';
  const pkgName = booking.packages ? (pt ? booking.packages.name_pt : booking.packages.name_en) : 'Booking';
  const cfg = statusConfig[booking.status] || statusConfig.accepted;
  const stepIndex = ACTIVE_STATUSES.indexOf(booking.status);

  return (
    <button onClick={onClick} className="w-full rounded-2xl border border-border bg-card text-left transition-all active:scale-[0.98] overflow-hidden">
      <div className="h-1 bg-muted w-full">
        <div className="h-full bg-primary transition-all duration-500" style={{ width: `${Math.max(10, ((stepIndex + 1) / ACTIVE_STATUSES.length) * 100)}%` }} />
      </div>
      <div className="p-4">
        <div className="flex items-start justify-between mb-2">
          <div className="min-w-0 flex-1">
            <p className="text-base font-black text-foreground tracking-tight truncate">{pkgName}</p>
            <Badge variant="secondary" className={cn('rounded-full text-[10px] font-bold px-2.5 py-0.5 border-0 mt-1', cfg.color)}>
              <span className={cn('h-1.5 w-1.5 rounded-full mr-1', cfg.dot)} />
              {statusLabel(booking.status)}
            </Badge>
            {booking.schedule_id && (
              <Badge variant="secondary" className="rounded-full text-[9px] font-bold px-2 py-0.5 border-0 ml-1 bg-primary/10 text-primary">
                <Repeat className="h-2.5 w-2.5 mr-0.5" />
                {pt ? 'Recorrente' : 'Recurring'}
              </Badge>
            )}
          </div>
          <div className="flex flex-col items-end shrink-0 ml-3">
            <p className="text-lg font-black text-foreground">€{Number(booking.total_price).toFixed(2)}</p>
            <ChevronRight className="h-4 w-4 text-muted-foreground/40 mt-1" />
          </div>
        </div>
        <Separator className="my-3" />
        <div className="flex items-center gap-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5"><Clock className="h-3.5 w-3.5 text-primary/60" />{formatTime12h(booking.scheduled_time)}</span>
          <span className="flex items-center gap-1.5"><Timer className="h-3.5 w-3.5 text-primary/60" />{formatDuration(booking.total_time_minutes)}</span>
          <span className="flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 text-primary/60" />
            {format(parseISO(booking.scheduled_date), 'MMM d', { locale: pt ? ptLocale : undefined })}
          </span>
        </div>
      </div>
    </button>
  );
};

/* ── Smart Booking Card (Upcoming / History) ── */
const SmartBookingCard = ({
  booking, language, statusLabel, formatDuration, onClick,
}: {
  booking: BookingWithRelations; language: string; statusLabel: (s: string) => string;
  formatDuration: (m: number) => string; onClick: () => void;
}) => {
  const pt = language === 'pt';
  const pkgName = booking.packages ? (pt ? booking.packages.name_pt : booking.packages.name_en) : 'Booking';
  const addr = booking.addresses;
  const cfg = statusConfig[booking.status] || statusConfig.posted;
  const extras = Array.isArray(booking.extras) ? booking.extras : [];

  return (
    <button onClick={onClick} className="w-full rounded-2xl border border-border bg-card text-left transition-all active:scale-[0.98] overflow-hidden">
      <div className="p-4">
        <div className="flex items-start justify-between mb-2">
          <div className="min-w-0 flex-1">
            <p className="text-base font-black text-foreground tracking-tight truncate">{pkgName}</p>
            <div className="flex items-center gap-1.5 mt-1 flex-wrap">
              <Badge variant="secondary" className={cn('rounded-full text-[10px] font-bold px-2.5 py-0.5 border-0', cfg.color)}>
                <span className={cn('h-1.5 w-1.5 rounded-full mr-1', cfg.dot)} />
                {statusLabel(booking.status)}
              </Badge>
              {booking.schedule_id && (
                <Badge variant="secondary" className="rounded-full text-[9px] font-bold px-2 py-0.5 border-0 bg-primary/10 text-primary">
                  <Repeat className="h-2.5 w-2.5 mr-0.5" />
                  {pt ? 'Recorrente' : 'Recurring'}
                </Badge>
              )}
            </div>
          </div>
          <div className="flex flex-col items-end shrink-0 ml-3">
            <p className="text-lg font-black text-foreground">€{Number(booking.total_price).toFixed(2)}</p>
            <ChevronRight className="h-4 w-4 text-muted-foreground/40 mt-1" />
          </div>
        </div>
        <Separator className="my-3" />
        <div className="flex items-center gap-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5"><Clock className="h-3.5 w-3.5 text-primary/60" />{formatTime12h(booking.scheduled_time)}</span>
          <span className="flex items-center gap-1.5"><Timer className="h-3.5 w-3.5 text-primary/60" />{formatDuration(booking.total_time_minutes)}</span>
          {addr && (
            <span className="flex items-center gap-1.5 truncate">
              <MapPin className="h-3.5 w-3.5 text-primary/60 shrink-0" />
              <span className="truncate">{addr.label}</span>
            </span>
          )}
        </div>
        {extras.length > 0 && (
          <div className="flex items-center gap-1.5 mt-2.5">
            <Package className="h-3 w-3 text-primary/50" />
            <span className="text-[11px] font-semibold text-primary/70">+{extras.length} extras</span>
          </div>
        )}
      </div>
    </button>
  );
};

/* ── Loading Skeleton ── */
const LoadingSkeleton = () => (
  <div className="space-y-3">
    {[1, 2, 3].map(i => (
      <div key={i} className="rounded-2xl border border-border bg-card p-4 space-y-3">
        <Skeleton className="h-5 w-3/4" />
        <Skeleton className="h-4 w-1/2" />
        <Skeleton className="h-4 w-1/3" />
      </div>
    ))}
  </div>
);

/* ── Empty State ── */
const EmptyState = ({
  icon, title, subtitle, actionLabel, onAction,
}: {
  icon: React.ReactNode; title: string; subtitle: string;
  actionLabel?: string; onAction?: () => void;
}) => (
  <div className="flex flex-col items-center justify-center py-16">
    <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-muted mb-4">{icon}</div>
    <p className="text-lg font-black text-foreground mb-1 tracking-tight">{title}</p>
    <p className="text-sm text-muted-foreground mb-6 text-center max-w-[260px] leading-relaxed">{subtitle}</p>
    {actionLabel && onAction && (
      <button
        onClick={onAction}
        className="inline-flex items-center gap-2 rounded-2xl bg-primary px-6 py-3.5 text-sm font-bold text-primary-foreground shadow-sm transition-all active:scale-95"
      >
        <Sparkles className="h-4 w-4" />
        {actionLabel}
      </button>
    )}
  </div>
);

export default CustomerBookings;
