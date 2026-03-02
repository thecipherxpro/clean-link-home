import { useState, useEffect, useCallback, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useLanguage } from "@/i18n/LanguageContext";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import PortalHeader from "@/components/PortalHeader";
import JobStatusStepper from "@/components/JobStatusStepper";
import ExtraTimeApprovalSheet from "@/components/ExtraTimeApprovalSheet";
import UserProfileCard from "@/components/UserProfileCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Phone,
  Clock,
  MapPin,
  Timer,
  AlertCircle,
  Home,
  FileText,
  Calendar,
  Play,
  CheckCircle,
  MessageCircle,
} from "lucide-react";
import { cn, formatTime12h } from "@/lib/utils";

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
  addresses: {
    label: string;
    street: string;
    city: string;
    postal_code?: string;
    state_province?: string | null;
    country?: string | null;
    contact_name?: string | null;
    contact_phone?: string | null;
    is_self?: boolean;
    num_bedrooms?: number;
    property_type?: string;
  } | null;
  packages: { name_en: string; name_pt: string; base_time_minutes: number; base_price?: number } | null;
}

const CustomerActiveJob = () => {
  const { bookingId } = useParams<{ bookingId: string }>();
  const { language } = useLanguage();
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [booking, setBooking] = useState<BookingFull | null>(null);
  const [loading, setLoading] = useState(true);
  const [providerProfile, setProviderProfile] = useState<{
    first_name: string;
    last_name: string;
    avatar_url: string | null;
    phone: string | null;
  } | null>(null);
  const [pendingRequest, setPendingRequest] = useState<any>(null);
  const [extraTimeSheetOpen, setExtraTimeSheetOpen] = useState(false);

  // Timer state
  const [remaining, setRemaining] = useState<number | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval>>();

  const fetchBooking = useCallback(async () => {
    if (!bookingId) return;
    const { data } = await supabase
      .from("bookings")
      .select(
        "*, addresses(label, street, city, postal_code, state_province, country, contact_name, contact_phone, is_self, num_bedrooms, property_type), packages(name_en, name_pt, base_time_minutes, base_price)",
      )
      .eq("id", bookingId)
      .single();
    if (data) setBooking(data as any);
    setLoading(false);
  }, [bookingId]);

  useEffect(() => {
    fetchBooking();
  }, [fetchBooking]);

  // Fetch provider profile
  useEffect(() => {
    if (!booking?.provider_id) return;
    supabase
      .from("profiles")
      .select("first_name, last_name, avatar_url, phone")
      .eq("user_id", booking.provider_id)
      .single()
      .then(({ data }) => setProviderProfile(data || null));
  }, [booking?.provider_id]);

  // Realtime subscription
  useEffect(() => {
    if (!bookingId) return;
    const channel = supabase
      .channel(`customer-active-${bookingId}`)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "bookings", filter: `id=eq.${bookingId}` },
        (payload) => {
          setBooking((prev) => (prev ? ({ ...prev, ...payload.new } as any) : prev));
        },
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "extra_time_requests", filter: `booking_id=eq.${bookingId}` },
        () => {
          checkPendingRequests();
        },
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "extra_time_requests", filter: `booking_id=eq.${bookingId}` },
        () => {
          checkPendingRequests();
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [bookingId]);

  const checkPendingRequests = async () => {
    if (!bookingId) return;
    const { data } = await supabase
      .from("extra_time_requests")
      .select("*")
      .eq("booking_id", bookingId)
      .eq("status", "pending")
      .order("created_at", { ascending: false })
      .limit(1);
    const req = data?.[0] || null;
    setPendingRequest(req);
    if (req) setExtraTimeSheetOpen(true);
  };

  useEffect(() => {
    if (bookingId) checkPendingRequests();
  }, [bookingId]);

  // Timer logic
  useEffect(() => {
    if (!booking?.job_started_at || booking.status !== "job_started") {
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
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [booking?.job_started_at, booking?.total_time_minutes, booking?.extra_time_minutes, booking?.status]);

  const formatTimer = (ms: number) => {
    const totalSec = Math.floor(ms / 1000);
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    return `${h > 0 ? `${h}:` : ""}${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  const formatDuration = (mins: number) => {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return h > 0 ? `${h}h${m > 0 ? ` ${m}m` : ""}` : `${m}m`;
  };

  const statusLabel = (status: string) => {
    const map: Record<string, { en: string; pt: string }> = {
      accepted: { en: "Accepted", pt: "Aceite" },
      on_the_way: { en: "On the Way", pt: "A caminho" },
      arrived: { en: "Arrived", pt: "Chegou" },
      job_started: { en: "In Progress", pt: "Em progresso" },
      in_progress: { en: "In Progress", pt: "Em progresso" },
      completed: { en: "Completed", pt: "Concluído" },
    };
    return map[status]?.[language === "pt" ? "pt" : "en"] || status;
  };

  const extras = booking ? (Array.isArray(booking.extras) ? booking.extras : []) : [];
  const totalMins = booking ? booking.total_time_minutes + booking.extra_time_minutes : 0;

  const buildTimeBreakdown = () => {
    if (!booking) return [];
    const parts: { label: string; mins: number }[] = [];
    if (booking.packages) {
      const pkgName = language === "pt" ? booking.packages.name_pt : booking.packages.name_en;
      parts.push({ label: pkgName, mins: booking.packages.base_time_minutes });
    }
    extras.forEach((extra: any) => {
      const name = typeof extra === "string" ? extra : extra?.name || "Extra";
      const mins = extra?.time_minutes || 20;
      parts.push({ label: name, mins });
    });
    if (booking.extra_time_minutes > 0) {
      parts.push({
        label: language === "pt" ? "Tempo Extra Aprovado" : "Approved Extra Time",
        mins: booking.extra_time_minutes,
      });
    }
    return parts;
  };

  const timeParts = buildTimeBreakdown();

  const getCallNumber = () => {
    return providerProfile?.phone || null;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <PortalHeader title={language === "pt" ? "Serviço Ativo" : "Active Service"} showBack />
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
        <PortalHeader title={language === "pt" ? "Serviço Ativo" : "Active Service"} showBack />
        <div className="flex flex-col items-center justify-center py-20">
          <AlertCircle className="h-12 w-12 text-muted-foreground/40 mb-3" />
          <p className="text-muted-foreground">{language === "pt" ? "Reserva não encontrada" : "Booking not found"}</p>
        </div>
      </div>
    );
  }

  const callNumber = getCallNumber();

  return (
    <div className="min-h-screen bg-background pb-8">
      <PortalHeader title={language === "pt" ? "Serviço Ativo" : "Active Service"} showBack />

      <div className="px-5 pt-3 space-y-5">
        {/* Live Status Banner */}
        {booking.status !== "completed" && (
          <div className="relative rounded-2xl bg-primary p-5 text-primary-foreground overflow-hidden">
            <div className="absolute top-5 right-5">
              <span className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary-foreground opacity-75" />
                <span className="relative inline-flex rounded-full h-3 w-3 bg-primary-foreground" />
              </span>
            </div>
            <div className="flex items-center gap-2 mb-1">
              <Play className="h-3.5 w-3.5 fill-primary-foreground" />
              <p className="text-xs font-bold uppercase tracking-wider opacity-80">
                {language === "pt" ? "Serviço ao Vivo" : "Live Service"}
              </p>
            </div>
            <p className="text-2xl font-black tracking-tight">{statusLabel(booking.status)}</p>
            <p className="text-sm opacity-80 mt-1">
              {booking.packages ? (language === "pt" ? booking.packages.name_pt : booking.packages.name_en) : "Booking"}
            </p>
          </div>
        )}

        {/* Status Stepper */}
        <div className="rounded-2xl border border-border bg-card p-4">
          <JobStatusStepper currentStatus={booking.status} />
        </div>

        {/* Timer Section (visible after job_started) */}
        {booking.status === "job_started" && remaining !== null && (
          <div className="rounded-2xl border border-border bg-card p-5">
            <div className="text-center">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">
                {language === "pt" ? "Tempo Restante" : "Time Remaining"}
              </p>
              <p
                className={cn(
                  "text-5xl font-black tabular-nums tracking-tight",
                  remaining <= 0
                    ? "text-destructive animate-pulse"
                    : remaining <= 5 * 60 * 1000
                      ? "text-warning"
                      : "text-primary",
                )}
              >
                {formatTimer(remaining)}
              </p>
              <p className="text-sm text-muted-foreground mt-2">
                {language === "pt" ? "Total:" : "Total:"} {formatDuration(totalMins)}
              </p>
            </div>
            {pendingRequest && (
              <div className="mt-3 rounded-xl bg-amber-50 dark:bg-amber-900/20 p-3 text-center">
                <Clock className="h-4 w-4 text-amber-500 mx-auto mb-1" />
                <p className="text-xs text-amber-700 dark:text-amber-400 font-medium">
                  {language === "pt" ? "Pedido de tempo extra pendente" : "Extra time request pending"}
                </p>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setExtraTimeSheetOpen(true)}
                  className="mt-2 rounded-xl text-xs"
                >
                  {language === "pt" ? "Ver Pedido" : "View Request"}
                </Button>
              </div>
            )}
          </div>
        )}

        {/* Provider Card */}
        {providerProfile && (
          <UserProfileCard
            firstName={providerProfile.first_name}
            lastName={providerProfile.last_name}
            avatarUrl={providerProfile.avatar_url}
            phone={providerProfile.phone}
            isRevealed={true}
          />
        )}

        {/* Quick Actions */}
        <div className="flex gap-3">
          {callNumber && (
            <a href={`tel:${callNumber}`} className="flex-1">
              <Button variant="outline" className="w-full rounded-xl gap-2 py-5">
                <Phone className="h-4 w-4" />
                {language === "pt" ? "Ligar" : "Call"}
              </Button>
            </a>
          )}
          <Button variant="outline" onClick={() => navigate("/customer/chat")} className="flex-1 rounded-xl gap-2 py-5">
            <MessageCircle className="h-4 w-4" />
            {language === "pt" ? "Chat" : "Chat"}
          </Button>
        </div>

        {/* Map */}
        {booking.addresses && (
          <div className="rounded-2xl overflow-hidden border border-border">
            <div className="relative w-full h-[fullpx] bg-muted">
              <iframe
                title="Map"
                width="100%"
                height="100%"
                style={{ border: 0 }}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                src={`https://www.google.com/maps?q=${encodeURIComponent(`${booking.addresses.street}, ${booking.addresses.city}${booking.addresses.postal_code ? ` ${booking.addresses.postal_code}` : ""}`)}&z=15&output=embed`}
              />
            </div>
          </div>
        )}

        {/* Tabbed Content: Details | Receipt */}
        <Tabs defaultValue="details" className="w-full">
          <TabsList className="w-full grid grid-cols-2 rounded-xl">
            <TabsTrigger value="details" className="rounded-lg gap-1.5 text-xs">
              <Home className="h-3.5 w-3.5" />
              {language === "pt" ? "Detalhes" : "Details"}
            </TabsTrigger>
            <TabsTrigger value="receipt" className="rounded-lg gap-1.5 text-xs">
              <FileText className="h-3.5 w-3.5" />
              {language === "pt" ? "Recibo" : "Receipt"}
            </TabsTrigger>
          </TabsList>

          {/* Details Tab */}
          <TabsContent value="details" className="rounded-2xl border border-border bg-card p-4 space-y-3">
            {booking.addresses && (
              <>
                <div>
                  <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">
                    {language === "pt" ? "Endereço" : "Address"}
                  </p>
                  <p className="text-sm font-medium text-foreground">{booking.addresses.street}</p>
                  <p className="text-xs text-muted-foreground">
                    {booking.addresses.city}
                    {booking.addresses.postal_code ? `, ${booking.addresses.postal_code}` : ""}
                    {booking.addresses.state_province ? `, ${booking.addresses.state_province}` : ""}
                    {booking.addresses.country ? ` — ${booking.addresses.country}` : ""}
                  </p>
                </div>
                <Separator />
                <div className="flex gap-6">
                  <div>
                    <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-0.5">
                      {language === "pt" ? "Tipo" : "Type"}
                    </p>
                    <p className="text-sm text-foreground capitalize">{booking.addresses.property_type || "—"}</p>
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-0.5">
                      {language === "pt" ? "Quartos" : "Bedrooms"}
                    </p>
                    <p className="text-sm text-foreground">{booking.addresses.num_bedrooms ?? "—"}</p>
                  </div>
                </div>
              </>
            )}
            <Separator />
            <div className="flex gap-6">
              <div>
                <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-0.5">
                  <Calendar className="h-3 w-3 inline mr-1" />
                  {language === "pt" ? "Data" : "Date"}
                </p>
                <p className="text-sm text-foreground">{booking.scheduled_date}</p>
              </div>
              <div>
                <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-0.5">
                  <Clock className="h-3 w-3 inline mr-1" />
                  {language === "pt" ? "Hora" : "Time"}
                </p>
                <p className="text-sm text-foreground">{formatTime12h(booking.scheduled_time)}</p>
              </div>
            </div>
            {booking.notes && (
              <>
                <Separator />
                <div>
                  <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">
                    {language === "pt" ? "Notas" : "Notes"}
                  </p>
                  <p className="text-sm text-muted-foreground">{booking.notes}</p>
                </div>
              </>
            )}
          </TabsContent>

          {/* Receipt Tab */}
          <TabsContent value="receipt" className="rounded-2xl border border-border bg-card p-4 space-y-3">
            <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">
              {language === "pt" ? "Cálculo do Tempo" : "Time Breakdown"}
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
                <span className="text-foreground">{language === "pt" ? "Tempo Total" : "Total Time"}</span>
                <span className="text-primary">{formatDuration(totalMins)}</span>
              </div>
            </div>
            <Separator />
            <div className="flex justify-between text-sm font-bold">
              <span className="text-foreground">{language === "pt" ? "Preço Total" : "Total Price"}</span>
              <span className="text-primary">€{Number(booking.total_price).toFixed(2)}</span>
            </div>
          </TabsContent>
        </Tabs>

        {/* Completed State */}
        {booking.status === "completed" && (
          <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-900/20 p-5 text-center">
            <CheckCircle className="h-10 w-10 text-emerald-600 dark:text-emerald-400 mx-auto mb-2" />
            <p className="text-lg font-bold text-emerald-700 dark:text-emerald-300">
              {language === "pt" ? "Serviço Concluído!" : "Service Completed!"}
            </p>
            {booking.completion_photo_url && (
              <div className="mt-3 rounded-xl overflow-hidden">
                <img src={booking.completion_photo_url} alt="Completion" className="w-full h-48 object-cover" />
              </div>
            )}
          </div>
        )}
      </div>

      {/* Extra Time Approval Sheet */}
      <ExtraTimeApprovalSheet open={extraTimeSheetOpen} onOpenChange={setExtraTimeSheetOpen} request={pendingRequest} />
    </div>
  );
};

export default CustomerActiveJob;
