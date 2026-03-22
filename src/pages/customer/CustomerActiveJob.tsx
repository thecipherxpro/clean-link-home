import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useLanguage } from '@/i18n/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useProviderRating } from '@/hooks/use-provider-rating';
import PortalHeader from '@/components/PortalHeader';
import JobStatusStepper from '@/components/JobStatusStepper';
import StickyTabBar from '@/components/StickyTabBar';
import SwipeableTabContent from '@/components/SwipeableTabContent';
import ExtraTimeApprovalSheet from '@/components/ExtraTimeApprovalSheet';
import ReceiptSheet from '@/components/ReceiptSheet';
import ReviewSheet from '@/components/ReviewSheet';
import StarRating from '@/components/StarRating';
import UserAvatar from '@/components/UserAvatar';
import { MobileAlertSheet } from '@/components/ui/mobile-alert-sheet';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Phone, Clock, MapPin, Timer, AlertCircle,
  Home, LayoutGrid, Calendar, Play, CheckCircle, MessageCircle,
  PawPrint, StickyNote, BedDouble, Building2, FileText,
  Sparkles, SprayCan, Shirt, CookingPot, Trash2, Wind, Droplets,
  Star, XCircle, Receipt,
} from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { pt as ptLocale } from 'date-fns/locale';
import { cn, formatTime12h } from '@/lib/utils';
import iconChat from '@/assets/icon-chat.svg';
import iconCall from '@/assets/icon-call.svg';

interface BookingFull {
  id: string;
  status: string;
  scheduled_date: string;
  scheduled_time: string;
  total_price: number;
  total_time_minutes: number;
  extra_time_minutes: number;
  job_started_at: string | null;
  completion_photo_url: string | null;
  notes: string | null;
  extras: any;
  provider_id: string | null;
  created_at: string;
  updated_at: string;
  addresses: {
    label: string; street: string; city: string; postal_code?: string;
    state_province?: string | null; country?: string | null;
    contact_name?: string | null; contact_phone?: string | null; is_self?: boolean;
    num_bedrooms?: number; property_type?: string;
    has_pets?: boolean; pet_type?: string | null; pet_caged?: boolean | null;
    instructions?: string | null;
  } | null;
  packages: { name_en: string; name_pt: string; base_time_minutes: number; base_price?: number } | null;
}

