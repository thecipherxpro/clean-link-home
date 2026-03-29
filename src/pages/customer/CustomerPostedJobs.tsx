import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '@/i18n/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import PortalHeader from '@/components/PortalHeader';
import BottomNav from '@/components/BottomNav';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { MobileAlertSheet } from '@/components/ui/mobile-alert-sheet';
import {
  Calendar, Clock, MapPin, Timer, ChevronRight, Users, Briefcase,
  CheckCircle2, XCircle, Eye, Sparkles,
} from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { pt as ptLocale } from 'date-fns/locale';
import { cn, formatTime12h } from '@/lib/utils';
import { statusConfig, type BookingWithRelations } from '@/lib/booking-types';
import { toast } from 'sonner';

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

const CustomerPostedJobs = () => {
  const { language } = useLanguage();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [bookings, setBookings] = useState<BookingWithRelations[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [applicants, setApplicants] = useState<Record<string, Applicant[]>>({});
  const [loadingApplicants, setLoadingApplicants] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  // Confirm sheets
  const [acceptSheet, setAcceptSheet] = useState<{ open: boolean; app: Applicant | null; bookingId: string }>({ open: false, app: null, bookingId: '' });
  const [rejectSheet, setRejectSheet] = useState<{ open: boolean; app: Applicant | null; bookingId: string }>({ open: false, app: null, bookingId: '' });

  useEffect(() => {
    if (!user) return;
    const fetchBookings = async () => {
      const { data } = await supabase
        .from('bookings')
        .select('*, addresses(label, street, city, postal_code, state_province, country, property_type, num_bedrooms, has_pets, pet_type, pet_caged, instructions, contact_name, contact_phone, is_self), packages(name_en, name_pt)')
        .eq('customer_id', user.id)
        .in('status', ['posted', 'applied'])
        .order('created_at', { ascending: false });
      setBookings((data as BookingWithRelations[]) || []);
      setLoading(false);
    };
    fetchBookings();
  }, [user]);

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

      const profileMap = (profiles || []).reduce<Record<string, { first_name: string; last_name: string; avatar_url: string | null; years_experience: number | null; bio: string | null }>>((acc, p) => {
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

  const handleAccept = useCallback(async () => {
    const { app, bookingId } = acceptSheet;
    if (!app) return;
    setActionLoading(app.id);
    try {
      // 1. Accept this application
      const { error: e1 } = await supabase
        .from('job_applications')
        .update({ status: 'accepted' })
        .eq('id', app.id);
      if (e1) throw e1;

      // 2. Assign provider & update booking status
      const { error: e2 } = await supabase
        .from('bookings')
        .update({ provider_id: app.provider_id, status: 'accepted' })
        .eq('id', bookingId);
      if (e2) throw e2;

      // 3. Reject all other pending applications for this booking
      await supabase
        .from('job_applications')
        .update({ status: 'rejected' })
        .eq('booking_id', bookingId)
        .neq('id', app.id)
        .eq('status', 'pending');

      // Update local state
      setApplicants(prev => {
        const updated = (prev[bookingId] || []).map(a =>
          a.id === app.id ? { ...a, status: 'accepted' } : a.status === 'pending' ? { ...a, status: 'rejected' } : a
        );
        return { ...prev, [bookingId]: updated };
      });

      // Remove booking from list (it's no longer posted/applied)
      setBookings(prev => prev.filter(b => b.id !== bookingId));
      setExpandedId(null);

      toast.success(language === 'pt' ? 'Prestador aceite com sucesso!' : 'Provider accepted successfully!');
    } catch {
      toast.error(language === 'pt' ? 'Erro ao aceitar candidatura' : 'Failed to accept application');
    } finally {
      setActionLoading(null);
    }
  }, [acceptSheet, language]);

  const handleReject = useCallback(async () => {
    const { app, bookingId } = rejectSheet;
    if (!app) return;
    setActionLoading(app.id);
    try {
      const { error } = await supabase
        .from('job_applications')
        .update({ status: 'rejected' })
        .eq('id', app.id);
      if (error) throw error;

      setApplicants(prev => ({
        ...prev,
        [bookingId]: (prev[bookingId] || []).map(a =>
          a.id === app.id ? { ...a, status: 'rejected' } : a
        ),
      }));

      toast.success(language === 'pt' ? 'Candidatura rejeitada' : 'Application rejected');
    } catch {
      toast.error(language === 'pt' ? 'Erro ao rejeitar' : 'Failed to reject');
    } finally {
      setActionLoading(null);
    }
  }, [rejectSheet, language]);

  const formatDuration = (mins: number) => {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return h > 0 ? `${h}h${m > 0 ? ` ${m}m` : ''}` : `${m}m`;
  };

  const applicantStatusBadge = (status: string) => {
    if (status === 'accepted') return { color: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300', label: language === 'pt' ? 'Aceite' : 'Accepted' };
    if (status === 'rejected') return { color: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300', label: language === 'pt' ? 'Rejeitado' : 'Rejected' };
    return { color: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300', label: language === 'pt' ? 'Pendente' : 'Pending' };
  };

  return (
    <div className="min-h-[100dvh] bg-background pb-nav">
      <PortalHeader title={language === 'pt' ? 'Trabalhos Publicados' : 'Posted Jobs'} />

      <div className="px-5 pt-4">
        {/* Stats */}
        <div className="grid grid-cols-2 gap-3 mb-5">
          <div className="rounded-2xl bg-card border border-border p-4 text-center">
            <p className="text-2xl font-black text-foreground">{bookings.length}</p>
            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mt-0.5">
              {language === 'pt' ? 'Publicados' : 'Posted'}
            </p>
          </div>
          <div className="rounded-2xl bg-card border border-border p-4 text-center">
            <p className="text-2xl font-black text-primary">
              {Object.values(applicants).reduce((sum, arr) => sum + arr.length, 0) || '—'}
            </p>
            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mt-0.5">
              {language === 'pt' ? 'Candidaturas' : 'Applications'}
            </p>
          </div>
        </div>

        {/* Content */}
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map(i => (
              <div key={i} className="rounded-2xl border border-border bg-card p-4 space-y-3">
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-4 w-1/3" />
              </div>
            ))}
          </div>
        ) : bookings.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-muted mb-4">
              <Briefcase className="h-9 w-9 text-muted-foreground/40" />
            </div>
            <p className="text-lg font-black text-foreground mb-1 tracking-tight">
              {language === 'pt' ? 'Sem trabalhos publicados' : 'No posted jobs'}
            </p>
            <p className="text-sm text-muted-foreground mb-6 text-center max-w-[260px] leading-relaxed">
              {language === 'pt'
                ? 'Quando publicar um serviço, ele aparecerá aqui com as candidaturas'
                : 'When you post a service, it will appear here with applications'}
            </p>
            <button
              onClick={() => navigate('/customer/book')}
              className="inline-flex items-center gap-2 rounded-2xl bg-primary px-6 py-3.5 text-sm font-bold text-primary-foreground shadow-sm transition-all active:scale-95"
            >
              <Sparkles className="h-4 w-4" />
              {language === 'pt' ? 'Publicar serviço' : 'Post a service'}
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {bookings.map(booking => {
              const pkgName = booking.packages
                ? (language === 'pt' ? booking.packages.name_pt : booking.packages.name_en)
                : 'Booking';
              const addr = booking.addresses;
              const cfg = statusConfig[booking.status] || statusConfig.posted;
              const isExpanded = expandedId === booking.id;
              const apps = applicants[booking.id] || [];
              const pendingCount = apps.filter(a => a.status === 'pending').length;

              return (
                <div
                  key={booking.id}
                  className="rounded-2xl border border-border bg-card overflow-hidden transition-all"
                >
                  {/* Booking card */}
                  <button
                    onClick={() => toggleExpand(booking.id)}
                    className="w-full text-left p-4 transition-all active:bg-muted/50"
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div className="min-w-0 flex-1">
                        <p className="text-base font-black text-foreground tracking-tight truncate">
                          {pkgName}
                        </p>
                        <div className="flex items-center gap-1.5 mt-1">
                          <Badge
                            variant="secondary"
                            className={cn('rounded-full text-[10px] font-bold px-2.5 py-0.5 border-0', cfg.color)}
                          >
                            <span className={cn('h-1.5 w-1.5 rounded-full mr-1', cfg.dot)} />
                            {booking.status === 'posted'
                              ? (language === 'pt' ? 'Publicado' : 'Posted')
                              : (language === 'pt' ? 'Com candidaturas' : 'Has applicants')}
                          </Badge>
                        </div>
                      </div>
                      <div className="flex flex-col items-end shrink-0 ml-3">
                        <p className="text-lg font-black text-foreground">€{Number(booking.total_price).toFixed(2)}</p>
                        <div className="flex items-center gap-1 mt-1">
                          <Users className="h-3.5 w-3.5 text-primary" />
                          <span className="text-xs font-bold text-primary">
                            {applicants[booking.id]?.length ?? '…'}
                          </span>
                          <ChevronRight className={cn(
                            'h-4 w-4 text-muted-foreground/40 transition-transform ml-1',
                            isExpanded && 'rotate-90'
                          )} />
                        </div>
                      </div>
                    </div>

                    {/* Details row */}
                    <div className="flex items-center gap-4 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-primary/60" />
                        {format(parseISO(booking.scheduled_date), 'MMM d', { locale: language === 'pt' ? ptLocale : undefined })}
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

                  {/* Expanded applicants section */}
                  {isExpanded && (
                    <div className="border-t border-border bg-muted/30">
                      <div className="px-4 py-3">
                        <div className="flex items-center justify-between mb-3">
                          <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                            {language === 'pt' ? 'Candidaturas' : 'Applications'} ({apps.length})
                          </p>
                          {pendingCount > 0 && (
                            <Badge className="bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300 border-0 text-[10px] font-bold">
                              {pendingCount} {language === 'pt' ? 'pendentes' : 'pending'}
                            </Badge>
                          )}
                        </div>

                        {loadingApplicants === booking.id ? (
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
                        ) : apps.length === 0 ? (
                          <div className="py-6 text-center">
                            <Users className="h-8 w-8 text-muted-foreground/30 mx-auto mb-2" />
                            <p className="text-sm text-muted-foreground">
                              {language === 'pt' ? 'Nenhuma candidatura ainda' : 'No applications yet'}
                            </p>
                            <p className="text-xs text-muted-foreground/60 mt-0.5">
                              {language === 'pt' ? 'Os prestadores verão o seu trabalho em breve' : 'Providers will see your job soon'}
                            </p>
                          </div>
                        ) : (
                          <div className="space-y-2">
                            {apps.map(app => {
                              const profile = app.profile;
                              const initials = profile
                                ? `${profile.first_name?.[0] || ''}${profile.last_name?.[0] || ''}`.toUpperCase()
                                : '??';
                              const statusBadge = applicantStatusBadge(app.status);
                              const isPending = app.status === 'pending';
                              const isLoading = actionLoading === app.id;

                              return (
                                <div
                                  key={app.id}
                                  className={cn(
                                    'rounded-xl bg-card border border-border p-3 transition-opacity',
                                    isLoading && 'opacity-50 pointer-events-none'
                                  )}
                                >
                                  <div className="flex items-center gap-3">
                                    <Avatar className="h-11 w-11 border-2 border-border">
                                      <AvatarImage src={profile?.avatar_url || ''} />
                                      <AvatarFallback className="bg-muted text-muted-foreground text-sm font-bold">
                                        {initials}
                                      </AvatarFallback>
                                    </Avatar>

                                    <div className="flex-1 min-w-0">
                                      <p className="text-sm font-bold text-foreground truncate">
                                        {profile ? `${profile.first_name} ${profile.last_name}` : (language === 'pt' ? 'Prestador' : 'Provider')}
                                      </p>
                                      <div className="flex items-center gap-2 mt-0.5">
                                        {profile?.years_experience != null && (
                                          <span className="text-[11px] text-muted-foreground">
                                            {profile.years_experience} {language === 'pt' ? 'anos exp.' : 'yrs exp.'}
                                          </span>
                                        )}
                                        <Badge
                                          variant="secondary"
                                          className={cn('rounded-full text-[9px] font-bold px-2 py-0 border-0', statusBadge.color)}
                                        >
                                          {statusBadge.label}
                                        </Badge>
                                      </div>
                                    </div>

                                    {/* Action buttons */}
                                    {isPending ? (
                                      <div className="flex items-center gap-1.5 shrink-0">
                                        <button
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            setAcceptSheet({ open: true, app, bookingId: booking.id });
                                          }}
                                          className="flex items-center justify-center h-9 w-9 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300 transition-all active:scale-90 hover:bg-emerald-200"
                                          aria-label="Accept"
                                        >
                                          <CheckCircle2 className="h-4.5 w-4.5" />
                                        </button>
                                        <button
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            setRejectSheet({ open: true, app, bookingId: booking.id });
                                          }}
                                          className="flex items-center justify-center h-9 w-9 rounded-full bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300 transition-all active:scale-90 hover:bg-red-200"
                                          aria-label="Reject"
                                        >
                                          <XCircle className="h-4.5 w-4.5" />
                                        </button>
                                        <button
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            navigate(`/provider-profile/${app.provider_id}`);
                                          }}
                                          className="flex items-center justify-center h-9 w-9 rounded-full border border-border bg-card text-foreground transition-all active:scale-90 hover:bg-muted"
                                          aria-label="View profile"
                                        >
                                          <Eye className="h-4 w-4" />
                                        </button>
                                      </div>
                                    ) : (
                                      <button
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          navigate(`/provider-profile/${app.provider_id}`);
                                        }}
                                        className="flex items-center gap-1 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-semibold text-foreground transition-all active:scale-95 hover:bg-muted shrink-0"
                                      >
                                        <Eye className="h-3 w-3" />
                                        {language === 'pt' ? 'Ver' : 'View'}
                                      </button>
                                    )}
                                  </div>

                                  {app.message && (
                                    <p className="text-xs text-muted-foreground mt-2 pl-14 line-clamp-2 italic">
                                      "{app.message}"
                                    </p>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {/* View full details link */}
                        <button
                          onClick={() => navigate(`/customer/booking/${booking.id}`)}
                          className="w-full mt-3 flex items-center justify-center gap-2 rounded-xl bg-primary/5 border border-primary/20 py-2.5 text-sm font-semibold text-primary transition-all active:scale-[0.98]"
                        >
                          {language === 'pt' ? 'Ver detalhes completos' : 'View full details'}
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
      </div>

      {/* Accept confirmation sheet */}
      <MobileAlertSheet
        open={acceptSheet.open}
        onOpenChange={(open) => setAcceptSheet(prev => ({ ...prev, open }))}
        title={language === 'pt' ? 'Aceitar prestador?' : 'Accept provider?'}
        description={
          acceptSheet.app?.profile
            ? (language === 'pt'
              ? `${acceptSheet.app.profile.first_name} ${acceptSheet.app.profile.last_name} será atribuído(a) a este trabalho. Todas as outras candidaturas pendentes serão automaticamente rejeitadas.`
              : `${acceptSheet.app.profile.first_name} ${acceptSheet.app.profile.last_name} will be assigned to this job. All other pending applications will be automatically rejected.`)
            : ''
        }
        actionLabel={language === 'pt' ? 'Sim, aceitar' : 'Yes, accept'}
        cancelLabel={language === 'pt' ? 'Cancelar' : 'Cancel'}
        onAction={handleAccept}
      />

      {/* Reject confirmation sheet */}
      <MobileAlertSheet
        open={rejectSheet.open}
        onOpenChange={(open) => setRejectSheet(prev => ({ ...prev, open }))}
        title={language === 'pt' ? 'Rejeitar candidatura?' : 'Reject application?'}
        description={
          acceptSheet.app?.profile
            ? (language === 'pt'
              ? `Tem a certeza que deseja rejeitar ${rejectSheet.app?.profile?.first_name || ''}?`
              : `Are you sure you want to reject ${rejectSheet.app?.profile?.first_name || ''}?`)
            : ''
        }
        actionLabel={language === 'pt' ? 'Sim, rejeitar' : 'Yes, reject'}
        cancelLabel={language === 'pt' ? 'Cancelar' : 'Cancel'}
        onAction={handleReject}
        destructive
      />

      <BottomNav />
    </div>
  );
};

export default CustomerPostedJobs;
