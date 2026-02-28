import { useState, useEffect } from 'react';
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
import { useLanguage } from '@/i18n/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Calendar, Clock, MapPin, Package, FileText, Hash, Timer, User, CheckCircle, XCircle, Loader2 } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { cn } from '@/lib/utils';

interface BookingAddress {
  label: string;
  street: string;
  city: string;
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
  extras: any;
  created_at: string;
  customer_id?: string;
  addresses: BookingAddress | null;
  packages: BookingPackage | null;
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
  const [accepting, setAccepting] = useState<string | null>(null);
  const [customerProfile, setCustomerProfile] = useState<{ first_name: string; last_name: string; avatar_url: string | null; phone: string | null } | null>(null);

  const isCustomerOwner = role === 'customer' && booking?.customer_id === user?.id;
  const isProvider = role === 'provider';
  const showApplicants = isCustomerOwner && booking && ['posted', 'applied'].includes(booking.status);
  const isAcceptedOrPast = booking ? ['accepted', 'in_progress', 'completed'].includes(booking.status) : false;

  useEffect(() => {
    if (!open || !booking) {
      setCustomerProfile(null);
      return;
    }

    // Fetch customer profile for provider view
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

  if (!booking) return null;

  const cfg = statusConfig[booking.status] || statusConfig.posted;
  const pkgName = booking.packages
    ? language === 'pt' ? booking.packages.name_pt : booking.packages.name_en
    : '';
  const addr = booking.addresses;
  const extras = Array.isArray(booking.extras) ? booking.extras : [];

  const handleAccept = async (applicationId: string, providerId: string) => {
    setAccepting(applicationId);

    // Accept this application
    const { error: appErr } = await supabase
      .from('job_applications')
      .update({ status: 'accepted' })
      .eq('id', applicationId);

    if (appErr) {
      toast({ title: language === 'pt' ? 'Erro' : 'Error', description: appErr.message, variant: 'destructive' });
      setAccepting(null);
      return;
    }

    // Reject others
    await supabase
      .from('job_applications')
      .update({ status: 'rejected' })
      .eq('booking_id', booking.id)
      .neq('id', applicationId);

    // Update booking
    await supabase
      .from('bookings')
      .update({ provider_id: providerId, status: 'accepted' })
      .eq('id', booking.id);

    toast({ title: language === 'pt' ? 'Prestador aceite!' : 'Provider accepted!' });
    setAccepting(null);
    onOpenChange(false);
    onBookingUpdated?.();
  };

  return (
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
          {/* Price highlight */}
          <div className="mb-5 rounded-2xl bg-primary/5 p-4 text-center">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1">
              {language === 'pt' ? 'Total' : 'Total'}
            </p>
            <p className="text-3xl font-extrabold text-primary">
              €{Number(booking.total_price).toFixed(2)}
            </p>
          </div>

          {/* Customer Profile for Provider */}
          {isProvider && customerProfile && (
            <div className="mb-5">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                {language === 'pt' ? 'Cliente' : 'Customer'}
              </p>
              <UserProfileCard
                firstName={customerProfile.first_name}
                lastName={customerProfile.last_name}
                avatarUrl={customerProfile.avatar_url}
                phone={customerProfile.phone}
                isRevealed={isAcceptedOrPast}
              />
            </div>
          )}

          {/* Details grid */}
          <div className="space-y-4 pb-4">
            {pkgName && (
              <DetailRow icon={Package} label={language === 'pt' ? 'Pacote' : 'Package'} value={pkgName} />
            )}
            <DetailRow
              icon={Calendar}
              label={language === 'pt' ? 'Data' : 'Date'}
              value={format(parseISO(booking.scheduled_date), 'EEEE, MMM d, yyyy')}
            />
            <DetailRow icon={Clock} label={language === 'pt' ? 'Hora' : 'Time'} value={booking.scheduled_time} />
            <DetailRow
              icon={Timer}
              label={language === 'pt' ? 'Duração' : 'Duration'}
              value={`${Math.floor(booking.total_time_minutes / 60)}h ${booking.total_time_minutes % 60}m`}
            />
            {addr && (
              <DetailRow
                icon={MapPin}
                label={language === 'pt' ? 'Endereço' : 'Address'}
                value={`${addr.label} — ${addr.street}, ${addr.city}`}
              />
            )}

            {extras.length > 0 && (
              <>
                <Separator className="my-2" />
                <div>
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                    {language === 'pt' ? 'Extras' : 'Extras'}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {extras.map((extra: any, i: number) => (
                      <Badge key={i} variant="outline" className="rounded-full text-xs font-medium px-3 py-1">
                        {typeof extra === 'string' ? extra : extra?.name || `Extra ${i + 1}`}
                      </Badge>
                    ))}
                  </div>
                </div>
              </>
            )}

            {booking.notes && (
              <>
                <Separator className="my-2" />
                <DetailRow icon={FileText} label={language === 'pt' ? 'Notas' : 'Notes'} value={booking.notes} />
              </>
            )}

            {/* Applicants section for customer */}
            {showApplicants && (
              <>
                <Separator className="my-2" />
                <div>
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                    {language === 'pt' ? 'Candidatos' : 'Applicants'}
                  </p>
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
                                  {p?.ok_with_pets && <span>· 🐾</span>}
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
                                className="flex-1 rounded-lg gap-1"
                                onClick={() => navigate(`/provider-profile/${app.provider_id}`)}
                              >
                                <User className="h-3.5 w-3.5" />
                                {language === 'pt' ? 'Ver Perfil' : 'View Profile'}
                              </Button>
                              <Button
                                size="sm"
                                className="flex-1 rounded-lg gap-1"
                                disabled={accepting !== null}
                                onClick={() => handleAccept(app.id, app.provider_id)}
                              >
                                {accepting === app.id ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <CheckCircle className="h-3.5 w-3.5" />
                                )}
                                {language === 'pt' ? 'Aceitar' : 'Accept'}
                              </Button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </>
            )}

            <Separator className="my-2" />
            <DetailRow
              icon={Hash}
              label={language === 'pt' ? 'Referência' : 'Reference'}
              value={booking.id.slice(0, 8).toUpperCase()}
              muted
            />
            <DetailRow
              icon={Calendar}
              label={language === 'pt' ? 'Criado em' : 'Created'}
              value={format(parseISO(booking.created_at), 'MMM d, yyyy')}
              muted
            />
          </div>
        </MobileSheetBody>
      </MobileSheetContent>
    </MobileSheet>
  );
};

const DetailRow = ({
  icon: Icon,
  label,
  value,
  muted,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
  muted?: boolean;
}) => (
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

export default BookingDetailSheet;