const CustomerActiveJob = () => {
  const { bookingId } = useParams<{ bookingId: string }>();
  const { language } = useLanguage();
  const { user, profile } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const pt = language === 'pt';

  const [booking, setBooking] = useState<BookingFull | null>(null);
  const [loading, setLoading] = useState(true);
  const [providerProfile, setProviderProfile] = useState<{
    first_name: string; last_name: string; avatar_url: string | null; phone: string | null;
  } | null>(null);
  const [pendingRequest, setPendingRequest] = useState<any>(null);
  const [extraTimeSheetOpen, setExtraTimeSheetOpen] = useState(false);
  const [receiptOpen, setReceiptOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('details');
  const [statusTimestamps, setStatusTimestamps] = useState<Record<string, string>>({});

  // Fix #7: Review sheet state
  const [reviewSheetOpen, setReviewSheetOpen] = useState(false);
  const [hasReviewed, setHasReviewed] = useState(false);

  // Fix #6: Cancel booking state
  const [cancelSheetOpen, setCancelSheetOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  // Timer state
  const [remaining, setRemaining] = useState<number | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval>>();

  // Fix #2: Real provider rating
  const { avgRating, reviewCount } = useProviderRating(booking?.provider_id || undefined);

  const fetchBooking = useCallback(async () => {
    if (!bookingId) return;
    const { data } = await supabase
      .from('bookings')
      .select('*, addresses(label, street, city, postal_code, state_province, country, contact_name, contact_phone, is_self, num_bedrooms, property_type, has_pets, pet_type, pet_caged, instructions), packages(name_en, name_pt, base_time_minutes, base_price)')
      .eq('id', bookingId)
      .single();
    if (data) setBooking(data as any);
    setLoading(false);
  }, [bookingId]);

  useEffect(() => { fetchBooking(); }, [fetchBooking]);

  // Check if user already reviewed this booking
  useEffect(() => {
    if (!bookingId || !user) return;
    supabase.from('reviews').select('id').eq('booking_id', bookingId).eq('customer_id', user.id).maybeSingle()
      .then(({ data }) => { if (data) setHasReviewed(true); });
  }, [bookingId, user]);

  // Fetch provider profile
  useEffect(() => {
    if (!booking?.provider_id) return;
    supabase.from('profiles').select('first_name, last_name, avatar_url, phone').eq('user_id', booking.provider_id).single()
      .then(({ data }) => setProviderProfile(data || null));
  }, [booking?.provider_id]);

  // Build status timestamps from booking data
  useEffect(() => {
    if (!booking) return;
    const ts: Record<string, string> = {};
    if (booking.status === 'accepted' || booking.created_at) {
      ts['accepted'] = booking.created_at;
    }
    if (booking.job_started_at) {
      ts['job_started'] = booking.job_started_at;
    }
    if (booking.status && booking.updated_at) {
      ts[booking.status] = booking.updated_at;
    }
    setStatusTimestamps(prev => ({ ...prev, ...ts }));
  }, [booking?.status, booking?.created_at, booking?.job_started_at, booking?.updated_at]);

  // Realtime subscription
  useEffect(() => {
    if (!bookingId) return;
    const channel = supabase
      .channel(`customer-active-${bookingId}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'bookings', filter: `id=eq.${bookingId}` },
        (payload) => {
          const newData = payload.new as any;
          setBooking(prev => prev ? { ...prev, ...newData } as any : prev);
          if (newData.status) {
            setStatusTimestamps(prev => ({ ...prev, [newData.status]: new Date().toISOString() }));
            // Fix #7: Auto-open review when completed
            if (newData.status === 'completed') {
              setTimeout(() => setReviewSheetOpen(true), 1500);
            }
          }
        })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'extra_time_requests', filter: `booking_id=eq.${bookingId}` },
        () => { checkPendingRequests(); })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'extra_time_requests', filter: `booking_id=eq.${bookingId}` },
        () => { checkPendingRequests(); })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [bookingId]);

  const checkPendingRequests = async () => {
    if (!bookingId) return;
    const { data } = await supabase
      .from('extra_time_requests')
      .select('*')
      .eq('booking_id', bookingId)
      .eq('status', 'pending')
      .order('created_at', { ascending: false })
      .limit(1);
    const req = data?.[0] || null;
    setPendingRequest(req);
    if (req) setExtraTimeSheetOpen(true);
  };

  useEffect(() => { if (bookingId) checkPendingRequests(); }, [bookingId]);

  // Timer logic
  useEffect(() => {
    if (!booking?.job_started_at || booking.status !== 'job_started') {
      setRemaining(null);
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }
    const totalMs = (booking.total_time_minutes + booking.extra_time_minutes) * 60 * 1000;
    const startedAt = new Date(booking.job_started_at).getTime();
    const tick = () => {
      const elapsed = Date.now() - startedAt;
      const left = totalMs - elapsed;
      setRemaining(Math.max(0, left));
      if (left <= 0 && timerRef.current) clearInterval(timerRef.current);
    };
    tick();
    timerRef.current = setInterval(tick, 1000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [booking?.job_started_at, booking?.total_time_minutes, booking?.extra_time_minutes, booking?.status]);

  // Fix #6: Cancel booking handler
  const handleCancelBooking = async () => {
    if (!bookingId) return;
    setCancelling(true);
    try {
      await supabase.from('bookings').update({ status: 'cancelled' }).eq('id', bookingId);
      // Reject all pending applications
      await supabase.from('job_applications').update({ status: 'rejected' }).eq('booking_id', bookingId).eq('status', 'pending');
      // Trigger refund if paid
      await supabase.functions.invoke('process-refund', { body: { bookingId } });
      toast({ title: pt ? 'Reserva cancelada' : 'Booking cancelled' });
      navigate('/customer/bookings');
    } catch {
      toast({ title: pt ? 'Erro ao cancelar' : 'Failed to cancel', variant: 'destructive' });
    } finally {
      setCancelling(false);
      setCancelSheetOpen(false);
    }
  };

  const formatTimer = (ms: number) => {
    const totalSec = Math.floor(ms / 1000);
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    return `${h > 0 ? `${h}:` : ''}${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const formatDuration = (mins: number) => {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return h > 0 ? `${h}h${m > 0 ? ` ${m}m` : ''}` : `${m}m`;
  };

  const statusLabel = (status: string) => {
    const map: Record<string, { en: string; pt: string }> = {
      accepted: { en: 'Accepted', pt: 'Aceite' },
      on_the_way: { en: 'On the Way', pt: 'A caminho' },
      arrived: { en: 'Arrived', pt: 'Chegou' },
      job_started: { en: 'In Progress', pt: 'Em progresso' },
      in_progress: { en: 'In Progress', pt: 'Em progresso' },
      completed: { en: 'Completed', pt: 'Concluído' },
    };
    return map[status]?.[pt ? 'pt' : 'en'] || status;
  };

  const getEstimatedEndTime = () => {
    if (!booking) return null;
    const [h, m] = booking.scheduled_time.split(':').map(Number);
    const totalMins = booking.total_time_minutes + booking.extra_time_minutes;
    const endDate = new Date(2000, 0, 1, h, m + totalMins);
    const hours = endDate.getHours();
    const mins = endDate.getMinutes();
    const ampm = hours >= 12 ? 'PM' : 'AM';
    const h12 = hours % 12 || 12;
    return `${h12}:${String(mins).padStart(2, '0')} ${ampm}`;
  };

  const tabs = [
    { key: 'details', label: pt ? 'Detalhes' : 'Details', icon: <Home className="h-5 w-5" /> },
    { key: 'service', label: pt ? 'Serviço' : 'Service', icon: <LayoutGrid className="h-5 w-5" /> },
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <PortalHeader title={pt ? 'Serviço Ativo' : 'Active Booking'} showBack />
        <div className="p-5 space-y-4">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-40 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="min-h-screen bg-background">
        <PortalHeader title={pt ? 'Serviço Ativo' : 'Active Booking'} showBack />
        <div className="flex flex-col items-center justify-center py-20">
          <AlertCircle className="h-12 w-12 text-muted-foreground/40 mb-3" />
          <p className="text-muted-foreground">{pt ? 'Reserva não encontrada' : 'Booking not found'}</p>
        </div>
      </div>
    );
  }

  const addr = booking.addresses;

  return (
    <div className="min-h-[100dvh] bg-background pb-[calc(6rem+env(safe-area-inset-bottom,0px))]">
      <PortalHeader title={pt ? 'Serviço Ativo' : 'Active Booking'} showBack />

      {/* Sticky Tab Bar */}
      <StickyTabBar tabs={tabs} activeTab={activeTab} onTabChange={setActiveTab} />

      <SwipeableTabContent tabKeys={['details', 'service']} activeTab={activeTab} onTabChange={setActiveTab}>
      {/* Details Tab */}
      {activeTab === 'details' && (
        <div className="px-5 pt-5 space-y-0">

          {/* Live Status Banner */}
          {booking.status !== 'completed' && (
            <div className="mb-5">
              <div className="flex items-center gap-2 mb-1">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-success opacity-75" />
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-success" />
                </span>
                <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  {pt ? 'Ao Vivo' : 'Live'}
                </p>
              </div>
              <p className="text-2xl font-black tracking-tight text-foreground">
                {statusLabel(booking.status)}
              </p>
            </div>
          )}

          {/* Timer (when job_started) */}
          {booking.status === 'job_started' && remaining !== null && (
            <>
              <div className="py-5 text-center">
                <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">
                  {pt ? 'Tempo Restante' : 'Time Remaining'}
                </p>
                <p className={cn(
                  'text-5xl font-black tabular-nums tracking-tight',
                  remaining <= 0 ? 'text-destructive animate-pulse' :
                  remaining <= 5 * 60 * 1000 ? 'text-warning' : 'text-foreground'
                )}>
                  {formatTimer(remaining)}
                </p>
                {pendingRequest && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setExtraTimeSheetOpen(true)}
                    className="mt-3 text-xs font-bold"
                  >
                    <Clock className="h-3.5 w-3.5 mr-1.5 text-warning" />
                    {pt ? 'Pedido de Tempo Extra' : 'Extra Time Request'}
                  </Button>
                )}
              </div>
              <Separator />
            </>
          )}

          {/* Completed State — Fix #10: price summary + Fix #7: review button */}
          {booking.status === 'completed' && (
            <>
              <div className="py-5 text-center">
                <CheckCircle className="h-10 w-10 text-success mx-auto mb-2" />
                <p className="text-lg font-black text-foreground">
                  {pt ? 'Serviço Concluído!' : 'Service Completed!'}
                </p>
                {/* Fix #10: Price summary */}
                <div className="mt-3 rounded-xl bg-muted/50 p-3 inline-block">
                  <p className="text-2xl font-black text-foreground">€{Number(booking.total_price).toFixed(2)}</p>
                  {booking.packages && (
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {pt ? booking.packages.name_pt : booking.packages.name_en} · {formatDuration(booking.total_time_minutes + booking.extra_time_minutes)}
                    </p>
                  )}
                </div>
                {booking.completion_photo_url && (
                  <div className="mt-3 rounded-xl overflow-hidden">
                    <img src={booking.completion_photo_url} alt="Completion" className="w-full h-48 object-cover" />
                  </div>
                )}
                {/* Fix #7: Rate Provider button */}
                {!hasReviewed && booking.provider_id && (
                  <Button
                    onClick={() => setReviewSheetOpen(true)}
                    className="mt-4 w-full rounded-xl gap-2 h-12"
                  >
                    <Star className="h-4 w-4" />
                    {pt ? 'Avaliar Prestador' : 'Rate Provider'}
                  </Button>
                )}
              </div>
              <Separator />
            </>
          )}

          {/* Provider Section — Fix #2: Real rating */}
          {providerProfile && (
            <>
              <div className="pt-5 pb-5">
                <div className="flex items-center">
                  <UserAvatar
                    firstName={providerProfile.first_name}
                    lastName={providerProfile.last_name}
                    avatarUrl={providerProfile.avatar_url}
                    size="md"
                    className="h-14 w-14 text-lg"
                  />
                  <div className="flex-1 min-w-0 ml-3.5">
                    <p className="text-lg font-black tracking-[-0.03em] text-foreground truncate leading-tight">
                      {providerProfile.first_name} {providerProfile.last_name}
                    </p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-[9px] font-bold uppercase tracking-wider text-primary-foreground bg-primary px-1.5 py-[2px] rounded">
                        {pt ? 'Prestador' : 'Provider'}
                      </span>
                      {/* Fix #2: Real rating from useProviderRating */}
                      {reviewCount > 0 ? (
                        <div className="flex items-center gap-1">
                          <StarRating rating={avgRating} size="sm" variant="provider" />
                          <span className="text-[11px] text-muted-foreground/70">({reviewCount})</span>
                        </div>
                      ) : (
                        <span className="text-[11px] text-muted-foreground/70">{pt ? 'Novo' : 'New'}</span>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-2 shrink-0 ml-3">
                    {/* Fix #3: Chat navigation with booking ID */}
                    <button
                      onClick={() => navigate(`/customer/chat?booking=${booking.id}`)}
                      className="h-8 w-8 rounded-full border border-border flex items-center justify-center text-foreground hover:bg-muted transition-colors"
                    >
                      <img src={iconChat} alt="Chat" className="h-4 w-4" />
                    </button>
                    {providerProfile.phone && (
                      <a href={`tel:${providerProfile.phone}`}>
                        <span className="h-8 w-8 rounded-full border border-border flex items-center justify-center text-foreground hover:bg-muted transition-colors">
                          <img src={iconCall} alt="Call" className="h-4 w-4" />
                        </span>
                      </a>
                    )}
                  </div>
                </div>
              </div>
            </>
          )}

          {/* Address + Map */}
          {addr && (
            <>
              <div className="pb-5">
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0 pr-3">
                    <p className="text-[17px] font-black tracking-[-0.03em] text-foreground leading-snug">{addr.street}</p>
                    <p className="text-[15px] text-muted-foreground mt-0.5 leading-snug">
                      {addr.city}{addr.state_province ? `, ${addr.state_province}` : ''}{addr.country ? `, ${addr.country}` : ''}{addr.postal_code ? `, ${addr.postal_code}` : ''}
                    </p>
                  </div>
                  <a
                    href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${addr.street}, ${addr.city}`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="h-11 w-11 rounded-lg border border-primary/40 flex items-center justify-center text-primary shrink-0 hover:bg-primary/5 transition-colors mt-0.5"
                  >
                    <MapPin className="h-5 w-5" />
                  </a>
                </div>
                <div className="rounded-xl overflow-hidden mt-4">
                  <iframe
                    title="Map"
                    width="100%"
                    height="200"
                    style={{ border: 0 }}
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                    src={`https://www.google.com/maps?q=${encodeURIComponent(`${addr.street}, ${addr.city}${addr.postal_code ? ` ${addr.postal_code}` : ''}`)}&z=15&output=embed`}
                  />
                </div>
              </div>
            </>
          )}

          {/* Schedule — Start & End Time */}
          <div className="py-5">
            <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-3">
              {pt ? 'Horário' : 'Schedule'}
            </p>
            <div className="flex gap-8">
              <div>
                <p className="text-xs text-muted-foreground mb-0.5">{pt ? 'Início' : 'Start'}</p>
                <p className="text-base font-bold text-foreground">{formatTime12h(booking.scheduled_time)}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-0.5">{pt ? 'Fim Estimado' : 'Est. End'}</p>
                <p className="text-base font-bold text-foreground">{getEstimatedEndTime()}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-0.5">{pt ? 'Duração' : 'Duration'}</p>
                <p className="text-base font-bold text-foreground">{formatDuration(booking.total_time_minutes + booking.extra_time_minutes)}</p>
              </div>
            </div>
          </div>

          <Separator />

          {/* Fix #4: Formatted date */}
          <div className="py-5">
            <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1">
              <Calendar className="h-3 w-3 inline mr-1" />
              {pt ? 'Data' : 'Date'}
            </p>
            <p className="text-base font-bold text-foreground">
              {format(parseISO(booking.scheduled_date), 'EEEE, MMM d, yyyy', { locale: pt ? ptLocale : undefined })}
            </p>
          </div>

          <Separator />

          {/* Address & Layout */}
          {addr && (
            <>
              <div className="py-5">
                <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-3">
                  <MapPin className="h-3 w-3 inline mr-1" />
                  {pt ? 'Endereço' : 'Address'}
                </p>
                <p className="text-base font-bold text-foreground">{addr.street}</p>
                <p className="text-sm text-muted-foreground">
                  {addr.city}{addr.postal_code ? `, ${addr.postal_code}` : ''}
                  {addr.state_province ? `, ${addr.state_province}` : ''}
                  {addr.country ? ` — ${addr.country}` : ''}
                </p>
                <div className="flex gap-6 mt-4">
                  <div className="flex items-center gap-2">
                    <Building2 className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-[11px] text-muted-foreground uppercase">{pt ? 'Tipo' : 'Type'}</p>
                      <p className="text-sm font-bold text-foreground capitalize">{addr.property_type || '—'}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <BedDouble className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-[11px] text-muted-foreground uppercase">{pt ? 'Quartos' : 'Bedrooms'}</p>
                      <p className="text-sm font-bold text-foreground">{addr.num_bedrooms ?? '—'}</p>
                    </div>
                  </div>
                </div>
              </div>
              <Separator />
            </>
          )}

          {/* Instructions */}
          {addr?.instructions && (
            <>
              <div className="py-5">
                <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">
                  <StickyNote className="h-3 w-3 inline mr-1" />
                  {pt ? 'Instruções' : 'Instructions'}
                </p>
                <p className="text-sm text-foreground leading-relaxed">{addr.instructions}</p>
              </div>
              <Separator />
            </>
          )}

          {/* Notes */}
          {booking.notes && (
            <>
              <div className="py-5">
                <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">
                  <StickyNote className="h-3 w-3 inline mr-1" />
                  {pt ? 'Notas' : 'Notes'}
                </p>
                <p className="text-sm text-foreground leading-relaxed">{booking.notes}</p>
              </div>
              <Separator />
            </>
          )}

          {/* Pet Info */}
          {addr?.has_pets && (
            <div className="py-5">
              <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-3">
                <PawPrint className="h-3 w-3 inline mr-1" />
                {pt ? 'Informações sobre Animais' : 'Pet Information'}
              </p>
              <div className="flex gap-6">
                <div>
                  <p className="text-[11px] text-muted-foreground uppercase">{pt ? 'Tipo' : 'Pet Type'}</p>
                  <p className="text-sm font-bold text-foreground capitalize">{addr.pet_type || '—'}</p>
                </div>
                <div>
                  <p className="text-[11px] text-muted-foreground uppercase">{pt ? 'Na gaiola?' : 'Caged?'}</p>
                  <p className="text-sm font-bold text-foreground">
                    {addr.pet_caged ? (pt ? 'Sim' : 'Yes') : (pt ? 'Não' : 'No')}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Fix #6: Cancel Booking Button (only for accepted status) */}
          {booking.status === 'accepted' && (
            <div className="py-5">
              <Button
                variant="outline"
                onClick={() => setCancelSheetOpen(true)}
                className="w-full rounded-xl gap-2 text-destructive border-destructive/30 hover:bg-destructive/5"
                disabled={cancelling}
              >
                <XCircle className="h-4 w-4" />
                {pt ? 'Cancelar Reserva' : 'Cancel Booking'}
              </Button>
            </div>
          )}
        </div>
      )}

      {/* Service Tab */}
      {activeTab === 'service' && (
        <div className="px-5 pt-5 space-y-0">
          {/* Status Stepper with real timestamps */}
          <div className="pb-1">
            <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-4">
              {pt ? 'Progresso' : 'Progress'}
            </p>
            <JobStatusStepper
              currentStatus={booking.status}
              timestamps={statusTimestamps}
            />
          </div>
          <Separator />

          {/* Cleaning Services Included */}
          <div className="py-5">
            <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-4">
              {pt ? 'Serviços Incluídos' : 'Services Included'}
            </p>
            <div className="grid grid-cols-2 gap-3">
              {[
                { icon: SprayCan, en: 'Surface Cleaning', pt: 'Limpeza de Superfícies' },
                { icon: Droplets, en: 'Bathroom Sanitizing', pt: 'Sanitização de Banheiro' },
                { icon: CookingPot, en: 'Kitchen Cleaning', pt: 'Limpeza de Cozinha' },
                { icon: Wind, en: 'Dusting & Vacuuming', pt: 'Aspirar e Tirar Pó' },
                { icon: Trash2, en: 'Trash Removal', pt: 'Remoção de Lixo' },
                { icon: Shirt, en: 'Bed Making', pt: 'Fazer Camas' },
              ].map((svc) => (
                <div key={svc.en} className="flex items-center gap-2.5 p-3 rounded-xl bg-card border border-border">
                  <svc.icon className="h-4 w-4 text-primary shrink-0" strokeWidth={2} />
                  <span className="text-sm font-semibold text-foreground leading-tight">{pt ? svc.pt : svc.en}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Extras if any */}
          {booking.extras && Array.isArray(booking.extras) && booking.extras.length > 0 && (
            <>
              <Separator />
              <div className="py-5">
                <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-4">
                  <Sparkles className="h-3 w-3 inline mr-1" />
                  {pt ? 'Extras' : 'Add-ons'}
                </p>
                <div className="space-y-2">
                  {(booking.extras as any[]).map((extra: any, idx: number) => (
                    <div key={idx} className="flex items-center justify-between p-3 rounded-xl bg-card border border-border">
                      <span className="text-sm font-semibold text-foreground">
                        {pt ? extra.name_pt : extra.name_en || extra.name}
                      </span>
                      <span className="text-xs font-bold text-muted-foreground">{extra.time_minutes}min</span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* Package Info */}
          {booking.packages && (
            <>
              <Separator />
              <div className="py-5">
                <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">
                  {pt ? 'Pacote' : 'Package'}
                </p>
                <p className="text-base font-bold text-foreground">
                  {pt ? booking.packages.name_pt : booking.packages.name_en}
                </p>
                <p className="text-sm text-muted-foreground mt-0.5">
                  {formatDuration(booking.packages.base_time_minutes)} · €{booking.total_price.toFixed(2)}
                </p>
              </div>
            </>
          )}
        </div>
      )}
      </SwipeableTabContent>

      {/* Bottom Sticky Receipt Button */}
      <div className="fixed bottom-0 left-0 right-0 z-40 bg-background border-t border-border p-4 safe-bottom">
        <Button
          onClick={() => setReceiptOpen(true)}
          className="w-full h-12 text-base font-black tracking-tight"
        >
          <FileText className="h-4 w-4 mr-2" />
          {pt ? 'Recibo' : 'Receipt'}
        </Button>
      </div>

      {/* Receipt Sheet */}
      <ReceiptSheet
        open={receiptOpen}
        onOpenChange={setReceiptOpen}
        booking={booking as any}
        personName={profile?.first_name || 'Customer'}
      />

      {/* Extra Time Approval Sheet */}
      <ExtraTimeApprovalSheet
        open={extraTimeSheetOpen}
        onOpenChange={setExtraTimeSheetOpen}
        request={pendingRequest}
      />

      {/* Fix #7: Review Sheet */}
      {booking.provider_id && (
        <ReviewSheet
          open={reviewSheetOpen}
          onOpenChange={setReviewSheetOpen}
          bookingId={booking.id}
          providerId={booking.provider_id}
          onReviewSubmitted={() => setHasReviewed(true)}
        />
      )}

      {/* Fix #6: Cancel Booking Confirmation */}
      <MobileAlertSheet
        open={cancelSheetOpen}
        onOpenChange={setCancelSheetOpen}
        title={pt ? 'Cancelar reserva?' : 'Cancel booking?'}
        description={pt
          ? 'Tem a certeza que deseja cancelar esta reserva? Se já pagou, será processado um reembolso.'
          : 'Are you sure you want to cancel this booking? If you already paid, a refund will be processed.'}
        actionLabel={pt ? 'Sim, cancelar' : 'Yes, cancel'}
        cancelLabel={pt ? 'Voltar' : 'Go back'}
        onAction={handleCancelBooking}
        destructive
      />
    </div>
  );
};

export default CustomerActiveJob;
