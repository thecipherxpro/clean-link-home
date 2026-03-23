import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useLanguage } from '@/i18n/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import PortalHeader from '@/components/PortalHeader';
import JobStatusStepper, { STATUS_ORDER } from '@/components/JobStatusStepper';
import ExtraTimeRequestSheet from '@/components/ExtraTimeRequestSheet';
import ProfileBannerCard from '@/components/booking/ProfileBannerCard';
import { useCustomerRating } from '@/hooks/use-customer-rating';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Checkbox } from '@/components/ui/checkbox';
import CleaningTasksView from '@/components/provider/CleaningTasksView';
import {
  Navigation, Phone, Camera, Clock, Play, CheckCircle,
  MapPin, Package, Calendar, Timer, AlertCircle, Home, FileText, ListChecks,
  DollarSign, PawPrint, StickyNote, MessageSquare, BedDouble, Building2,
  ShieldAlert,
} from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { pt as ptLocale } from 'date-fns/locale';
import { cn, formatTime12h } from '@/lib/utils';
import { calcPlatformFee, calcProviderEarnings } from '@/lib/earnings';
import {
  MobileSheet,
  MobileSheetContent,
  MobileSheetHeader,
  MobileSheetTitle,
  MobileSheetBody,
  MobileSheetFooter,
} from '@/components/ui/mobile-sheet';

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
  customer_id: string;
  addresses: {
    label: string; street: string; city: string; postal_code?: string;
    state_province?: string | null; country?: string | null;
    contact_name?: string | null; contact_phone?: string | null; is_self?: boolean;
    num_bedrooms?: number; property_type?: string;
  } | null;
  packages: { name_en: string; name_pt: string; base_time_minutes: number; base_price?: number } | null;
}

