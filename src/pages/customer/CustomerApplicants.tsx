import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useLanguage } from '@/i18n/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAcceptApplication } from '@/hooks/use-accept-application';
import PortalHeader from '@/components/PortalHeader';
import UserAvatar from '@/components/UserAvatar';
import StarRating from '@/components/StarRating';
import PaymentConfirmSheet from '@/components/payment/PaymentConfirmSheet';
import { MobileAlertSheet } from '@/components/ui/mobile-alert-sheet';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Users, XCircle, CheckCircle, Loader2, Eye, Clock, PawPrint, Car, ChevronRight,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatDistanceToNow, parseISO } from 'date-fns';
import { pt as ptLocale } from 'date-fns/locale';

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
  rating?: { avg: number; count: number };
}

const CustomerApplicants = () => {
  const { bookingId } = useParams<{ bookingId: string }>();
  const navigate = useNavigate();
  const { language } = useLanguage();
  const { user } = useAuth();
  const { toast } = useToast();
  const pt = language === 'pt';

  const [applicants, setApplicants] = useState<Applicant[]>([]);
  const [loading, setLoading] = useState(true);
  const [rejecting, setRejecting] = useState<string | null>(null);
  const [bookingPrice, setBookingPrice] = useState(0);

  const {
    paymentFlow, startAcceptFlow, cancelFlow,
    handlePaymentConfirmed: onPaymentDone,
  } = useAcceptApplication(() => navigate('/customer/bookings'));

  useEffect(() => {
    if (!bookingId || !user) return;

    const load = async () => {
      setLoading(true);

      // Get booking price
      const { data: bk } = await supabase.from('bookings').select('total_price').eq('id', bookingId).single();
      if (bk) setBookingPrice(Number(bk.total_price));

      // Get applications
      const { data } = await supabase
        .from('job_applications')
        .select('*')
        .eq('booking_id', bookingId)
        .order('created_at', { ascending: false });

      if (data && data.length > 0) {
        const providerIds = data.map(a => a.provider_id);
        const [{ data: profiles }, ...ratingResults] = await Promise.all([
          supabase.from('profiles').select('user_id, first_name, last_name, avatar_url, bio, years_experience, transport, ok_with_pets').in('user_id', providerIds),
          ...providerIds.map(pid => supabase.rpc('get_provider_rating', { _provider_id: pid })),
        ]);
        const profileMap = new Map((profiles || []).map(p => [p.user_id, p]));
        const ratingMap: Record<string, { avg: number; count: number }> = {};
        providerIds.forEach((pid, i) => {
          const rData = ratingResults[i]?.data;
          if (rData && rData.length > 0) {
            ratingMap[pid] = { avg: Number(rData[0].avg_rating) || 0, count: Number(rData[0].review_count) || 0 };
          }
        });
        setApplicants(data.map(a => ({
          ...a,
          profile: profileMap.get(a.provider_id) || undefined,
          rating: ratingMap[a.provider_id] || { avg: 0, count: 0 },
        })));
      } else {
        setApplicants([]);
      }
      setLoading(false);
    };
    load();
  }, [bookingId, user]);

  const handleAccept = (app: Applicant) => {
    startAcceptFlow({
      applicationId: app.id,
      providerId: app.provider_id,
      bookingId: bookingId!,
      amount: bookingPrice,
    });
  };

  const handleReject = async (appId: string) => {
    setRejecting(appId);
    await supabase.from('job_applications').update({ status: 'rejected' }).eq('id', appId);
    setApplicants(prev => prev.filter(a => a.id !== appId));
    setRejecting(null);
    toast({ title: pt ? 'Candidato rejeitado' : 'Applicant rejected' });
  };

  const pendingApps = applicants.filter(a => a.status === 'pending');
  const rejectedApps = applicants.filter(a => a.status === 'rejected');

  return (
    <div className="min-h-[100dvh] bg-background pb-8">
      <PortalHeader title={pt ? 'Candidatos' : 'Applicants'} showBack />

      <div className="px-5 pt-4">
        {/* Summary bar */}
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[hsl(var(--purple-icon)/0.1)]">
              <Users className="h-4.5 w-4.5 text-[hsl(var(--purple-icon))]" />
            </div>
            <div>
              <p className="text-sm font-bold text-foreground">
                {applicants.length} {pt ? 'candidatos' : 'applicants'}
              </p>
              <p className="text-[11px] text-muted-foreground">
                {pendingApps.length} {pt ? 'pendentes' : 'pending'}
              </p>
            </div>
          </div>
          {pendingApps.length > 0 && (
            <Badge className="bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300 border-0 text-[10px] font-bold rounded-full">
              {pendingApps.length} {pt ? 'para analisar' : 'to review'}
            </Badge>
          )}
        </div>

        {/* Loading */}
        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map(i => <Skeleton key={i} className="h-[140px] w-full rounded-2xl" />)}
          </div>
        ) : applicants.length === 0 ? (
          /* Empty state */
          <div className="py-16 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-muted/60 mx-auto mb-4">
              <Users className="h-7 w-7 text-muted-foreground/40" />
            </div>
            <p className="text-base font-bold text-foreground mb-1">
              {pt ? 'Ainda sem candidatos' : 'No applicants yet'}
            </p>
            <p className="text-sm text-muted-foreground max-w-[260px] mx-auto">
              {pt ? 'Os prestadores poderão candidatar-se em breve' : 'Providers will be able to apply soon'}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Pending applicants */}
            {pendingApps.map(app => (
              <ApplicantCard
                key={app.id}
                app={app}
                pt={pt}
                rejecting={rejecting}
                onAccept={() => handleAccept(app)}
                onReject={() => handleReject(app.id)}
                onViewProfile={() => navigate(`/profile/${app.provider_id}`)}
              />
            ))}

            {/* Rejected section */}
            {rejectedApps.length > 0 && (
              <>
                <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider pt-3">
                  {pt ? 'Rejeitados' : 'Rejected'}
                </p>
                {rejectedApps.map(app => (
                  <ApplicantCard
                    key={app.id}
                    app={app}
                    pt={pt}
                    rejecting={rejecting}
                    onAccept={() => {}}
                    onReject={() => {}}
                    onViewProfile={() => navigate(`/profile/${app.provider_id}`)}
                  />
                ))}
              </>
            )}
          </div>
        )}
      </div>

      <PaymentConfirmSheet
        open={paymentFlow.isOpen}
        onOpenChange={(open) => { if (!open) cancelFlow(); }}
        amount={paymentFlow.amount}
        bookingId={paymentFlow.bookingId}
        onPaymentConfirmed={onPaymentDone}
      />
    </div>
  );
};

