import { useState, useEffect, useCallback } from 'react';
import type { BookingExtraItem } from '@/lib/booking-types';
import { useNavigate } from 'react-router-dom';
import {
  MobileSheet,
  MobileSheetContent,
  MobileSheetHeader,
  MobileSheetTitle,
  MobileSheetBody,
} from '@/components/ui/mobile-sheet';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import UserProfileCard from '@/components/UserProfileCard';
import JobStatusStepper from '@/components/JobStatusStepper';
import ExtraTimeApprovalSheet from '@/components/ExtraTimeApprovalSheet';
import PaymentConfirmSheet from '@/components/payment/PaymentConfirmSheet';
import RefundSheet from '@/components/payment/RefundSheet';
import ReviewSheet from '@/components/ReviewSheet';
import StarRating from '@/components/StarRating';
import ProviderProfileCard from '@/components/ProviderProfileCard';
import { useAcceptApplication } from '@/hooks/use-accept-application';
import { useLanguage } from '@/i18n/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { formatTime12h } from '@/lib/utils';
import {
  Calendar, Clock, MapPin, Package, FileText, Hash, Timer, User, Star,
  CheckCircle, XCircle, Loader2, Home, Building2, BedDouble, PawPrint,
  Navigation, Lock, CalendarClock, Repeat,
} from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { pt as ptLocale } from 'date-fns/locale';
import { cn } from '@/lib/utils';

interface BookingAddress {
  label: string;
  street: string;
  city: string;
  postal_code?: string;
  state_province?: string | null;
  country?: string | null;
  property_type?: string;
  num_bedrooms?: number;
  has_pets?: boolean;
  pet_type?: string | null;
  pet_caged?: boolean | null;
  instructions?: string | null;
  contact_name?: string | null;
  contact_phone?: string | null;
  is_self?: boolean;
}

interface BookingPackage {
  name_en: string;
  name_pt: string;
}

interface BookingData {
  id: string;
  status: string;
  scheduled_date: string;
  scheduled_time: string;
  total_price: number;
  total_time_minutes: number;
  notes: string | null;
  extras: BookingExtraItem[] | null;
  created_at: string;
  customer_id?: string;
  provider_id?: string | null;
  schedule_id?: string | null;
  addresses: BookingAddress | null;
  packages: BookingPackage | null;
}

interface RecurringScheduleInfo {
  id: string;
  frequency: string;
  preferred_day: number;
  preferred_time: string;
  start_date: string;
  end_date: string | null;
  status: string;
  discount_percent: number;
}

interface Applicant {
  id: string;
  provider_id: string;
  message: string | null;
  status: string;
  created_at: string;
  profile?: {
    first_name: string;
    last_name: string;
    avatar_url: string | null;
    bio: string | null;
    years_experience: number | null;
    transport: string | null;
    ok_with_pets: boolean;
  };
}

interface BookingDetailSheetProps {
  booking: BookingData | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onBookingUpdated?: () => void;
}