const ProviderActiveJob = () => {
  const { bookingId } = useParams<{ bookingId: string }>();
  const { language } = useLanguage();
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const pt = language === 'pt';

  const [booking, setBooking] = useState<(BookingFull & { addresses: BookingFull['addresses'] & { has_pets?: boolean; pet_type?: string | null; pet_caged?: boolean | null; instructions?: string | null } | null }) | null>(null);
  const [loading, setLoading] = useState(true);
  const [customerProfile, setCustomerProfile] = useState<{ first_name: string; last_name: string; avatar_url: string | null; phone: string | null } | null>(null);
  const [updating, setUpdating] = useState(false);
  const [extraTimeSheetOpen, setExtraTimeSheetOpen] = useState(false);
  const [timeUpSheetOpen, setTimeUpSheetOpen] = useState(false);
  const [photoSheetOpen, setPhotoSheetOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [pendingRequest, setPendingRequest] = useState<any>(null);
  const [checkedTasks, setCheckedTasks] = useState<Record<string, boolean>>({});

  // Timer state
  const [remaining, setRemaining] = useState<number | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval>>();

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

  // Fetch customer profile
  useEffect(() => {
    if (!booking?.customer_id) return;
    supabase.from('profiles').select('first_name, last_name, avatar_url, phone').eq('user_id', booking.customer_id).single()
      .then(({ data }) => setCustomerProfile(data || null));
  }, [booking?.customer_id]);

  const customerRating = useCustomerRating(booking?.customer_id);

  // Realtime subscription
  useEffect(() => {
    if (!bookingId) return;
    const channel = supabase
      .channel(`active-job-${bookingId}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'bookings', filter: `id=eq.${bookingId}` },
        (payload) => { setBooking(prev => prev ? { ...prev, ...payload.new } as any : prev); })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'extra_time_requests', filter: `booking_id=eq.${bookingId}` },
        () => { checkPendingRequests(); })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'extra_time_requests', filter: `booking_id=eq.${bookingId}` },
        (payload) => {
          const status = (payload.new as any).status;
          if (status === 'approved') {
            toast({ title: pt ? 'Tempo extra aprovado! ✅' : 'Extra time approved! ✅' });
            setPendingRequest(null);
          } else if (status === 'rejected') {
            toast({ title: pt ? 'Tempo extra rejeitado ❌' : 'Extra time rejected ❌', variant: 'destructive' });
            setPendingRequest(null);
          }
        })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [bookingId, pt]);

  const checkPendingRequests = async () => {
    if (!bookingId) return;
    const { data } = await supabase
      .from('extra_time_requests')
      .select('*')
      .eq('booking_id', bookingId)
      .eq('status', 'pending')
      .order('created_at', { ascending: false })
      .limit(1);
    setPendingRequest(data?.[0] || null);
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
      if (left <= 0) {
        clearInterval(timerRef.current);
        setTimeUpSheetOpen(true);
      }
    };

    tick();
    timerRef.current = setInterval(tick, 1000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [booking?.job_started_at, booking?.total_time_minutes, booking?.extra_time_minutes, booking?.status]);

  const updateStatus = async (newStatus: string, extra?: Record<string, any>) => {
    if (!bookingId) return;
    setUpdating(true);
    const { error } = await supabase
      .from('bookings')
      .update({ status: newStatus as any, ...extra })
      .eq('id', bookingId);
    setUpdating(false);
    if (error) {
      toast({ title: pt ? 'Erro' : 'Error', description: error.message, variant: 'destructive' });
    }
  };

  const getNextAction = () => {
    if (!booking) return null;
    switch (booking.status) {
      case 'accepted':
        return { label: pt ? 'A Caminho' : 'On the Way', icon: Navigation, action: () => updateStatus('on_the_way') };
      case 'on_the_way':
        return { label: pt ? 'Cheguei' : 'I\'ve Arrived', icon: MapPin, action: () => updateStatus('arrived') };
      case 'arrived':
        return { label: pt ? 'Iniciar Trabalho' : 'Start Job', icon: Play, action: () => updateStatus('job_started', { job_started_at: new Date().toISOString() }) };
      case 'job_started':
        // Fix #5: Show "Complete Job" button instead of null
        return { label: pt ? 'Concluir Trabalho' : 'Complete Job', icon: Camera, action: () => setPhotoSheetOpen(true) };
      default:
        return null;
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user || !bookingId) return;

    setUploading(true);
    const path = `${user.id}/${bookingId}-${Date.now()}.jpg`;
    const { error: uploadErr } = await supabase.storage.from('job-photos').upload(path, file);

    if (uploadErr) {
      toast({ title: pt ? 'Erro' : 'Error', description: uploadErr.message, variant: 'destructive' });
      setUploading(false);
      return;
    }

    const { data: { publicUrl } } = supabase.storage.from('job-photos').getPublicUrl(path);

    await supabase.from('bookings').update({
      status: 'completed',
      completion_photo_url: publicUrl,
    }).eq('id', bookingId);

    toast({ title: pt ? 'Trabalho concluído! 🎉' : 'Job completed! 🎉' });
    setUploading(false);
    setPhotoSheetOpen(false);
    navigate('/provider/bookings');
  };

  const formatTimer = (ms: number) => {
    const totalSec = Math.floor(ms / 1000);
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    return `${h > 0 ? `${h}:` : ''}${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const getDirectionsUrl = () => {
    if (!booking?.addresses) return '#';
    const addr = booking.addresses;
    const q = encodeURIComponent(`${addr.street}, ${addr.city}${addr.postal_code ? ` ${addr.postal_code}` : ''}`);
    return `https://www.google.com/maps/dir/?api=1&destination=${q}`;
  };

  const getCallNumber = () => {
    if (!booking?.addresses) return null;
    const addr = booking.addresses;
    if (!addr.is_self && addr.contact_phone) return addr.contact_phone;
    return customerProfile?.phone || null;
  };

  const nextAction = getNextAction();
  const extras = booking ? (Array.isArray(booking.extras) ? booking.extras : []) : [];

  const taskList = useMemo(() => {
    if (!booking) return [];
    const tasks: { id: string; label: string }[] = [];
    tasks.push({ id: 'dust', label: pt ? 'Limpar superfícies' : 'Dust all surfaces' });
    tasks.push({ id: 'vacuum', label: pt ? 'Aspirar todos os pisos' : 'Vacuum all floors' });
    tasks.push({ id: 'kitchen', label: pt ? 'Limpar cozinha' : 'Clean kitchen' });
    tasks.push({ id: 'living', label: pt ? 'Limpar sala' : 'Clean living room' });
    tasks.push({ id: 'bathroom', label: pt ? 'Limpar casa de banho' : 'Clean bathroom' });
    const numBedrooms = booking.addresses?.num_bedrooms || 0;
    for (let i = 1; i <= numBedrooms; i++) {
      tasks.push({ id: `bedroom-${i}`, label: pt ? `Limpar Quarto ${i}` : `Clean Bedroom ${i}` });
    }
    extras.forEach((extra: any, idx: number) => {
      const name = typeof extra === 'string' ? extra : (pt ? extra?.name_pt : extra?.name_en) || extra?.name || 'Extra';
      tasks.push({ id: `extra-${idx}`, label: name });
    });
    return tasks;
  }, [booking, extras, pt]);

  const checkedCount = taskList.filter(t => checkedTasks[t.id]).length;

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <PortalHeader title={pt ? 'Trabalho Ativo' : 'Active Job'} showBack />
        <div className="p-5 space-y-4">
          <Skeleton className="h-16 w-full rounded-2xl" />
          <Skeleton className="h-40 w-full rounded-2xl" />
          <Skeleton className="h-32 w-full rounded-2xl" />
        </div>
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="min-h-screen bg-background">
        <PortalHeader title={pt ? 'Trabalho Ativo' : 'Active Job'} showBack />
        <div className="flex flex-col items-center justify-center py-20">
          <AlertCircle className="h-12 w-12 text-muted-foreground/40 mb-3" />
          <p className="text-muted-foreground">{pt ? 'Reserva não encontrada' : 'Booking not found'}</p>
        </div>
      </div>
    );
  }

  const buildTimeBreakdown = () => {
    const parts: { label: string; mins: number }[] = [];
    if (booking.packages) {
      const pkgName = pt ? booking.packages.name_pt : booking.packages.name_en;
      parts.push({ label: pkgName, mins: booking.packages.base_time_minutes });
    }
    extras.forEach((extra: any) => {
      const name = typeof extra === 'string' ? extra : extra?.name || 'Extra';
      const mins = extra?.time_minutes || 20;
      parts.push({ label: name, mins });
    });
    if (booking.extra_time_minutes > 0) {
      parts.push({ label: pt ? 'Tempo Extra Aprovado' : 'Approved Extra Time', mins: booking.extra_time_minutes });
    }
    return parts;
  };

  const formatDuration = (mins: number) => {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return h > 0 ? `${h}h${m > 0 ? ` ${m}m` : ''}` : `${m}m`;
  };

  const totalMins = booking.total_time_minutes + booking.extra_time_minutes;
  const timeParts = buildTimeBreakdown();
  const callNumber = getCallNumber();

  return (
    <div className="min-h-screen bg-background pb-8">
      <PortalHeader title={pt ? 'Trabalho Ativo' : 'Active Job'} showBack />

      <div className="px-5 pt-3 space-y-5">
        {/* Status Stepper */}
        <div className="rounded-2xl border border-border bg-card p-4">
          <JobStatusStepper currentStatus={booking.status} />
        </div>

        {/* Customer Card */}
        {customerProfile && (
          <ProfileBannerCard
            userId={booking.customer_id}
            firstName={customerProfile.first_name}
            lastName={customerProfile.last_name}
            avatarUrl={customerProfile.avatar_url}
            rating={customerRating?.avgRating || 0}
            reviewCount={customerRating?.reviewCount || 0}
            statsLabel={pt ? 'reservas' : 'bookings'}
            onChat={() => navigate(`/provider/chat?booking=${booking.id}`)}
          />
        )}

        {/* 🐾 Pet Alert Banner */}
        {booking.addresses?.has_pets && (
          <div className="rounded-2xl border-2 border-amber-400/50 bg-amber-50 dark:bg-amber-900/20 p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 dark:bg-amber-900/40">
                <PawPrint className="h-5 w-5 text-amber-600 dark:text-amber-400" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-amber-800 dark:text-amber-300">
                  {pt ? '⚠️ Esta casa tem animais' : '⚠️ This home has pets'}
                </p>
                <p className="text-xs text-amber-700/80 dark:text-amber-400/80 mt-0.5">
                  {booking.addresses.pet_type && (
                    <span className="capitalize font-semibold">{booking.addresses.pet_type}</span>
                  )}
                  {booking.addresses.pet_type && ' · '}
                  {booking.addresses.pet_caged
                    ? (pt ? 'Contido/Na gaiola' : 'Caged/Contained')
                    : (pt ? 'Livre pela casa' : 'Free-roaming')}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* 📝 Customer Instructions Callout */}
        {booking.addresses?.instructions && (
          <div className="rounded-2xl border border-primary/20 bg-primary/5 p-4">
            <div className="flex items-start gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 mt-0.5">
                <StickyNote className="h-4 w-4 text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[11px] font-bold text-primary uppercase tracking-wider mb-1">
                  {pt ? 'Instruções do Cliente' : 'Customer Instructions'}
                </p>
                <p className="text-sm text-foreground leading-relaxed">{booking.addresses.instructions}</p>
              </div>
            </div>
          </div>
        )}

        {/* 🏠 Property Brief */}
        {booking.addresses && (
          <div className="rounded-2xl border border-border bg-card p-4">
            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-3">
              {pt ? 'Detalhes da Propriedade' : 'Property Details'}
            </p>
            <div className="grid grid-cols-3 gap-3">
              <div className="flex flex-col items-center rounded-xl bg-muted/50 p-3">
                {booking.addresses.property_type === 'house'
                  ? <Home className="h-5 w-5 text-primary mb-1" />
                  : <Building2 className="h-5 w-5 text-primary mb-1" />}
                <p className="text-[11px] font-bold text-foreground text-center">
                  {pt
                    ? (booking.addresses.property_type === 'house' ? 'Moradia' : 'Apartamento')
                    : (booking.addresses.property_type === 'house' ? 'House' : 'Apartment')}
                </p>
              </div>
              <div className="flex flex-col items-center rounded-xl bg-muted/50 p-3">
                <BedDouble className="h-5 w-5 text-primary mb-1" />
                <p className="text-[11px] font-bold text-foreground">
                  {booking.addresses.num_bedrooms || 0} {pt ? 'quartos' : 'beds'}
                </p>
              </div>
              <div className="flex flex-col items-center rounded-xl bg-muted/50 p-3">
                <Timer className="h-5 w-5 text-primary mb-1" />
                <p className="text-[11px] font-bold text-foreground">
                  {formatDuration(booking.total_time_minutes + booking.extra_time_minutes)}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* 📱 Quick Action Row: Navigate · Call · Chat */}
        <div className="grid grid-cols-3 gap-3">
          <a href={getDirectionsUrl()} target="_blank" rel="noopener noreferrer" className="contents">
            <button className="flex flex-col items-center gap-1.5 rounded-2xl border border-border bg-card p-4 active:scale-95 transition-transform">
              <Navigation className="h-5 w-5 text-primary" />
              <span className="text-[11px] font-bold text-foreground">{pt ? 'Direções' : 'Navigate'}</span>
            </button>
          </a>
          {callNumber ? (
            <a href={`tel:${callNumber}`} className="contents">
              <button className="flex flex-col items-center gap-1.5 rounded-2xl border border-border bg-card p-4 active:scale-95 transition-transform">
                <Phone className="h-5 w-5 text-primary" />
                <span className="text-[11px] font-bold text-foreground">{pt ? 'Ligar' : 'Call'}</span>
              </button>
            </a>
          ) : (
            <button disabled className="flex flex-col items-center gap-1.5 rounded-2xl border border-border bg-card p-4 opacity-40">
              <Phone className="h-5 w-5 text-muted-foreground" />
              <span className="text-[11px] font-bold text-muted-foreground">{pt ? 'Ligar' : 'Call'}</span>
            </button>
          )}
          <button
            onClick={() => navigate(`/provider/chat?booking=${booking.id}`)}
            className="flex flex-col items-center gap-1.5 rounded-2xl border border-border bg-card p-4 active:scale-95 transition-transform"
          >
            <MessageSquare className="h-5 w-5 text-primary" />
            <span className="text-[11px] font-bold text-foreground">{pt ? 'Chat' : 'Chat'}</span>
          </button>
        </div>

        {/* 👤 On-site Contact Card */}
        {booking.addresses && !booking.addresses.is_self && booking.addresses.contact_name && (
          <div className="rounded-2xl border border-border bg-card p-4">
            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-2">
              {pt ? 'Contacto no Local' : 'On-site Contact'}
            </p>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-bold text-foreground">{booking.addresses.contact_name}</p>
                {booking.addresses.contact_phone && (
                  <p className="text-xs text-muted-foreground">{booking.addresses.contact_phone}</p>
                )}
              </div>
              {booking.addresses.contact_phone && (
                <a href={`tel:${booking.addresses.contact_phone}`}
                  className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary"
                >
                  <Phone className="h-4 w-4" />
                </a>
              )}
            </div>
          </div>
        )}

        {/* Customer Notes */}
        {booking.notes && (
          <div className="rounded-2xl border border-border bg-card p-4">
            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-2">
              {pt ? 'Notas do Cliente' : 'Customer Notes'}
            </p>
            <p className="text-sm text-foreground leading-relaxed">{booking.notes}</p>
          </div>
        )}

        {/* Map */}
        {booking.addresses && (
          <div className="rounded-2xl overflow-hidden border border-border">
            <div className="relative w-full h-[180px] bg-muted">
              <iframe
                title="Map"
                width="100%"
                height="100%"
                style={{ border: 0 }}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                src={`https://www.google.com/maps?q=${encodeURIComponent(`${booking.addresses.street}, ${booking.addresses.city}${booking.addresses.postal_code ? ` ${booking.addresses.postal_code}` : ''}`)}&z=15&output=embed`}
              />
            </div>
          </div>
        )}

        {/* Earnings Hero */}
        <div className="rounded-2xl bg-foreground p-4">
          <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-3">
            {pt ? 'Seus Ganhos' : 'Your Earnings'}
          </p>
          <div className="grid grid-cols-3 gap-3">
            <div className="text-center">
              <p className="text-xs text-muted-foreground mb-0.5">{pt ? 'Total' : 'Total'}</p>
              <p className="text-lg font-black text-background">€{Number(booking.total_price).toFixed(2)}</p>
            </div>
            <div className="text-center">
              <p className="text-xs text-muted-foreground mb-0.5">{pt ? 'Taxa (15%)' : 'Fee (15%)'}</p>
              <p className="text-lg font-black text-destructive">-€{calcPlatformFee(Number(booking.total_price)).toFixed(2)}</p>
            </div>
            <div className="text-center">
              <p className="text-xs text-muted-foreground mb-0.5">{pt ? 'Ganhos' : 'Earnings'}</p>
              <p className="text-lg font-black text-emerald-400">€{calcProviderEarnings(Number(booking.total_price)).toFixed(2)}</p>
            </div>
          </div>
        </div>

        {/* Timer Section (visible after job_started) */}
        {booking.status === 'job_started' && remaining !== null && (
          <div className="rounded-2xl border border-border bg-card p-5">
            <div className="text-center">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">
                {pt ? 'Tempo Restante' : 'Time Remaining'}
              </p>
              <p className={cn(
                'text-5xl font-black tabular-nums tracking-tight',
                remaining <= 0 ? 'text-destructive animate-pulse' :
                remaining <= 5 * 60 * 1000 ? 'text-amber-500' : 'text-primary'
              )}>
                {formatTimer(remaining)}
              </p>
              <p className="text-sm text-muted-foreground mt-2">
                {pt ? 'Total:' : 'Total:'} {formatDuration(totalMins)}
              </p>
            </div>
            {pendingRequest && (
              <div className="mt-3 rounded-xl bg-amber-50 dark:bg-amber-900/20 p-3 text-center">
                <Clock className="h-4 w-4 text-amber-500 mx-auto mb-1" />
                <p className="text-xs text-amber-700 dark:text-amber-400 font-medium">
                  {pt ? 'Aguardando aprovação do tempo extra...' : 'Waiting for extra time approval...'}
                </p>
              </div>
            )}
          </div>
        )}

        {/* Tabbed Content: Details | Receipt | Tasks */}
        <Tabs defaultValue="details" className="w-full">
          <TabsList className="w-full grid grid-cols-3 rounded-xl">
            <TabsTrigger value="details" className="rounded-lg gap-1.5 text-xs">
              <Home className="h-3.5 w-3.5" />
              {pt ? 'Detalhes' : 'Details'}
            </TabsTrigger>
            <TabsTrigger value="receipt" className="rounded-lg gap-1.5 text-xs">
              <FileText className="h-3.5 w-3.5" />
              {pt ? 'Recibo' : 'Receipt'}
            </TabsTrigger>
            <TabsTrigger value="tasks" className="rounded-lg gap-1.5 text-xs">
              <ListChecks className="h-3.5 w-3.5" />
              {pt ? 'Tarefas' : 'Tasks'}
              {taskList.length > 0 && (
                <span className="ml-1 text-[10px] text-muted-foreground">{checkedCount}/{taskList.length}</span>
              )}
            </TabsTrigger>
          </TabsList>

          {/* Details Tab */}
          <TabsContent value="details" className="rounded-2xl border border-border bg-card p-4 space-y-3">
            {booking.addresses && (
              <>
                <div>
                  <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">
                    {pt ? 'Endereço' : 'Address'}
                  </p>
                  <p className="text-sm font-medium text-foreground">{booking.addresses.street}</p>
                  <p className="text-xs text-muted-foreground">
                    {booking.addresses.city}{booking.addresses.postal_code ? `, ${booking.addresses.postal_code}` : ''}
                    {booking.addresses.state_province ? `, ${booking.addresses.state_province}` : ''}
                    {booking.addresses.country ? ` — ${booking.addresses.country}` : ''}
                  </p>
                </div>
                <Separator />
                <div className="flex gap-6">
                  <div>
                    <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-0.5">
                      {pt ? 'Tipo' : 'Type'}
                    </p>
                    <p className="text-sm text-foreground capitalize">{booking.addresses.property_type || '—'}</p>
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-0.5">
                      {pt ? 'Quartos' : 'Bedrooms'}
                    </p>
                    <p className="text-sm text-foreground">{booking.addresses.num_bedrooms ?? '—'}</p>
                  </div>
                </div>
              </>
            )}
            <Separator />
            {/* Fix #4: Formatted date */}
            <div className="flex gap-6">
              <div>
                <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-0.5">
                  <Calendar className="h-3 w-3 inline mr-1" />
                  {pt ? 'Data' : 'Date'}
                </p>
                <p className="text-sm text-foreground">
                  {format(parseISO(booking.scheduled_date), 'EEE, MMM d', { locale: pt ? ptLocale : undefined })}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-0.5">
                  <Clock className="h-3 w-3 inline mr-1" />
                  {pt ? 'Hora' : 'Time'}
                </p>
                <p className="text-sm text-foreground">{formatTime12h(booking.scheduled_time)}</p>
              </div>
            </div>
            {booking.notes && (
              <>
                <Separator />
                <div>
                  <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">
                    {pt ? 'Notas' : 'Notes'}
                  </p>
                  <p className="text-sm text-muted-foreground">{booking.notes}</p>
                </div>
              </>
            )}
            {booking.addresses && !booking.addresses.is_self && booking.addresses.contact_name && (
              <>
                <Separator />
                <div>
                  <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">
                    {pt ? 'Contacto no Local' : 'On-site Contact'}
                  </p>
                  <p className="text-sm text-foreground">{booking.addresses.contact_name}</p>
                  {booking.addresses.contact_phone && (
                    <p className="text-xs text-muted-foreground">{booking.addresses.contact_phone}</p>
                  )}
                </div>
              </>
            )}
          </TabsContent>

          {/* Receipt Tab */}
          <TabsContent value="receipt" className="rounded-2xl border border-border bg-card p-4 space-y-3">
            <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">
              {pt ? 'Cálculo do Tempo' : 'Time Breakdown'}
            </p>
            <div className="space-y-1.5">
              {timeParts.map((part, i) => (
                <div key={i} className="flex justify-between text-xs">
                  <span className="text-muted-foreground">{part.label}</span>
                  <span className="font-medium text-foreground">{formatDuration(part.mins)}</span>
                </div>
              ))}
              <Separator className="my-1.5" />
              <div className="flex justify-between text-sm font-bold">
                <span className="text-foreground">{pt ? 'Tempo Total' : 'Total Time'}</span>
                <span className="text-primary">{formatDuration(totalMins)}</span>
              </div>
            </div>
            <Separator />
            <div className="flex justify-between text-sm font-bold">
              <span className="text-foreground">{pt ? 'Preço Total' : 'Total Price'}</span>
              <span className="text-primary">€{Number(booking.total_price).toFixed(2)}</span>
            </div>

            {/* Provider Earnings */}
            <Separator className="my-2" />
            <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">
              {pt ? 'Os seus ganhos' : 'Your earnings'}
            </p>
            <div className="flex justify-between text-xs">
              <span className="text-destructive">{pt ? 'Taxa da plataforma (15%)' : 'Platform fee (15%)'}</span>
              <span className="text-destructive">-€{calcPlatformFee(Number(booking.total_price)).toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-sm font-bold mt-1">
              <span className="text-emerald-600 dark:text-emerald-400">{pt ? 'Você ganha' : 'You earn'}</span>
              <span className="text-emerald-600 dark:text-emerald-400">€{calcProviderEarnings(Number(booking.total_price)).toFixed(2)}</span>
            </div>
          </TabsContent>

          {/* Tasks Tab */}
          <TabsContent value="tasks" className="rounded-2xl border border-border bg-card p-4">
            {taskList.length > 0 && (
              <div className="mb-3">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                    {pt ? 'Progresso' : 'Progress'}
                  </p>
                  <p className="text-xs font-medium text-muted-foreground">{checkedCount}/{taskList.length}</p>
                </div>
                <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                  <div
                    className="h-full rounded-full bg-primary transition-all duration-300"
                    style={{ width: `${(checkedCount / taskList.length) * 100}%` }}
                  />
                </div>
              </div>
            )}
            <div className="space-y-2">
              {taskList.map(task => (
                <label
                  key={task.id}
                  className={cn(
                    'flex items-center gap-3 rounded-xl p-3 cursor-pointer transition-colors border',
                    checkedTasks[task.id]
                      ? 'bg-primary/5 border-primary/20'
                      : 'bg-background border-border hover:bg-muted/50'
                  )}
                >
                  <Checkbox
                    checked={!!checkedTasks[task.id]}
                    onCheckedChange={(checked) =>
                      setCheckedTasks(prev => ({ ...prev, [task.id]: !!checked }))
                    }
                  />
                  <span className={cn(
                    'text-sm',
                    checkedTasks[task.id] ? 'line-through text-muted-foreground' : 'text-foreground'
                  )}>
                    {task.label}
                  </span>
                </label>
              ))}
            </div>
          </TabsContent>
        </Tabs>

        {/* Next Action Button — Fix #5: now includes "Complete Job" for job_started */}
        {nextAction && (
          <div className="space-y-3">
            <Button
              onClick={nextAction.action}
              disabled={updating}
              className="w-full rounded-xl gap-2 py-6 text-base font-semibold"
              size="lg"
            >
              <nextAction.icon className="h-5 w-5" />
              {updating ? (pt ? 'A atualizar...' : 'Updating...') : nextAction.label}
            </Button>
            {/* Extra time request button during job_started */}
            {booking.status === 'job_started' && !pendingRequest && (
              <Button
                variant="outline"
                onClick={() => setExtraTimeSheetOpen(true)}
                className="w-full rounded-xl gap-2 py-5"
              >
                <Clock className="h-4 w-4" />
                {pt ? 'Solicitar +20 min' : 'Request +20 min'}
              </Button>
            )}
          </div>
        )}

        {/* If completed, show completion info */}
        {booking.status === 'completed' && (
          <div className="rounded-2xl bg-green-50 dark:bg-green-900/20 p-5 text-center">
            <CheckCircle className="h-10 w-10 text-green-600 dark:text-green-400 mx-auto mb-2" />
            <p className="text-lg font-bold text-green-700 dark:text-green-300">
              {pt ? 'Trabalho Concluído!' : 'Job Completed!'}
            </p>
          </div>
        )}
      </div>

      {/* Extra Time Request Sheet */}
      {user && bookingId && (
        <ExtraTimeRequestSheet
          open={extraTimeSheetOpen}
          onOpenChange={setExtraTimeSheetOpen}
          bookingId={bookingId}
          providerId={user.id}
        />
      )}

      {/* Time's Up Sheet */}
      <MobileSheet open={timeUpSheetOpen} onOpenChange={setTimeUpSheetOpen}>
        <MobileSheetContent>
          <MobileSheetHeader>
            <div className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-amber-500" />
              <MobileSheetTitle>
                {pt ? 'Tempo Esgotado!' : 'Time\'s Up!'}
              </MobileSheetTitle>
            </div>
          </MobileSheetHeader>
          <MobileSheetBody>
            <div className="rounded-2xl bg-amber-50 dark:bg-amber-900/20 p-4 mb-4 text-center">
              <Clock className="h-8 w-8 text-amber-500 mx-auto mb-2" />
              <p className="text-sm text-amber-700 dark:text-amber-400">
                {pt ? 'O tempo alocado para este trabalho terminou.' : 'The allocated time for this job has ended.'}
              </p>
            </div>
          </MobileSheetBody>
          <MobileSheetFooter>
            <div className="flex flex-col gap-3 w-full">
              <Button
                onClick={() => { setTimeUpSheetOpen(false); setPhotoSheetOpen(true); }}
                className="w-full rounded-xl gap-2 py-5"
              >
                <Camera className="h-4 w-4" />
                {pt ? 'Trabalho Concluído — Tirar Foto' : 'Job Finished — Take Photo'}
              </Button>
              <Button
                variant="outline"
                onClick={() => { setTimeUpSheetOpen(false); setExtraTimeSheetOpen(true); }}
                className="w-full rounded-xl gap-2 py-5"
              >
                <Clock className="h-4 w-4" />
                {pt ? 'Solicitar +20 min' : 'Request +20 min'}
              </Button>
            </div>
          </MobileSheetFooter>
        </MobileSheetContent>
      </MobileSheet>

      {/* Photo Upload Sheet */}
      <MobileSheet open={photoSheetOpen} onOpenChange={setPhotoSheetOpen}>
        <MobileSheetContent>
          <MobileSheetHeader>
            <div className="flex items-center gap-2">
              <Camera className="h-5 w-5 text-primary" />
              <MobileSheetTitle>
                {pt ? 'Foto de Conclusão' : 'Completion Photo'}
              </MobileSheetTitle>
            </div>
          </MobileSheetHeader>
          <MobileSheetBody>
            <p className="text-sm text-muted-foreground mb-4">
              {pt ? 'Tire uma foto como prova de conclusão do trabalho.' : 'Take a photo as proof of job completion.'}
            </p>
            <label className="flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-border p-10 cursor-pointer hover:bg-muted/50 transition-colors">
              <Camera className="h-10 w-10 text-muted-foreground/50" />
              <span className="text-sm font-medium text-muted-foreground">
                {uploading
                  ? (pt ? 'A carregar...' : 'Uploading...')
                  : (pt ? 'Tocar para tirar foto' : 'Tap to take photo')}
              </span>
              <input
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={handlePhotoUpload}
                disabled={uploading}
              />
            </label>
          </MobileSheetBody>
        </MobileSheetContent>
      </MobileSheet>
    </div>
  );
};

export default ProviderActiveJob;
