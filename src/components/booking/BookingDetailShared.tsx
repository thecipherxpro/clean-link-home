import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import {
  Calendar, Clock, Timer, MapPin, Package, FileText,
  Home, Building2, BedDouble, PawPrint, Navigation, Hash, CalendarClock,
  Circle, Square, CircleDot,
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
    <div className="w-full h-[180px] bg-muted rounded-2xl overflow-hidden border border-border">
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
export const SectionTitle = ({ label }: { label: string }) => (
  <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-4">{label}</p>
);

/* ── Info Row ── */
export const InfoRow = ({ label, value }: { label: string; value: string }) => (
  <div>
    <p className="text-sm text-muted-foreground mb-0.5">{label}</p>
    <p className="text-sm font-medium text-foreground">{value}</p>
  </div>
);

/* ── Receipt Row ── */
export const ReceiptRow = ({ label, value }: { label: string; value: string }) => (
  <div className="flex justify-between">
    <p className="text-sm text-foreground">{label}</p>
    <p className="text-sm text-foreground">{value}</p>
  </div>
);

/* ── Service Details Section ── */
export const ServiceDetailsSection = ({ booking, language }: { booking: BookingFull; language: string }) => {
  const pt = language === 'pt';
  const pkgName = booking.packages ? (pt ? booking.packages.name_pt : booking.packages.name_en) : 'Booking';
  const extras = Array.isArray(booking.extras) ? booking.extras : [];

  return (
    <>
      <SectionTitle label={pt ? 'Detalhes do serviço' : 'Service details'} />
      <div className="space-y-4 mb-6">
        <InfoRow label={pt ? 'Pacote' : 'Package'} value={pkgName} />
        <InfoRow
          label={pt ? 'Data' : 'Date'}
          value={format(parseISO(booking.scheduled_date), 'EEEE, MMM d, yyyy', { locale: pt ? ptLocale : undefined })}
        />
        <InfoRow label={pt ? 'Hora' : 'Time'} value={formatTime12h(booking.scheduled_time)} />
        <InfoRow label={pt ? 'Duração' : 'Duration'} value={formatDuration(booking.total_time_minutes)} />
        {booking.extra_time_minutes > 0 && (
          <InfoRow label={pt ? 'Tempo extra' : 'Extra time'} value={`+${booking.extra_time_minutes}m`} />
        )}
        {extras.length > 0 && (
          <div>
            <p className="text-sm text-muted-foreground mb-1.5">Extras</p>
            <div className="flex flex-wrap gap-2">
              {extras.map((extra: any, i: number) => (
                <Badge key={i} variant="outline" className="rounded-full text-xs font-medium px-3 py-1">
                  {typeof extra === 'string' ? extra : (pt ? extra?.name_pt : extra?.name_en) || extra?.name || `Extra ${i + 1}`}
                </Badge>
              ))}
            </div>
          </div>
        )}
        {booking.notes && <InfoRow label={pt ? 'Notas' : 'Notes'} value={booking.notes} />}
      </div>
    </>
  );
};

/* ── Property Details Section ── */
export const PropertyDetailsSection = ({ booking, language }: { booking: BookingFull; language: string }) => {
  const pt = language === 'pt';
  const addr = booking.addresses;
  if (!addr) return null;

  return (
    <>
      <SectionTitle label={pt ? 'Propriedade' : 'Property'} />
      <div className="space-y-4 mb-6">
        <InfoRow
          label={pt ? 'Endereço completo' : 'Full address'}
          value={`${addr.street}, ${addr.city}${addr.postal_code ? `, ${addr.postal_code}` : ''}${addr.state_province ? `, ${addr.state_province}` : ''}${addr.country ? ` (${addr.country})` : ''}`}
        />
        {addr.property_type && (
          <InfoRow
            label={pt ? 'Tipo' : 'Type'}
            value={pt ? (addr.property_type === 'house' ? 'Moradia' : 'Apartamento') : (addr.property_type === 'house' ? 'House' : 'Apartment')}
          />
        )}
        {addr.num_bedrooms != null && (
          <InfoRow label={pt ? 'Quartos' : 'Bedrooms'} value={getBedroomLabel(addr.num_bedrooms, pt)} />
        )}
        {addr.has_pets && (
          <div>
            <p className="text-sm text-muted-foreground mb-0.5">{pt ? 'Animais' : 'Pets'}</p>
            <p className="text-sm font-medium text-amber-600 dark:text-amber-400">
              🐾 {pt ? 'Esta casa tem animais' : 'This home has pets'}
              {addr.pet_type && ` — ${addr.pet_type}`}
              {addr.pet_caged && (pt ? ' (contido)' : ' (caged)')}
            </p>
          </div>
        )}
        {addr.instructions && <InfoRow label={pt ? 'Instruções' : 'Instructions'} value={addr.instructions} />}
        {addr.is_self === false && addr.contact_name && (
          <InfoRow
            label={pt ? 'Contacto no local' : 'On-site contact'}
            value={`${addr.contact_name}${addr.contact_phone ? ` · ${addr.contact_phone}` : ''}`}
          />
        )}
      </div>
    </>
  );
};

/* ── Receipt Section ── */
export const ReceiptSection = ({ booking, language }: { booking: BookingFull; language: string }) => {
  const pt = language === 'pt';
  const pkgName = booking.packages ? (pt ? booking.packages.name_pt : booking.packages.name_en) : 'Booking';
  const extras = Array.isArray(booking.extras) ? booking.extras : [];

  return (
    <>
      <SectionTitle label={pt ? 'Recibo' : 'Receipt'} />
      <div className="space-y-3 mb-6">
        <ReceiptRow label={pkgName} value={`€${Number(booking.packages?.base_price || booking.total_price).toFixed(2)}`} />
        {extras.length > 0 && (
          <ReceiptRow
            label={`${extras.length} extras`}
            value={`€${(Number(booking.total_price) - Number(booking.packages?.base_price || booking.total_price)).toFixed(2)}`}
          />
        )}
        <Separator />
        <div className="flex justify-between">
          <p className="text-base font-bold text-foreground">Total</p>
          <p className="text-base font-bold text-foreground">€{Number(booking.total_price).toFixed(2)}</p>
        </div>
      </div>
    </>
  );
};

/* ── Reference Section ── */
export const ReferenceSection = ({ booking, language }: { booking: BookingFull; language: string }) => {
  const pt = language === 'pt';
  return (
    <div className="space-y-2 mb-6 opacity-60">
      <InfoRow label={pt ? 'Referência' : 'Booking ID'} value={booking.id.slice(0, 8).toUpperCase()} />
      <InfoRow
        label={pt ? 'Criado em' : 'Created'}
        value={format(parseISO(booking.created_at), "MMM d, yyyy 'at' h:mm a", { locale: pt ? ptLocale : undefined })}
      />
    </div>
  );
};
