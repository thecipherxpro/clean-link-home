import { Badge } from '@/components/ui/badge';
import {
  Calendar, Clock, Timer, MapPin, Package, FileText,
  Home, Building2, BedDouble, PawPrint, Hash, CalendarClock, StickyNote,
} from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { pt as ptLocale } from 'date-fns/locale';
import { formatTime12h } from '@/lib/utils';
import { cn } from '@/lib/utils';
import { statusConfig } from '@/lib/booking-types';

export interface BookingFull {
  id: string;
  status: string;
  scheduled_date: string;
  scheduled_time: string;
  total_price: number;
  total_time_minutes: number;
  extra_time_minutes: number;
  notes: string | null;
  extras: any;
  created_at: string;
  customer_id: string;
  provider_id: string | null;
  address_id: string;
  package_id: string;
  completion_photo_url: string | null;
  job_started_at: string | null;
  schedule_id: string | null;
  addresses: {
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
  } | null;
  packages: {
    name_en: string;
    name_pt: string;
    base_price: number;
    base_time_minutes: number;
  } | null;
}

export interface PersonProfile {
  first_name: string;
  last_name: string;
  avatar_url: string | null;
  phone: string | null;
}

export const formatDuration = (mins: number) => {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? `${h}h${m > 0 ? ` ${m}m` : ''}` : `${m}m`;
};

export const getBedroomLabel = (num: number, pt: boolean) => {
  if (num === 0) return pt ? 'Estúdio / T0' : 'Bachelor / Studio';
  return `${num} ${pt ? 'quartos' : 'beds'}`;
};

/* ── Map Section ── */
export const MapSection = ({ street, city, postalCode }: { street: string; city: string; postalCode?: string }) => {
  const query = encodeURIComponent(`${street}, ${city}${postalCode ? ` ${postalCode}` : ''}`);
  return (
    <div className="w-full h-[160px] bg-muted rounded-2xl overflow-hidden border border-border">
      <iframe
        title="Map"
        width="100%"
        height="100%"
        style={{ border: 0 }}
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
        src={`https://www.google.com/maps?q=${query}&z=15&output=embed`}
      />
    </div>
  );
};

/* ── Status Badge ── */
export const StatusBadge = ({ status, language }: { status: string; language: string }) => {
  const cfg = statusConfig[status] || statusConfig.posted;
  return (
    <Badge variant="secondary" className={cn('rounded-full text-xs font-semibold px-3 py-1 border-0', cfg.color)}>
      <span className={cn('h-1.5 w-1.5 rounded-full mr-1.5', cfg.dot)} />
      {language === 'pt' ? cfg.label_pt : cfg.label_en}
    </Badge>
  );
};

/* ── Section Title ── */
export const SectionTitle = ({ icon, label }: { icon?: React.ReactNode; label: string }) => (
  <div className="flex items-center gap-2 mb-4">
    {icon && <span className="text-muted-foreground">{icon}</span>}
    <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">{label}</p>
  </div>
);

/* ── Icon Info Row ── */
export const IconInfoRow = ({ icon, label, value, className }: { icon: React.ReactNode; label: string; value: React.ReactNode; className?: string }) => (
  <div className={cn('flex items-start gap-3', className)}>
    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted/60 mt-0.5">
      {icon}
    </div>
    <div className="flex-1 min-w-0">
      <p className="text-[11px] text-muted-foreground leading-tight">{label}</p>
      <div className="text-[13px] font-semibold text-foreground leading-snug mt-0.5">{value}</div>
    </div>
  </div>
);

/* ── Divider ── */
export const SectionDivider = () => (
  <div className="h-[6px] bg-muted/40 -mx-5 my-5" />
);

/* ── Receipt Row ── */
export const ReceiptRow = ({ label, value, bold }: { label: string; value: string; bold?: boolean }) => (
  <div className="flex justify-between items-center">
    <p className={cn('text-sm', bold ? 'font-bold text-foreground' : 'text-muted-foreground')}>{label}</p>
    <p className={cn('text-sm', bold ? 'font-black text-foreground' : 'font-medium text-foreground')}>{value}</p>
  </div>
);

/* ── Service Details Section ── */
export const ServiceDetailsSection = ({ booking, language }: { booking: BookingFull; language: string }) => {
  const pt = language === 'pt';
  const pkgName = booking.packages ? (pt ? booking.packages.name_pt : booking.packages.name_en) : 'Booking';
  const extras = Array.isArray(booking.extras) ? booking.extras : [];

  return (
    <div className="px-5">
      <SectionTitle icon={<Package className="h-3.5 w-3.5" />} label={pt ? 'Detalhes do serviço' : 'Service Details'} />
      <div className="space-y-3.5 mb-1">
        <IconInfoRow
          icon={<Package className="h-4 w-4 text-muted-foreground" />}
          label={pt ? 'Pacote' : 'Package'}
          value={pkgName}
        />
        <IconInfoRow
          icon={<Calendar className="h-4 w-4 text-muted-foreground" />}
          label={pt ? 'Data' : 'Date'}
          value={format(parseISO(booking.scheduled_date), 'EEEE, MMM d, yyyy', { locale: pt ? ptLocale : undefined })}
        />
        <IconInfoRow
          icon={<Clock className="h-4 w-4 text-muted-foreground" />}
          label={pt ? 'Hora' : 'Time'}
          value={formatTime12h(booking.scheduled_time)}
        />
        <IconInfoRow
          icon={<Timer className="h-4 w-4 text-muted-foreground" />}
          label={pt ? 'Duração' : 'Duration'}
          value={formatDuration(booking.total_time_minutes)}
        />
        {booking.extra_time_minutes > 0 && (
          <IconInfoRow
            icon={<CalendarClock className="h-4 w-4 text-amber-600" />}
            label={pt ? 'Tempo extra' : 'Extra time'}
            value={<span className="text-amber-600 font-bold">+{booking.extra_time_minutes}m</span>}
          />
        )}
        {extras.length > 0 && (
          <div className="flex items-start gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted/60 mt-0.5">
              <FileText className="h-4 w-4 text-muted-foreground" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[11px] text-muted-foreground leading-tight mb-1.5">Extras</p>
              <div className="flex flex-wrap gap-1.5">
                {extras.map((extra: any, i: number) => (
                  <Badge key={i} variant="outline" className="rounded-full text-[10px] font-semibold px-2.5 py-0.5">
                    {typeof extra === 'string' ? extra : (pt ? extra?.name_pt : extra?.name_en) || extra?.name || `Extra ${i + 1}`}
                  </Badge>
                ))}
              </div>
            </div>
          </div>
        )}
        {booking.notes && (
          <IconInfoRow
            icon={<StickyNote className="h-4 w-4 text-muted-foreground" />}
            label={pt ? 'Notas' : 'Notes'}
            value={booking.notes}
          />
        )}
      </div>
    </div>
  );
};

