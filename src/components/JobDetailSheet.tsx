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
import { Separator } from '@/components/ui/separator';
import UserProfileCard from '@/components/UserProfileCard';
import { useLanguage } from '@/i18n/LanguageContext';
import {
  Calendar, Clock, MapPin, Package, FileText, Timer,
  Home, Building2, PawPrint, BedDouble, Send, CheckCircle,
  Lock, Hash, CalendarClock, Navigation,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { format, parseISO } from 'date-fns';
import { pt } from 'date-fns/locale';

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
  extras: any;
  created_at: string;
  customer_id: string;
  addresses?: JobAddress | null;
  packages?: JobPackage | null;
  customer_profile?: CustomerProfile | null;
}

interface JobDetailSheetProps {
  job: JobData | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  applied: boolean;
  isAccepted?: boolean;
  onApply: () => void;
}

const statusColors: Record<string, string> = {
  posted: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  applied: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
  accepted: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
  in_progress: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
  completed: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
  cancelled: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
};

const JobDetailSheet = ({ job, open, onOpenChange, applied, isAccepted = false, onApply }: JobDetailSheetProps) => {
  const { language, t } = useLanguage();

  if (!job) return null;

  const pkgName = job.packages
    ? language === 'pt' ? job.packages.name_pt : job.packages.name_en
    : '';
  const addr = job.addresses;
  const extras = Array.isArray(job.extras) ? job.extras : [];
  const profile = job.customer_profile;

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
      return format(d, "MMM d, yyyy 'at' HH:mm", { locale: language === 'pt' ? pt : undefined });
    } catch { return ts; }
  };

  const statusLabel = t(`status_${job.status}` as any) || job.status;

  return (
    <MobileSheet open={open} onOpenChange={onOpenChange}>
      <MobileSheetContent>
        {/* ── Header ── */}
        <MobileSheetHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Badge className={cn('rounded-full text-[11px] font-semibold border-0', statusColors[job.status] || 'bg-muted text-muted-foreground')}>
                {statusLabel}
              </Badge>
              <MobileSheetTitle className="text-base">{pkgName}</MobileSheetTitle>
            </div>
            <p className="text-xl font-extrabold text-primary">€{Number(job.total_price).toFixed(2)}</p>
          </div>
        </MobileSheetHeader>

        <MobileSheetBody>
          <div className="space-y-5 pb-4">

            {/* ── Section: Customer ── */}
            {profile && (
              <Section label={language === 'pt' ? 'Cliente' : 'Customer'}>
                <UserProfileCard
                  firstName={profile.first_name}
                  lastName={profile.last_name}
                  avatarUrl={profile.avatar_url}
                  phone={profile.phone}
                  email={profile.email}
                  isRevealed={isAccepted}
                />
              </Section>
            )}

            {/* ── Section: Property ── */}
            {addr && (
              <Section label={language === 'pt' ? 'Propriedade' : 'Property'}>
                <div className="space-y-3">
                  {/* Map */}
                  <AddressMap street={addr.street} city={addr.city} postalCode={addr.postal_code} />

                  <DetailRow icon={MapPin} label={language === 'pt' ? 'Endereço' : 'Address'} value={`${addr.street}, ${addr.city}${addr.postal_code ? `, ${addr.postal_code}` : ''}${addr.state_province ? `, ${addr.state_province}` : ''}${addr.country ? ` (${addr.country})` : ''}`} />
                  <DetailRow
                    icon={addr.property_type === 'house' ? Home : Building2}
                    label={language === 'pt' ? 'Tipo' : 'Type'}
                    value={language === 'pt' ? (addr.property_type === 'house' ? 'Moradia' : 'Apartamento') : (addr.property_type === 'house' ? 'House' : 'Apartment')}
                  />
                  <DetailRow icon={BedDouble} label={language === 'pt' ? 'Quartos' : 'Bedrooms'} value={getBedroomLabel(addr.num_bedrooms)} />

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

                  {/* Contact info for on-site contact */}
                  {addr.is_self === false && addr.contact_name && (
                    <DetailRow icon={Navigation} label={language === 'pt' ? 'Contacto no local' : 'On-site Contact'} value={`${addr.contact_name}${addr.contact_phone ? ` · ${addr.contact_phone}` : ''}`} />
                  )}

                  {/* Instructions — locked until accepted */}
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-muted">
                      {isAccepted ? <FileText className="h-4 w-4 text-primary" /> : <Lock className="h-4 w-4 text-muted-foreground/50" />}
                    </div>
                    <div className="min-w-0">
                      <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">
                        {language === 'pt' ? 'Instruções' : 'Instructions'}
                      </p>
                      {isAccepted && addr.instructions ? (
                        <p className="text-sm font-medium text-foreground">{addr.instructions}</p>
                      ) : (
                        <p className="text-sm text-muted-foreground/50 italic">
                          {language === 'pt' ? 'Visível após aceitação' : 'Visible after acceptance'}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </Section>
            )}

            {/* ── Section: Booking Details ── */}
            <Section label={language === 'pt' ? 'Detalhes da Reserva' : 'Booking Details'}>
              <div className="space-y-3">
                <DetailRow icon={Calendar} label={language === 'pt' ? 'Data' : 'Date'} value={formatScheduledDate(job.scheduled_date)} />
                <DetailRow icon={Clock} label={language === 'pt' ? 'Hora' : 'Time'} value={job.scheduled_time} />
                <DetailRow icon={Timer} label={language === 'pt' ? 'Duração' : 'Duration'} value={formatDuration(job.total_time_minutes)} />

                {extras.length > 0 && (
                  <div>
                    <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider mb-2 ml-11">Extras</p>
                    <div className="flex flex-wrap gap-2 ml-11">
                      {extras.map((extra: any, i: number) => (
                        <Badge key={i} variant="outline" className="rounded-full text-xs font-medium px-3 py-1">
                          {typeof extra === 'string' ? extra : extra?.name || `Extra ${i + 1}`}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {job.notes && (
                  <DetailRow icon={FileText} label={language === 'pt' ? 'Notas' : 'Notes'} value={job.notes} />
                )}
              </div>
            </Section>

            {/* ── Section: Reference ── */}
            <Section label={language === 'pt' ? 'Referência' : 'Reference'}>
              <div className="space-y-3">
                <DetailRow icon={Hash} label={language === 'pt' ? 'Referência' : 'Booking ID'} value={job.id.slice(0, 8).toUpperCase()} />
                <DetailRow icon={CalendarClock} label={language === 'pt' ? 'Criado em' : 'Created'} value={formatCreatedAt(job.created_at)} />
              </div>
            </Section>
          </div>
        </MobileSheetBody>

        <MobileSheetFooter>
          {applied ? (
            <Badge variant="secondary" className="w-full justify-center py-3 text-sm bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 rounded-xl">
              <CheckCircle className="h-4 w-4 mr-2" />
              {language === 'pt' ? 'Candidatura enviada' : 'Application sent'}
            </Badge>
          ) : (
            <Button onClick={onApply} className="w-full rounded-xl gap-2 py-6 text-base font-semibold">
              <Send className="h-4 w-4" />
              {language === 'pt' ? 'Candidatar-se' : 'Apply for Job'}
            </Button>
          )}
        </MobileSheetFooter>
      </MobileSheetContent>
    </MobileSheet>
  );
};

/* ── Section wrapper ── */
const Section = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div>
    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">{label}</p>
    <Separator className="mb-3" />
    {children}
  </div>
);

/* ── Detail row ── */
const DetailRow = ({ icon: Icon, label, value }: { icon: React.ElementType; label: string; value: string }) => (
  <div className="flex items-start gap-3">
    <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary/10">
      <Icon className="h-4 w-4 text-primary" />
    </div>
    <div className="min-w-0">
      <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">{label}</p>
      <p className="text-sm font-medium text-foreground">{value}</p>
    </div>
  </div>
);

/* ── Address Map (OpenStreetMap) ── */
const AddressMap = ({ street, city, postalCode }: { street: string; city: string; postalCode?: string }) => {
  const query = encodeURIComponent(`${street}, ${city}${postalCode ? ` ${postalCode}` : ''}`);
  return (
    <div className="rounded-2xl overflow-hidden border border-border mb-1">
      <iframe
        title="Location map"
        width="100%"
        height="180"
        style={{ border: 0 }}
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
        src={`https://www.openstreetmap.org/export/embed.html?bbox=&layer=mapnik&marker=&mlat=&mlon=`}
        // We use Nominatim-based static map instead
        className="hidden"
      />
      <iframe
        title="Location map"
        width="100%"
        height="180"
        style={{ border: 0 }}
        loading="lazy"
        src={`https://maps.google.com/maps?q=${query}&t=&z=15&ie=UTF8&iwloc=&output=embed`}
        className="hidden"
      />
      {/* Leaflet-free static map tile approach */}
      <div className="relative w-full h-[180px] bg-muted">
        <img
          src={`https://staticmap.thisplace.tools/staticmap?center=${query}&zoom=15&size=600x360&markers=${query}`}
          alt="Map"
          className="hidden"
        />
        {/* Using a free tile-based embed */}
        <iframe
          title="Location"
          width="100%"
          height="180"
          style={{ border: 0 }}
          loading="lazy"
          allowFullScreen
          src={`https://www.openstreetmap.org/export/embed.html?bbox=&layer=mapnik`}
          className="hidden"
        />
        {/* Final approach: clean OSM iframe with search */}
        <iframe
          title="Location"
          width="100%"
          height="100%"
          style={{ border: 0 }}
          loading="lazy"
          src={`https://nominatim.openstreetmap.org/ui/search.html?q=${query}`}
          className="hidden"
        />
        {/* Simple reliable approach with Google Maps embed (free) */}
        <iframe
          title="Map"
          width="100%"
          height="100%"
          style={{ border: 0 }}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          src={`https://maps.google.com/maps?q=${query}&z=15&output=embed`}
        />
      </div>
    </div>
  );
};

export default JobDetailSheet;