/* ── Individual Applicant Card ── */
const ApplicantCard = ({
  app, pt, rejecting, onAccept, onReject, onViewProfile,
}: {
  app: Applicant;
  pt: boolean;
  rejecting: string | null;
  onAccept: () => void;
  onReject: () => void;
  onViewProfile: () => void;
}) => {
  const p = app.profile;
  const isPending = app.status === 'pending';
  const timeAgo = formatDistanceToNow(parseISO(app.created_at), {
    addSuffix: true,
    locale: pt ? ptLocale : undefined,
  });

  return (
    <div className={cn(
      'rounded-2xl border bg-card overflow-hidden transition-all',
      isPending ? 'border-[hsl(var(--purple-icon)/0.2)]' : 'border-border opacity-50',
    )}>
      {/* Header row */}
      <div className="flex items-center gap-3 p-4 pb-3">
        <button onClick={onViewProfile} className="relative shrink-0 active:scale-95 transition-transform">
          <UserAvatar
            firstName={p?.first_name}
            lastName={p?.last_name}
            avatarUrl={p?.avatar_url}
            size="md"
            className="h-12 w-12 text-sm ring-2 ring-[hsl(var(--purple-icon)/0.15)]"
          />
          {isPending && (
            <span className="absolute -top-0.5 -right-0.5 h-3 w-3 rounded-full bg-amber-500 border-2 border-card" />
          )}
        </button>
        <div className="flex-1 min-w-0">
          <p className="text-[15px] font-black text-foreground truncate leading-tight">
            {p ? `${p.first_name} ${p.last_name}` : (pt ? 'Prestador' : 'Provider')}
          </p>
          <div className="flex items-center gap-1.5 mt-0.5">
            {app.rating && app.rating.count > 0 ? (
              <>
                <StarRating rating={app.rating.avg} size="sm" variant="provider" />
                <span className="text-[10px] font-semibold text-muted-foreground">
                  {app.rating.avg.toFixed(1)} ({app.rating.count})
                </span>
              </>
            ) : (
              <span className="text-[10px] font-semibold text-muted-foreground/60">
                {pt ? 'Novo prestador' : 'New provider'}
              </span>
            )}
          </div>
        </div>
        <button onClick={onViewProfile} className="shrink-0 active:scale-95 transition-transform">
          <ChevronRight className="h-4.5 w-4.5 text-muted-foreground/30" />
        </button>
      </div>

      {/* Info pills */}
      <div className="flex flex-wrap gap-1.5 px-4 pb-3">
        {p?.years_experience != null && (
          <span className="inline-flex items-center gap-1 rounded-full bg-muted/60 px-2.5 py-1 text-[10px] font-semibold text-muted-foreground">
            <Clock className="h-3 w-3" />
            {p.years_experience} {pt ? 'anos' : 'yrs'}
          </span>
        )}
        {p?.transport && (
          <span className="inline-flex items-center gap-1 rounded-full bg-muted/60 px-2.5 py-1 text-[10px] font-semibold text-muted-foreground">
            <Car className="h-3 w-3" />
            {p.transport}
          </span>
        )}
        {p?.ok_with_pets && (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 dark:bg-amber-900/20 px-2.5 py-1 text-[10px] font-semibold text-amber-700 dark:text-amber-400">
            <PawPrint className="h-3 w-3" />
            {pt ? 'Aceita animais' : 'Pet friendly'}
          </span>
        )}
        <span className="inline-flex items-center gap-1 rounded-full bg-muted/40 px-2.5 py-1 text-[10px] text-muted-foreground/70">
          {timeAgo}
        </span>
      </div>

      {/* Message */}
      {app.message && (
        <div className="px-4 pb-3">
          <div className="rounded-xl bg-muted/40 p-3">
            <p className="text-xs text-foreground/80 leading-relaxed italic">"{app.message}"</p>
          </div>
        </div>
      )}

      {/* Actions */}
      {isPending && (
        <div className="flex border-t border-border/60">
          <button
            onClick={onViewProfile}
            className="flex-1 flex items-center justify-center gap-1.5 py-3 text-xs font-bold text-muted-foreground transition-colors active:bg-muted/40"
          >
            <Eye className="h-3.5 w-3.5" />
            {pt ? 'Perfil' : 'Profile'}
          </button>
          <div className="w-px bg-border/60" />
          <button
            onClick={onReject}
            disabled={rejecting !== null}
            className="flex-1 flex items-center justify-center gap-1.5 py-3 text-xs font-bold text-destructive transition-colors active:bg-destructive/5 disabled:opacity-50"
          >
            {rejecting === app.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <XCircle className="h-3.5 w-3.5" />}
            {pt ? 'Rejeitar' : 'Reject'}
          </button>
          <div className="w-px bg-border/60" />
          <button
            onClick={onAccept}
            disabled={rejecting !== null}
            className="flex-1 flex items-center justify-center gap-1.5 py-3 text-xs font-bold text-[hsl(var(--purple-icon))] transition-colors active:bg-[hsl(var(--purple-icon)/0.05)] disabled:opacity-50"
          >
            <CheckCircle className="h-3.5 w-3.5" />
            {pt ? 'Aceitar' : 'Accept'}
          </button>
        </div>
      )}

      {/* Rejected badge */}
      {app.status === 'rejected' && (
        <div className="px-4 pb-3">
          <Badge variant="secondary" className="bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300 text-[10px] rounded-full border-0">
            {pt ? 'Rejeitado' : 'Rejected'}
          </Badge>
        </div>
      )}
    </div>
  );
};

export default CustomerApplicants;
