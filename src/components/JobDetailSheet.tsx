import {
  MobileSheet,
  MobileSheetContent,
  MobileSheetHeader,
  MobileSheetTitle,
  MobileSheetBody,
  MobileSheetFooter,
} from '@/components/ui/mobile-sheet';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import UserProfileCard from '@/components/UserProfileCard';
import { useLanguage } from '@/i18n/LanguageContext';
import {
  Calendar, Clock, MapPin, Package, FileText, Timer,
  Home, Building2, PawPrint, BedDouble, Send, CheckCircle,
  Lock, Hash, CalendarClock, Navigation, ExternalLink, Repeat,
  Percent, CalendarRange,
} from 'lucide-react';
import { cn, formatTime12h } from '@/lib/utils';
import { format, parseISO } from 'date-fns';
import { pt } from 'date-fns/locale';

/* ── Types ── */
interface JobAddress {
  label: string;
  street: string;
  city: string;
  postal_code?: string;
  state_province?: string | null;
  country?: string | null;
  property_type: string;
  num_bedrooms: number;
  has_pets: boolean;
  pet_type?: string | null;
  pet_caged?: boolean | null;
  instructions?: string | null;
  contact_name?: string | null;
  contact_phone?: string | null;
  is_self?: boolean;
}

interface JobPackage {
  name_en: string;
  name_pt: string;
  base_time_minutes: number;
}

interface CustomerProfile {
  first_name: string;
  last_name: string;
  avatar_url: string | null;
  phone?: string | null;
  email?: string | null;
}

interface JobData {
  id: string;
  status: string;
  scheduled_date: string;
  scheduled_time: string;
  total_price: number;
  total_time_minutes: number;
  notes: string | null;
  extras: unknown;
  created_at: string;
  customer_id: string;
  schedule_id?: string | null;
  addresses?: JobAddress | null;
  packages?: JobPackage | null;
  customer_profile?: CustomerProfile | null;
  recurring_schedules?: {
    frequency: string;
    start_date: string;
    end_date: string | null;
    preferred_day: number;
    preferred_time: string;
    discount_percent: number;
    status: string;
  } | null;
}

interface JobDetailSheetProps {
  job: JobData | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  applied: boolean;
  isAccepted?: boolean;
  onApply: () => void;
}

/* ── Status config using design tokens ── */
const statusConfig: Record<string, { bg: string; text: string }> = {
  posted: { bg: 'bg-primary/10', text: 'text-primary' },
  applied: { bg: 'bg-accent', text: 'text-accent-foreground' },
  accepted: { bg: 'bg-primary/15', text: 'text-primary' },
  on_the_way: { bg: 'bg-primary/10', text: 'text-primary' },
  arrived: { bg: 'bg-primary/15', text: 'text-primary' },
  job_started: { bg: 'bg-accent', text: 'text-accent-foreground' },
  in_progress: { bg: 'bg-accent', text: 'text-accent-foreground' },
  completed: { bg: 'bg-primary/10', text: 'text-primary' },
  cancelled: { bg: 'bg-destructive/10', text: 'text-destructive' },
};