const statusConfig: Record<string, { color: string; label_en: string; label_pt: string }> = {
  posted: { color: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300', label_en: 'Posted', label_pt: 'Publicado' },
  applied: { color: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300', label_en: 'Applied', label_pt: 'Candidaturas' },
  accepted: { color: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300', label_en: 'Accepted', label_pt: 'Aceite' },
  on_the_way: { color: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300', label_en: 'On the Way', label_pt: 'A Caminho' },
  arrived: { color: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-300', label_en: 'Arrived', label_pt: 'Chegou' },
  job_started: { color: 'bg-violet-100 text-violet-800 dark:bg-violet-900/30 dark:text-violet-300', label_en: 'Job Started', label_pt: 'Trabalho Iniciado' },
  in_progress: { color: 'bg-violet-100 text-violet-800 dark:bg-violet-900/30 dark:text-violet-300', label_en: 'In Progress', label_pt: 'Em Progresso' },
  completed: { color: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300', label_en: 'Completed', label_pt: 'Concluído' },
  cancelled: { color: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300', label_en: 'Cancelled', label_pt: 'Cancelado' },
};

const BookingDetailSheet = ({ booking, open, onOpenChange, onBookingUpdated }: BookingDetailSheetProps) => {
  const { language } = useLanguage();
  const { user, role } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [applicants, setApplicants] = useState<Applicant[]>([]);
  const [loadingApplicants, setLoadingApplicants] = useState(false);
  const [rejecting, setRejecting] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [customerProfile, setCustomerProfile] = useState<{ first_name: string; last_name: string; avatar_url: string | null; phone: string | null } | null>(null);
  const [liveBooking, setLiveBooking] = useState(booking);
  const [extraTimeRequest, setExtraTimeRequest] = useState<any>(null);
  const [extraTimeSheetOpen, setExtraTimeSheetOpen] = useState(false);
  const [schedule, setSchedule] = useState<RecurringScheduleInfo | null>(null);
  const [refundSheetOpen, setRefundSheetOpen] = useState(false);
  const [reviewSheetOpen, setReviewSheetOpen] = useState(false);
  const [existingReview, setExistingReview] = useState<{ rating: number; comment: string | null } | null>(null);
  const [providerProfile, setProviderProfile] = useState<{ first_name: string; last_name: string; avatar_url: string | null } | null>(null);

  const {
    paymentFlow,
    startAcceptFlow,
    cancelFlow,
    handlePaymentConfirmed: onPaymentDone,
  } = useAcceptApplication(() => {
    onOpenChange(false);
    onBookingUpdated?.();
  });

  // Sync liveBooking with prop
  useEffect(() => { setLiveBooking(booking); }, [booking]);

  const currentBooking = liveBooking || booking;

  const isCustomerOwner = role === 'customer' && currentBooking?.customer_id === user?.id;
  const isProvider = role === 'provider';
  const showApplicants = isCustomerOwner && currentBooking && ['posted', 'applied'].includes(currentBooking.status);
  const isAcceptedOrPast = currentBooking ? ['accepted', 'on_the_way', 'arrived', 'job_started', 'in_progress', 'completed'].includes(currentBooking.status) : false;
  const showStepper = currentBooking && ['accepted', 'on_the_way', 'arrived', 'job_started', 'completed'].includes(currentBooking.status);

  // Realtime subscription for customer
  useEffect(() => {
    if (!open || !currentBooking?.id || !isCustomerOwner) return;
    const channel = supabase
      .channel(`booking-detail-${currentBooking.id}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'bookings', filter: `id=eq.${currentBooking.id}` },
        (payload) => { setLiveBooking(prev => prev ? { ...prev, ...payload.new } as any : prev); })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'extra_time_requests', filter: `booking_id=eq.${currentBooking.id}` },
        (payload) => {
          const req = payload.new as any;
          if (req.status === 'pending') {
            setExtraTimeRequest(req);
            setExtraTimeSheetOpen(true);
          }
        })
      .subscribe();

    // Check for existing pending requests
    supabase.from('extra_time_requests').select('*').eq('booking_id', currentBooking.id).eq('status', 'pending').order('created_at', { ascending: false }).limit(1)
      .then(({ data }) => {
        if (data?.[0]) { setExtraTimeRequest(data[0]); }
      });

    return () => { supabase.removeChannel(channel); };
  }, [open, currentBooking?.id, isCustomerOwner]);

  useEffect(() => {
    if (!open || !booking) {
      setCustomerProfile(null);
      return;
    }

    if (isProvider && booking.customer_id) {
      const fetchCustomerProfile = async () => {
        const { data } = await supabase
          .from('profiles')
          .select('first_name, last_name, avatar_url, phone')
          .eq('user_id', booking.customer_id!)
          .single();
        setCustomerProfile(data || null);
      };
      fetchCustomerProfile();
    }

    if (!showApplicants) {
      setApplicants([]);
      return;
    }

    const fetchApplicants = async () => {
      setLoadingApplicants(true);
      const { data } = await supabase
        .from('job_applications')
        .select('*')
        .eq('booking_id', booking.id)
        .order('created_at', { ascending: true });

      if (data && data.length > 0) {
        const providerIds = data.map(a => a.provider_id);
        const { data: profiles } = await supabase
          .from('profiles')
          .select('user_id, first_name, last_name, avatar_url, bio, years_experience, transport, ok_with_pets')
          .in('user_id', providerIds);

        const profileMap = new Map((profiles || []).map(p => [p.user_id, p]));
        const enriched = data.map(a => ({
          ...a,
          profile: profileMap.get(a.provider_id) || undefined,
        }));
        setApplicants(enriched);
      } else {
        setApplicants([]);
      }
      setLoadingApplicants(false);
    };
    fetchApplicants();
  }, [open, booking?.id, booking?.customer_id, showApplicants, isProvider]);

  // Fetch existing review + provider profile for completed bookings
  useEffect(() => {
    if (!open || !booking) {
      setExistingReview(null);
      setProviderProfile(null);
      return;
    }
    if (currentBooking?.status === 'completed') {
      supabase.from('reviews').select('rating, comment').eq('booking_id', booking.id).maybeSingle()
        .then(({ data }) => setExistingReview(data || null));
    }
    if (isCustomerOwner && currentBooking?.provider_id) {
      supabase.from('profiles').select('first_name, last_name, avatar_url').eq('user_id', currentBooking.provider_id).single()
        .then(({ data }) => setProviderProfile(data || null));
    }
  }, [open, booking?.id, currentBooking?.status, currentBooking?.provider_id, isCustomerOwner]);

  // Fetch recurring schedule
  useEffect(() => {
    if (!open || !booking?.schedule_id) {
      setSchedule(null);
      return;
    }
    const fetchSchedule = async () => {
      const { data } = await supabase
        .from('recurring_schedules')
        .select('id, frequency, preferred_day, preferred_time, start_date, end_date, status, discount_percent')
        .eq('id', booking.schedule_id!)
        .single();
      setSchedule(data);
    };
    fetchSchedule();
  }, [open, booking?.schedule_id]);

  if (!currentBooking) return null;

  const cfg = statusConfig[currentBooking.status] || statusConfig.posted;
  const pkgName = currentBooking.packages
    ? language === 'pt' ? currentBooking.packages.name_pt : currentBooking.packages.name_en
    : '';
  const addr = currentBooking.addresses;
  const extras = Array.isArray(currentBooking.extras) ? currentBooking.extras : [];

  const formatDuration = (mins: number) => {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return h > 0 ? `${h}h ${m > 0 ? `${m}m` : ''}` : `${m}m`;
  };

  const getBedroomLabel = (num: number) => {
    if (num === 0) return language === 'pt' ? 'Estúdio / T0' : 'Bachelor / Studio';
    return `${num} ${language === 'pt' ? 'quartos' : 'beds'}`;
  };

  const handleAccept = (applicationId: string, providerId: string) => {
    if (!currentBooking) return;
    startAcceptFlow({
      applicationId,
      providerId,
      bookingId: currentBooking.id,
      amount: Number(currentBooking.total_price),
    });
  };

  const handleReject = async (applicationId: string) => {
    setRejecting(applicationId);
    const { error } = await supabase
      .from('job_applications')
      .update({ status: 'rejected' })
      .eq('id', applicationId);

    if (error) {
      toast({ title: language === 'pt' ? 'Erro' : 'Error', description: error.message, variant: 'destructive' });
    } else {
      toast({ title: language === 'pt' ? 'Candidato rejeitado' : 'Applicant rejected' });
      setApplicants(prev => prev.filter(a => a.id !== applicationId));
    }
    setRejecting(null);
  };

  const handleCancel = async () => {
    if (!currentBooking) return;
    setCancelling(true);
    const { error } = await supabase
      .from('bookings')
      .update({ status: 'cancelled' })
      .eq('id', currentBooking.id);

    if (error) {
      toast({ title: language === 'pt' ? 'Erro' : 'Error', description: error.message, variant: 'destructive' });
    } else {
      toast({ title: language === 'pt' ? 'Reserva cancelada' : 'Booking cancelled' });
      onOpenChange(false);
      onBookingUpdated?.();
    }
    setCancelling(false);
  };

  return (
    <>
    <MobileSheet open={open} onOpenChange={onOpenChange}>
      <MobileSheetContent>
        <MobileSheetHeader>
          <div className="flex items-center justify-between">
            <MobileSheetTitle>
              {language === 'pt' ? 'Detalhes da Reserva' : 'Booking Details'}
            </MobileSheetTitle>
            <Badge variant="secondary" className={cn('rounded-full text-xs font-semibold px-3 py-1 border-0', cfg.color)}>
              {language === 'pt' ? cfg.label_pt : cfg.label_en}
            </Badge>
          </div>
        </MobileSheetHeader>

        <MobileSheetBody>
          {/* Status Stepper for active bookings */}
          {showStepper && (
            <div className="mb-5 rounded-2xl border border-border bg-card p-4">
              <JobStatusStepper currentStatus={currentBooking.status} />
            </div>
          )}

          {/* Price highlight */}
          <div className="mb-5 rounded-2xl bg-primary/5 p-4 text-center">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1">Total</p>
            <p className="text-3xl font-extrabold text-primary">€{Number(currentBooking.total_price).toFixed(2)}</p>
          </div>

          {/* Customer Profile for Provider */}
          {isProvider && customerProfile && (
            <SectionBlock label={language === 'pt' ? 'Cliente' : 'Customer'}>
              <UserProfileCard
                firstName={customerProfile.first_name}
                lastName={customerProfile.last_name}
                avatarUrl={customerProfile.avatar_url}
                phone={customerProfile.phone}
                isRevealed={isAcceptedOrPast}
              />
            </SectionBlock>
          )}

          {/* Property Section with Map */}
          {addr && (
            <SectionBlock label={language === 'pt' ? 'Propriedade' : 'Property'}>
              <div className="space-y-3">
                <AddressMap street={addr.street} city={addr.city} postalCode={addr.postal_code} />

                <DetailRow
                  icon={MapPin}
                  label={language === 'pt' ? 'Endereço' : 'Address'}
                  value={`${addr.street}, ${addr.city}${addr.postal_code ? `, ${addr.postal_code}` : ''}${addr.state_province ? `, ${addr.state_province}` : ''}${addr.country ? ` (${addr.country})` : ''}`}
                />

                {addr.property_type && (
                  <DetailRow
                    icon={addr.property_type === 'house' ? Home : Building2}
                    label={language === 'pt' ? 'Tipo' : 'Type'}
                    value={language === 'pt' ? (addr.property_type === 'house' ? 'Moradia' : 'Apartamento') : (addr.property_type === 'house' ? 'House' : 'Apartment')}
                  />
                )}

                {addr.num_bedrooms != null && (
                  <DetailRow icon={BedDouble} label={language === 'pt' ? 'Quartos' : 'Bedrooms'} value={getBedroomLabel(addr.num_bedrooms)} />
                )}

                {addr.has_pets && (
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-100 dark:bg-amber-900/30">
                      <PawPrint className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">
                        {language === 'pt' ? 'Animais' : 'Pets'}
                      </p>
                      <p className="text-sm font-medium text-amber-600 dark:text-amber-400">
                        {language === 'pt' ? 'Esta casa tem animais de estimação' : 'This home has pets'}
                        {addr.pet_type && ` — ${addr.pet_type}`}
                        {addr.pet_caged && (language === 'pt' ? ' (contido)' : ' (caged)')}
                      </p>
                    </div>
                  </div>
                )}

                {addr.is_self === false && addr.contact_name && (
                  <DetailRow icon={Navigation} label={language === 'pt' ? 'Contacto no local' : 'On-site Contact'} value={`${addr.contact_name}${addr.contact_phone ? ` · ${addr.contact_phone}` : ''}`} />
                )}

                {/* Instructions */}
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-muted">
                    {isAcceptedOrPast || isCustomerOwner ? <FileText className="h-4 w-4 text-primary" /> : <Lock className="h-4 w-4 text-muted-foreground/50" />}
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">
                      {language === 'pt' ? 'Instruções' : 'Instructions'}
                    </p>
                    {(isAcceptedOrPast || isCustomerOwner) && addr.instructions ? (
                      <p className="text-sm font-medium text-foreground">{addr.instructions}</p>
                    ) : (isAcceptedOrPast || isCustomerOwner) && !addr.instructions ? (
                      <p className="text-sm text-muted-foreground/50 italic">
                        {language === 'pt' ? 'Sem instruções' : 'No instructions'}
                      </p>
                    ) : (
                      <p className="text-sm text-muted-foreground/50 italic">
                        {language === 'pt' ? 'Visível após aceitação' : 'Visible after acceptance'}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </SectionBlock>
          )}

          {/* Booking Details */}
          <SectionBlock label={language === 'pt' ? 'Detalhes da Reserva' : 'Booking Details'}>
            <div className="space-y-3">
              {pkgName && <DetailRow icon={Package} label={language === 'pt' ? 'Pacote' : 'Package'} value={pkgName} />}
              <DetailRow
                icon={Calendar}
                label={language === 'pt' ? 'Data' : 'Date'}
                value={format(parseISO(currentBooking.scheduled_date), 'EEEE, MMM d, yyyy', { locale: language === 'pt' ? ptLocale : undefined })}
              />
              <DetailRow icon={Clock} label={language === 'pt' ? 'Hora' : 'Time'} value={formatTime12h(currentBooking.scheduled_time)} />
              <DetailRow icon={Timer} label={language === 'pt' ? 'Duração' : 'Duration'} value={formatDuration(currentBooking.total_time_minutes)} />

              {extras.length > 0 && (
                <div>
                  <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider mb-2 ml-11">Extras</p>
                  <div className="flex flex-wrap gap-2 ml-11">
                    {extras.map((extra: BookingExtraItem, i: number) => (
                      <Badge key={i} variant="outline" className="rounded-full text-xs font-medium px-3 py-1">
                        {typeof extra === 'string' ? extra : extra?.name || `Extra ${i + 1}`}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {currentBooking.notes && <DetailRow icon={FileText} label={language === 'pt' ? 'Notas' : 'Notes'} value={currentBooking.notes} />}
            </div>
          </SectionBlock>

          {/* Recurring Schedule */}
          {schedule && (
            <SectionBlock label={language === 'pt' ? 'Agendamento recorrente' : 'Recurring Schedule'}>
              <div className="rounded-xl border border-border bg-card p-4">
                <div className="flex items-center gap-3 mb-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
                    <Repeat className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-foreground capitalize">
                      {language === 'pt'
                        ? schedule.frequency === 'weekly' ? 'Semanal' : schedule.frequency === 'biweekly' ? 'Quinzenal' : 'Mensal'
                        : schedule.frequency}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][schedule.preferred_day]} · {formatTime12h(schedule.preferred_time)}
                    </p>
                  </div>
                </div>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">{language === 'pt' ? 'Período' : 'Period'}</span>
                    <span className="font-medium text-foreground">
                      {format(parseISO(schedule.start_date), 'MMM d, yyyy')}
                      {schedule.end_date ? ` → ${format(parseISO(schedule.end_date), 'MMM d, yyyy')}` : ` → ${language === 'pt' ? 'Sem fim' : 'Ongoing'}`}
                    </span>
                  </div>
                  {schedule.discount_percent > 0 && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">{language === 'pt' ? 'Desconto' : 'Discount'}</span>
                      <span className="font-medium text-emerald-600 dark:text-emerald-400">-{schedule.discount_percent}%</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">{language === 'pt' ? 'Estado' : 'Status'}</span>
                    <Badge variant="outline" className="rounded-full text-xs capitalize">{schedule.status}</Badge>
                  </div>
                </div>
              </div>
            </SectionBlock>
          )}

          {/* Applicants section for customer */}
          {showApplicants && (
            <SectionBlock label={language === 'pt' ? 'Candidatos' : 'Applicants'}>
              {loadingApplicants ? (
                <div className="flex justify-center py-4">
                  <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                </div>
              ) : applicants.length === 0 ? (
                <div className="rounded-xl bg-muted p-4 text-center">
                  <User className="h-6 w-6 mx-auto mb-1 text-muted-foreground/40" />
                  <p className="text-xs text-muted-foreground">
                    {language === 'pt' ? 'Aguardando candidatos...' : 'Waiting for applicants...'}
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {applicants.map(app => {
                    const p = app.profile;
                    const initials = p ? `${p.first_name[0] || ''}${p.last_name[0] || ''}`.toUpperCase() : '?';
                    return (
                      <div key={app.id} className="rounded-xl border border-border bg-card p-3">
                        <div className="flex items-center gap-3 mb-2">
                          <Avatar className="h-10 w-10">
                            <AvatarImage src={p?.avatar_url || ''} />
                            <AvatarFallback className="bg-primary/10 text-primary text-sm font-bold">{initials}</AvatarFallback>
                          </Avatar>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-foreground truncate">
                              {p ? `${p.first_name} ${p.last_name}` : 'Provider'}
                            </p>
                            <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                              {p?.years_experience != null && <span>{p.years_experience}+ {language === 'pt' ? 'anos' : 'yrs'}</span>}
                              {p?.transport && <span>· {p.transport}</span>}
                              {p?.ok_with_pets && (
                                <span className="inline-flex items-center gap-0.5">· <PawPrint className="h-3 w-3" strokeWidth={2.25} /></span>
                              )}
                            </div>
                          </div>
                        </div>
                        {app.message && (
                          <p className="text-xs text-muted-foreground mb-2 line-clamp-2">"{app.message}"</p>
                        )}
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            className="rounded-lg gap-1"
                            onClick={() => navigate(`/provider-profile/${app.provider_id}`)}
                          >
                            <User className="h-3.5 w-3.5" />
                            {language === 'pt' ? 'Perfil' : 'Profile'}
                          </Button>
                          {app.status === 'pending' && (
                            <>
                              <Button
                                size="sm"
                                variant="outline"
                                className="rounded-lg gap-1 text-destructive border-destructive/30 hover:bg-destructive/10"
                                disabled={rejecting !== null}
                                onClick={() => handleReject(app.id)}
                              >
                                {rejecting === app.id ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <XCircle className="h-3.5 w-3.5" />
                                )}
                                {language === 'pt' ? 'Rejeitar' : 'Reject'}
                              </Button>
                              <Button
                                size="sm"
                                className="flex-1 rounded-lg gap-1"
                                disabled={rejecting !== null}
                                onClick={() => handleAccept(app.id, app.provider_id)}
                              >
                                <CheckCircle className="h-3.5 w-3.5" />
                                {language === 'pt' ? 'Aceitar' : 'Accept'}
                              </Button>
                            </>
                          )}
                          {app.status === 'rejected' && (
                            <Badge variant="secondary" className="bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300">
                              {language === 'pt' ? 'Rejeitado' : 'Rejected'}
                            </Badge>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </SectionBlock>
          )}

          {/* Provider card + Review for completed bookings (customer view) */}
          {isCustomerOwner && currentBooking.status === 'completed' && currentBooking.provider_id && (
            <SectionBlock label={language === 'pt' ? 'Prestador' : 'Provider'}>
              {providerProfile && (
                <ProviderProfileCard
                  providerId={currentBooking.provider_id}
                  firstName={providerProfile.first_name}
                  lastName={providerProfile.last_name}
                  avatarUrl={providerProfile.avatar_url}
                  className="mb-3"
                />
              )}
              {existingReview ? (
                <div className="rounded-xl border border-border bg-card p-3">
                  <div className="flex items-center gap-2 mb-1">
                    <StarRating rating={existingReview.rating} size="sm" />
                    <span className="text-xs text-muted-foreground">{language === 'pt' ? 'Sua Avaliação' : 'Your Review'}</span>
                  </div>
                  {existingReview.comment && (
                    <p className="text-sm text-foreground/80">{existingReview.comment}</p>
                  )}
                </div>
              ) : (
                <Button
                  variant="outline"
                  className="w-full rounded-xl gap-2 h-12"
                  onClick={() => setReviewSheetOpen(true)}
                >
                  <Star className="h-4 w-4" />
                  {language === 'pt' ? 'Avaliar Prestador' : 'Rate Provider'}
                </Button>
              )}
            </SectionBlock>
          )}

          {/* Cancel button for customer on cancellable bookings */}
          {isCustomerOwner && ['posted', 'applied'].includes(currentBooking.status) && (
            <div className="mb-5">
              <Button
                variant="outline"
                className="w-full rounded-xl gap-2 text-destructive border-destructive/30 hover:bg-destructive/10 h-12"
                disabled={cancelling}
                onClick={handleCancel}
              >
                {cancelling ? <Loader2 className="h-4 w-4 animate-spin" /> : <XCircle className="h-4 w-4" />}
                {language === 'pt' ? 'Cancelar Reserva' : 'Cancel Booking'}
              </Button>
            </div>
          )}

          {/* Cancel + Refund for accepted bookings (already paid) */}
          {isCustomerOwner && currentBooking.status === 'accepted' && (
            <div className="mb-5">
              <Button
                variant="outline"
                className="w-full rounded-xl gap-2 text-destructive border-destructive/30 hover:bg-destructive/10 h-12"
                onClick={() => setRefundSheetOpen(true)}
              >
                <XCircle className="h-4 w-4" />
                {language === 'pt' ? 'Cancelar e Reembolsar' : 'Cancel & Refund'}
              </Button>
            </div>
          )}

          {/* Reference */}
          <SectionBlock label={language === 'pt' ? 'Referência' : 'Reference'}>
            <div className="space-y-3">
              <DetailRow icon={Hash} label={language === 'pt' ? 'Referência' : 'Booking ID'} value={currentBooking.id.slice(0, 8).toUpperCase()} muted />
              <DetailRow
                icon={CalendarClock}
                label={language === 'pt' ? 'Criado em' : 'Created'}
                value={format(parseISO(currentBooking.created_at), "MMM d, yyyy 'at' h:mm a", { locale: language === 'pt' ? ptLocale : undefined })}
                muted
              />
            </div>
          </SectionBlock>
        </MobileSheetBody>
      </MobileSheetContent>
    </MobileSheet>

    {/* Extra Time Approval Sheet for Customer */}
    <ExtraTimeApprovalSheet
      open={extraTimeSheetOpen}
      onOpenChange={setExtraTimeSheetOpen}
      request={extraTimeRequest}
    />
    {currentBooking && (
      <PaymentConfirmSheet
        open={paymentFlow.isOpen}
        onOpenChange={(open) => { if (!open) cancelFlow(); }}
        amount={paymentFlow.amount}
        bookingId={paymentFlow.bookingId}
        onPaymentConfirmed={onPaymentDone}
      />
    )}
    {currentBooking && (
      <RefundSheet
        open={refundSheetOpen}
        onOpenChange={setRefundSheetOpen}
        bookingId={currentBooking.id}
        amount={Number(currentBooking.total_price)}
        onRefunded={async () => {
          await handleCancel();
          onBookingUpdated?.();
        }}
      />
    )}
    {currentBooking && currentBooking.provider_id && (
      <ReviewSheet
        open={reviewSheetOpen}
        onOpenChange={setReviewSheetOpen}
        bookingId={currentBooking.id}
        providerId={currentBooking.provider_id}
        onReviewSubmitted={() => {
          supabase.from('reviews').select('rating, comment').eq('booking_id', currentBooking.id).maybeSingle()
            .then(({ data }) => setExistingReview(data || null));
        }}
      />
    )}
  </>
  );
};

/* ── Section wrapper ── */
const SectionBlock = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="mb-5">
    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">{label}</p>
    <Separator className="mb-3" />
    {children}
  </div>
);

/* ── Detail row ── */
const DetailRow = ({ icon: Icon, label, value, muted }: { icon: React.ElementType; label: string; value: string; muted?: boolean }) => (
  <div className="flex items-start gap-3">
    <div className={cn('mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl', muted ? 'bg-muted' : 'bg-primary/10')}>
      <Icon className={cn('h-4 w-4', muted ? 'text-muted-foreground' : 'text-primary')} />
    </div>
    <div className="min-w-0">
      <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">{label}</p>
      <p className={cn('text-sm font-medium', muted ? 'text-muted-foreground' : 'text-foreground')}>{value}</p>
    </div>
  </div>
);

/* ── Address Map ── */
const AddressMap = ({ street, city, postalCode }: { street: string; city: string; postalCode?: string }) => {
  const query = encodeURIComponent(`${street}, ${city}${postalCode ? ` ${postalCode}` : ''}`);
  const mapSrc = `https://www.google.com/maps?q=${query}&z=15&output=embed`;

  return (
    <div className="rounded-2xl overflow-hidden border border-border mb-1">
      <div className="relative w-full h-[180px] bg-muted">
        <iframe
          title="Map"
          width="100%"
          height="100%"
          style={{ border: 0 }}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          src={mapSrc}
        />
      </div>
    </div>
  );
};

export default BookingDetailSheet;