/* ── Property Details Section ── */
export const PropertyDetailsSection = ({ booking, language }: { booking: BookingFull; language: string }) => {
  const pt = language === 'pt';
  const addr = booking.addresses;
  if (!addr) return null;

  return (
    <div className="px-5">
      <SectionTitle icon={<Home className="h-3.5 w-3.5" />} label={pt ? 'Propriedade' : 'Property'} />
      <div className="space-y-3.5 mb-1">
        <IconInfoRow
          icon={<MapPin className="h-4 w-4 text-muted-foreground" />}
          label={pt ? 'Endereço' : 'Address'}
          value={`${addr.street}, ${addr.city}${addr.postal_code ? `, ${addr.postal_code}` : ''}`}
        />
        {addr.property_type && (
          <IconInfoRow
            icon={addr.property_type === 'house' ? <Home className="h-4 w-4 text-muted-foreground" /> : <Building2 className="h-4 w-4 text-muted-foreground" />}
            label={pt ? 'Tipo' : 'Type'}
            value={pt ? (addr.property_type === 'house' ? 'Moradia' : 'Apartamento') : (addr.property_type === 'house' ? 'House' : 'Apartment')}
          />
        )}
        {addr.num_bedrooms != null && (
          <IconInfoRow
            icon={<BedDouble className="h-4 w-4 text-muted-foreground" />}
            label={pt ? 'Quartos' : 'Bedrooms'}
            value={getBedroomLabel(addr.num_bedrooms, pt)}
          />
        )}
        {addr.has_pets && (
          <IconInfoRow
            icon={<PawPrint className="h-4 w-4 text-amber-600" />}
            label={pt ? 'Animais' : 'Pets'}
            value={
              <span className="text-amber-600">
                {pt ? 'Esta casa tem animais' : 'This home has pets'}
                {addr.pet_type && ` — ${addr.pet_type}`}
                {addr.pet_caged && (pt ? ' (contido)' : ' (caged)')}
              </span>
            }
          />
        )}
        {addr.instructions && (
          <IconInfoRow
            icon={<StickyNote className="h-4 w-4 text-muted-foreground" />}
            label={pt ? 'Instruções' : 'Instructions'}
            value={addr.instructions}
          />
        )}
      </div>
    </div>
  );
};

/* ── Receipt Section ── */
export const ReceiptSection = ({ booking, language }: { booking: BookingFull; language: string }) => {
  const pt = language === 'pt';
  const pkgName = booking.packages ? (pt ? booking.packages.name_pt : booking.packages.name_en) : 'Booking';
  const extras = Array.isArray(booking.extras) ? booking.extras : [];
  const extrasTotal = Number(booking.total_price) - Number(booking.packages?.base_price || booking.total_price);

  return (
    <div className="px-5">
      <SectionTitle icon={<FileText className="h-3.5 w-3.5" />} label={pt ? 'Recibo' : 'Receipt'} />
      <div className="rounded-2xl border border-border bg-card p-4 space-y-3">
        <ReceiptRow label={pkgName} value={`€${Number(booking.packages?.base_price || booking.total_price).toFixed(2)}`} />
        {extras.length > 0 && extrasTotal > 0 && (
          <ReceiptRow label={`${extras.length} extras`} value={`€${extrasTotal.toFixed(2)}`} />
        )}
        <div className="h-px bg-border" />
        <ReceiptRow label="Total" value={`€${Number(booking.total_price).toFixed(2)}`} bold />
      </div>
    </div>
  );
};

/* ── Reference Section ── */
export const ReferenceSection = ({ booking, language }: { booking: BookingFull; language: string }) => {
  const pt = language === 'pt';
  return (
    <div className="px-5">
      <div className="flex items-center gap-3 opacity-50">
        <Hash className="h-3.5 w-3.5 text-muted-foreground" />
        <div className="text-[11px] text-muted-foreground">
          <span className="font-semibold">{booking.id.slice(0, 8).toUpperCase()}</span>
          <span className="mx-1.5">·</span>
          <span>{format(parseISO(booking.created_at), "MMM d, yyyy", { locale: pt ? ptLocale : undefined })}</span>
        </div>
      </div>
    </div>
  );
};