const JobDetailSheet = ({ job, open, onOpenChange, applied, isAccepted = false, onApply }: JobDetailSheetProps) => {
  const { language, t } = useLanguage();

  if (!job) return null;

  const pkgName = job.packages
    ? language === 'pt' ? job.packages.name_pt : job.packages.name_en
    : '';
  const addr = job.addresses;
  const extras = Array.isArray(job.extras) ? (job.extras as Array<string | Record<string, unknown>>) : [];
  const profile = job.customer_profile;
  const isRecurring = !!job.recurring_schedules?.frequency;
  const frequencyLabel = isRecurring
    ? job.recurring_schedules!.frequency === 'weekly' ? (language === 'pt' ? 'Semanal' : 'Weekly')
    : job.recurring_schedules!.frequency === 'biweekly' ? (language === 'pt' ? 'Quinzenal' : 'Bi-weekly')
    : (language === 'pt' ? 'Mensal' : 'Monthly')
    : '';
  const statusStyle = statusConfig[job.status] || { bg: 'bg-muted', text: 'text-muted-foreground' };

  const formatDuration = (mins: number) => {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return h > 0 ? `${h}h ${m > 0 ? `${m}m` : ''}` : `${m}m`;
  };

  const getBedroomLabel = (num: number) => {
    if (num === 0) return language === 'pt' ? 'Estúdio / T0' : 'Bachelor / Studio';
    return `${num} ${language === 'pt' ? 'quartos' : 'beds'}`;
  };

  const formatScheduledDate = (dateStr: string) => {
    try {
      const d = parseISO(dateStr);
      return format(d, 'EEEE, MMM d, yyyy', { locale: language === 'pt' ? pt : undefined });
    } catch { return dateStr; }
  };

  const formatCreatedAt = (ts: string) => {
    try {
      const d = parseISO(ts);
      return format(d, "MMM d, yyyy 'at' h:mm a", { locale: language === 'pt' ? pt : undefined });
    } catch { return ts; }
  };

  const statusLabel = t(`status_${job.status}` as any) || job.status;

  const openDirections = () => {
    if (!addr) return;
    const query = encodeURIComponent(`${addr.street}, ${addr.city}${addr.postal_code ? ` ${addr.postal_code}` : ''}`);
    window.open(`https://www.google.com/maps/search/?api=1&query=${query}`, '_blank');
  };

  return (
    <MobileSheet open={open} onOpenChange={onOpenChange}>
      <MobileSheetContent>
        {/* ── 1. Hero Header ── */}
        <MobileSheetHeader>
          <div className="space-y-3">
            <div className="flex items-start justify-between">
              <div className="space-y-1.5">
                <Badge className={cn('rounded-full text-[11px] font-bold border-0 px-3 py-1', statusStyle.bg, statusStyle.text)}>
                  {statusLabel}
                </Badge>
                <MobileSheetTitle className="text-xl font-bold tracking-tight">{pkgName}</MobileSheetTitle>
              </div>
              <p className="text-2xl font-black text-primary tracking-tight">€{Number(job.total_price).toFixed(2)}</p>
            </div>
            {/* Date / Time chips */}
            <div className="flex gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-xs font-semibold text-foreground">
                <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                {formatScheduledDate(job.scheduled_date)}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-xs font-semibold text-foreground">
                <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                {formatTime12h(job.scheduled_time)}
              </span>
            </div>
          </div>
        </MobileSheetHeader>

        <MobileSheetBody>
          <div className="space-y-4 pb-4">

            {/* ── 2. Customer Card Section ── */}
            {profile && (
              <CardSection label={language === 'pt' ? 'Cliente' : 'Customer'}>
                <UserProfileCard
                  firstName={profile.first_name}
                  lastName={profile.last_name}
                  avatarUrl={profile.avatar_url}
                  phone={profile.phone}
                  email={profile.email}
                  isRevealed={isAccepted}
                  className="border-0 bg-transparent p-0"
                />
              </CardSection>
            )}

            {/* ── 3. Property Card Section (with static map replacement) ── */}
            {addr && (
              <CardSection label={language === 'pt' ? 'Propriedade' : 'Property'}>
                <div className="space-y-4">
                  {/* Address card with directions button instead of iframe */}
                  <div className="rounded-xl bg-muted/50 p-3.5">
                    <div className="flex items-start gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-primary/10">
                        <MapPin className="h-5 w-5 text-primary" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-foreground">{addr.street}</p>
                        <p className="text-xs text-muted-foreground">
                          {addr.city}{addr.postal_code ? `, ${addr.postal_code}` : ''}
                          {addr.state_province ? `, ${addr.state_province}` : ''}
                        </p>
                      </div>
                      <button
                        onClick={openDirections}
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground active:scale-[0.95] transition-transform"
                      >
                        <ExternalLink className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {/* Property details */}
                  <div className="grid grid-cols-2 gap-3">
                    <DetailChip
                      icon={addr.property_type === 'house' ? Home : Building2}
                      label={language === 'pt' ? (addr.property_type === 'house' ? 'Moradia' : 'Apartamento') : (addr.property_type === 'house' ? 'House' : 'Apartment')}
                    />
                    <DetailChip
                      icon={BedDouble}
                      label={getBedroomLabel(addr.num_bedrooms)}
                    />
                  </div>

                  {/* Pets warning */}
                  {addr.has_pets && (
                    <div className="flex items-center gap-3 rounded-xl bg-destructive/5 p-3.5">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-destructive/10">
                        <PawPrint className="h-5 w-5 text-destructive" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-destructive">
                          {language === 'pt' ? 'Tem animais' : 'Has Pets'}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {addr.pet_type || (language === 'pt' ? 'Tipo não especificado' : 'Type not specified')}
                          {addr.pet_caged && (language === 'pt' ? ' · Contido' : ' · Caged')}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* On-site contact */}
                  {addr.is_self === false && addr.contact_name && (
                    <DetailRow icon={Navigation} label={language === 'pt' ? 'Contacto no local' : 'On-site Contact'} value={`${addr.contact_name}${addr.contact_phone ? ` · ${addr.contact_phone}` : ''}`} />
                  )}

                  {/* Instructions — locked until accepted */}
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-muted">
                      {isAccepted ? <FileText className="h-5 w-5 text-primary" /> : <Lock className="h-5 w-5 text-muted-foreground/40" />}
                    </div>
                    <div className="min-w-0 pt-1">
                      <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                        {language === 'pt' ? 'Instruções' : 'Instructions'}
                      </p>
                      {isAccepted && addr.instructions ? (
                        <p className="text-sm font-medium text-foreground mt-0.5">{addr.instructions}</p>
                      ) : (
                        <p className="text-sm text-muted-foreground/40 italic mt-0.5">
                          {language === 'pt' ? 'Visível após aceitação' : 'Visible after acceptance'}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </CardSection>
            )}

            {/* ── 4. Recurring Schedule (if applicable) ── */}
            {isRecurring && (() => {
              const sched = job.recurring_schedules!;
              const dayNames = language === 'pt'
                ? ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']
                : ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
              const prefDay = dayNames[sched.preferred_day] || '';
              const startFormatted = (() => { try { return format(parseISO(sched.start_date), 'MMM d, yyyy', { locale: language === 'pt' ? pt : undefined }); } catch { return sched.start_date; } })();
              const endFormatted = sched.end_date ? (() => { try { return format(parseISO(sched.end_date), 'MMM d, yyyy', { locale: language === 'pt' ? pt : undefined }); } catch { return sched.end_date; } })() : (language === 'pt' ? 'Sem fim definido' : 'No end date');

              return (
                <CardSection label={language === 'pt' ? 'Horário Recorrente' : 'Recurring Schedule'}>
                  <div className="space-y-4">
                    {/* Frequency badge hero */}
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-accent">
                        <Repeat className="h-5 w-5 text-accent-foreground" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-foreground">{frequencyLabel}</p>
                        <p className="text-xs text-muted-foreground">
                          {language === 'pt' ? 'Este trabalho faz parte de um horário recorrente' : 'This job is part of a recurring schedule'}
                        </p>
                      </div>
                      {sched.discount_percent > 0 && (
                        <Badge className="bg-primary/10 text-primary border-0 text-[11px] font-bold rounded-full px-2.5 py-1 gap-1">
                          <Percent className="h-3 w-3" />
                          {sched.discount_percent}% {language === 'pt' ? 'desc.' : 'off'}
                        </Badge>
                      )}
                    </div>

                    {/* Schedule details grid */}
                    <div className="grid grid-cols-2 gap-3">
                      <DetailChip icon={Calendar} label={`${language === 'pt' ? 'Dia' : 'Day'}: ${prefDay}`} />
                      <DetailChip icon={Clock} label={formatTime12h(sched.preferred_time)} />
                    </div>

                    {/* Date range */}
                    <div className="flex items-start gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-primary/10">
                        <CalendarRange className="h-5 w-5 text-primary" />
                      </div>
                      <div className="min-w-0 pt-1">
                        <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                          {language === 'pt' ? 'Período' : 'Period'}
                        </p>
                        <p className="text-sm font-medium text-foreground mt-0.5">
                          {startFormatted} → {endFormatted}
                        </p>
                      </div>
                    </div>
                  </div>
                </CardSection>
              );
            })()}

            {/* ── 5. Schedule & Extras Card Section ── */}
            <CardSection label={language === 'pt' ? 'Detalhes da Reserva' : 'Booking Details'}>
              <div className="space-y-4">
                <DetailRow icon={Timer} label={language === 'pt' ? 'Duração' : 'Duration'} value={formatDuration(job.total_time_minutes)} />

                {extras.length > 0 && (
                  <div>
                    <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider mb-2 ml-[52px]">Extras</p>
                    <div className="flex flex-wrap gap-2 ml-[52px]">
                      {extras.map((extra, i: number) => (
                        <Badge key={i} variant="outline" className="rounded-full text-xs font-semibold px-3 py-1.5 border-border">
                          {typeof extra === 'string' ? extra : (extra as Record<string, unknown>)?.name as string || `Extra ${i + 1}`}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {job.notes && (
                  <DetailRow icon={FileText} label={language === 'pt' ? 'Notas' : 'Notes'} value={job.notes} />
                )}
              </div>
            </CardSection>

            {/* ── 5. Reference Card Section ── */}
            <CardSection label={language === 'pt' ? 'Referência' : 'Reference'}>
              <div className="space-y-3">
                <DetailRow icon={Hash} label={language === 'pt' ? 'Referência' : 'Booking ID'} value={job.id.slice(0, 8).toUpperCase()} />
                <DetailRow icon={CalendarClock} label={language === 'pt' ? 'Criado em' : 'Created'} value={formatCreatedAt(job.created_at)} />
              </div>
            </CardSection>
          </div>
        </MobileSheetBody>

        {/* ── 6. Sticky Footer with shadow ── */}
        <MobileSheetFooter>
          {applied ? (
            <div className="flex items-center justify-center gap-2 w-full rounded-2xl bg-primary/10 py-4 text-sm font-bold text-primary">
              <CheckCircle className="h-5 w-5" />
              {language === 'pt' ? 'Candidatura enviada' : 'Application sent'}
            </div>
          ) : (
            <Button onClick={onApply} className="w-full rounded-2xl gap-2 py-6 text-base font-bold tracking-tight active:scale-[0.97] transition-transform">
              <Send className="h-5 w-5" />
              {language === 'pt' ? 'Candidatar-se' : 'Apply for Job'}
            </Button>
          )}
        </MobileSheetFooter>
      </MobileSheetContent>
    </MobileSheet>
  );
};

/* ── Card Section wrapper (iOS Settings style) ── */
const CardSection = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div>
    <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider mb-2 px-1">{label}</p>
    <div className="rounded-2xl border border-border bg-card p-4">
      {children}
    </div>
  </div>
);

/* ── Detail row with enhanced 10x10 touch targets ── */
const DetailRow = ({ icon: Icon, label, value }: { icon: React.ElementType; label: string; value: string }) => (
  <div className="flex items-start gap-3">
    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-primary/10">
      <Icon className="h-5 w-5 text-primary" />
    </div>
    <div className="min-w-0 pt-1">
      <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">{label}</p>
      <p className="text-sm font-medium text-foreground mt-0.5">{value}</p>
    </div>
  </div>
);

/* ── Detail chip (compact property info) ── */
const DetailChip = ({ icon: Icon, label }: { icon: React.ElementType; label: string }) => (
  <div className="flex items-center gap-2.5 rounded-xl bg-muted/50 p-3">
    <Icon className="h-4 w-4 text-muted-foreground" />
    <span className="text-sm font-semibold text-foreground">{label}</span>
  </div>
);

export default JobDetailSheet;
