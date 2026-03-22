import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '@/i18n/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAcceptApplication } from '@/hooks/use-accept-application';
import PortalHeader from '@/components/PortalHeader';
import StarRating from '@/components/StarRating';
import UserAvatar from '@/components/UserAvatar';
import PaymentConfirmSheet from '@/components/payment/PaymentConfirmSheet';
import { MobileAlertSheet } from '@/components/ui/mobile-alert-sheet';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Users, XCircle, CheckCircle, Loader2, Eye, ChevronRight,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { BookingFull } from './BookingDetailShared';
import {
  MapSection, StatusBadge, ServiceDetailsSection,
  PropertyDetailsSection, ReceiptSection, ReferenceSection,
} from './BookingDetailShared';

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

const PostedBookingDetail = ({ booking }: { booking: BookingFull }) => {
  const navigate = useNavigate();
  const { language } = useLanguage();
  const { user } = useAuth();
  const { toast } = useToast();
  const pt = language === 'pt';
  const addr = booking.addresses;

  const [applicants, setApplicants] = useState<Applicant[]>([]);
  const [loadingApps, setLoadingApps] = useState(true);
  const [rejecting, setRejecting] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [cancelSheet, setCancelSheet] = useState(false);

  const {
    paymentFlow, startAcceptFlow, cancelFlow,
    handlePaymentConfirmed: onPaymentDone,
  } = useAcceptApplication(() => navigate('/customer/bookings'));

  useEffect(() => {
    const fetchApplicants = async () => {
      setLoadingApps(true);
      const { data } = await supabase
        .from('job_applications')
        .select('*')
        .eq('booking_id', booking.id)
        .order('created_at', { ascending: true });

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
      setLoadingApps(false);
    };
    fetchApplicants();
  }, [booking.id]);

  const handleAccept = (app: Applicant) => {
    startAcceptFlow({
      applicationId: app.id,
      providerId: app.provider_id,
      bookingId: booking.id,
      amount: Number(booking.total_price),
    });
  };

  const handleReject = async (appId: string) => {
    setRejecting(appId);
    await supabase.from('job_applications').update({ status: 'rejected' }).eq('id', appId);
    setApplicants(prev => prev.filter(a => a.id !== appId));
    setRejecting(null);
    toast({ title: pt ? 'Candidato rejeitado' : 'Applicant rejected' });
  };

  const handleCancel = async () => {
    setCancelling(true);
    await supabase.from('bookings').update({ status: 'cancelled' }).eq('id', booking.id);
    toast({ title: pt ? 'Reserva cancelada' : 'Booking cancelled' });
    navigate('/customer/bookings');
  };

  const pendingApps = applicants.filter(a => a.status === 'pending');

  return (
    <div className="min-h-[100dvh] bg-background pb-8">
      <PortalHeader title={pt ? 'Trabalho publicado' : 'Posted Job'} showBack />

      <div className="px-5 pt-4">
        {/* Map */}
        {addr && <MapSection street={addr.street} city={addr.city} postalCode={addr.postal_code} />}

        {/* Status + Price hero */}
        <div className="flex items-center justify-between mt-5 mb-4">
          <StatusBadge status={booking.status} language={language} />
          <p className="text-2xl font-black text-foreground">€{Number(booking.total_price).toFixed(2)}</p>
        </div>

        <Separator className="mb-6" />

        {/* Applicants Section */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-4">
            <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
              {pt ? 'Candidatos' : 'Applicants'} ({applicants.length})
            </p>
            {pendingApps.length > 0 && (
              <Badge className="bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300 border-0 text-[10px] font-bold">
                {pendingApps.length} {pt ? 'pendentes' : 'pending'}
              </Badge>
            )}
          </div>

          {loadingApps ? (
            <div className="space-y-3">
              {[1, 2].map(i => <Skeleton key={i} className="h-20 w-full rounded-2xl" />)}
            </div>
          ) : applicants.length === 0 ? (
            <div className="py-8 text-center rounded-2xl bg-muted/50">
              <Users className="h-8 w-8 text-muted-foreground/30 mx-auto mb-2" />
              <p className="text-sm font-semibold text-muted-foreground">
                {pt ? 'Aguardando candidatos...' : 'Waiting for applicants...'}
              </p>
              <p className="text-xs text-muted-foreground/70 mt-1">
                {pt ? 'Os prestadores poderão candidatar-se em breve' : 'Providers will be able to apply soon'}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {applicants.map(app => {
                const p = app.profile;
                const isPending = app.status === 'pending';
                return (
                  <div key={app.id} className={cn(
                    'rounded-2xl border bg-card p-4 transition-all',
                    isPending ? 'border-[hsl(var(--purple-icon)/0.2)]' : 'border-border opacity-60',
                  )}>
                    <div className="flex items-center gap-3 mb-3">
                      <button onClick={() => navigate(`/profile/${app.provider_id}`)} className="active:scale-95 transition-transform">
                        <UserAvatar
                          firstName={p?.first_name}
                          lastName={p?.last_name}
                          avatarUrl={p?.avatar_url}
                          size="md"
                          className="h-12 w-12 text-sm"
                        />
                      </button>
                      <div className="flex-1 min-w-0">
                        <p className="text-[15px] font-bold text-foreground truncate">
                          {p ? `${p.first_name} ${p.last_name}` : (pt ? 'Prestador' : 'Provider')}
                        </p>
                        <div className="flex items-center gap-2 mt-0.5">
                          {app.rating && app.rating.count > 0 ? (
                            <div className="flex items-center gap-1">
                              <StarRating rating={app.rating.avg} size="sm" variant="provider" />
                              <span className="text-[10px] text-muted-foreground">({app.rating.count})</span>
                            </div>
                          ) : p?.years_experience != null ? (
                            <span className="text-[11px] text-muted-foreground">
                              {p.years_experience} {pt ? 'anos exp.' : 'yrs exp.'}
                            </span>
                          ) : null}
                          {p?.transport && <span className="text-[10px] text-muted-foreground">· {p.transport}</span>}
                          {p?.ok_with_pets && <span className="text-[10px]">🐾</span>}
                        </div>
                      </div>
                    </div>

                    {app.message && (
                      <p className="text-xs text-muted-foreground mb-3 line-clamp-2 italic">"{app.message}"</p>
                    )}

                    {isPending && (
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          className="rounded-xl gap-1"
                          onClick={() => navigate(`/profile/${app.provider_id}`)}
                        >
                          <Eye className="h-3.5 w-3.5" />
                          {pt ? 'Perfil' : 'Profile'}
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="rounded-xl gap-1 text-destructive border-destructive/30 hover:bg-destructive/10"
                          disabled={rejecting !== null}
                          onClick={() => handleReject(app.id)}
                        >
                          {rejecting === app.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <XCircle className="h-3.5 w-3.5" />}
                          {pt ? 'Rejeitar' : 'Reject'}
                        </Button>
                        <Button
                          size="sm"
                          className="flex-1 rounded-xl gap-1"
                          disabled={rejecting !== null}
                          onClick={() => handleAccept(app)}
                        >
                          <CheckCircle className="h-3.5 w-3.5" />
                          {pt ? 'Aceitar' : 'Accept'}
                        </Button>
                      </div>
                    )}

                    {app.status === 'rejected' && (
                      <Badge variant="secondary" className="bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300 text-xs">
                        {pt ? 'Rejeitado' : 'Rejected'}
                      </Badge>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <Separator className="mb-6" />
        <ServiceDetailsSection booking={booking} language={language} />
        <Separator className="mb-6" />
        <PropertyDetailsSection booking={booking} language={language} />
        <Separator className="mb-6" />
        <ReceiptSection booking={booking} language={language} />
        <Separator className="mb-6" />
        <ReferenceSection booking={booking} language={language} />

        {/* Cancel */}
        <Button
          variant="outline"
          className="w-full rounded-xl gap-2 text-destructive border-destructive/30 hover:bg-destructive/10 h-12 mb-4"
          onClick={() => setCancelSheet(true)}
        >
          <XCircle className="h-4 w-4" />
          {pt ? 'Cancelar Reserva' : 'Cancel Booking'}
        </Button>
      </div>

      <MobileAlertSheet
        open={cancelSheet}
        onOpenChange={setCancelSheet}
        title={pt ? 'Cancelar reserva?' : 'Cancel booking?'}
        description={pt ? 'Tem a certeza que deseja cancelar esta reserva?' : 'Are you sure you want to cancel this booking?'}
        actionLabel={pt ? 'Sim, cancelar' : 'Yes, cancel'}
        cancelLabel={pt ? 'Voltar' : 'Go back'}
        onAction={handleCancel}
        destructive
      />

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

export default PostedBookingDetail;
