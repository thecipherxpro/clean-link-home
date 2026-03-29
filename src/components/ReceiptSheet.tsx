import {
  MobileSheet,
  MobileSheetContent,
  MobileSheetHeader,
  MobileSheetTitle,
  MobileSheetBody,
} from '@/components/ui/mobile-sheet';
import { Separator } from '@/components/ui/separator';
import { useLanguage } from '@/i18n/LanguageContext';
import { format, parseISO } from 'date-fns';
import { pt as ptLocale } from 'date-fns/locale';
import { formatTime12h } from '@/lib/utils';
import { Circle, Square, Clock, MapPin } from 'lucide-react';
import { calcPlatformFee, calcProviderEarnings } from '@/lib/earnings';
import type { BookingExtraItem } from '@/lib/booking-types';

interface ReceiptSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  booking: {
    id: string;
    scheduled_date: string;
    scheduled_time: string;
    total_price: number;
    total_time_minutes: number;
    extra_time_minutes: number;
    created_at: string;
    status: string;
    job_started_at: string | null;
    extras: BookingExtraItem[] | null;
    addresses: {
      label: string;
      street: string;
      city: string;
      postal_code?: string;
    } | null;
    packages: {
      name_en: string;
      name_pt: string;
      base_price?: number;
      base_time_minutes: number;
    } | null;
  } | null;
  personName: string;
  isProvider?: boolean;
}

const ReceiptSheet = ({ open, onOpenChange, booking, personName, isProvider }: ReceiptSheetProps) => {
  const { language } = useLanguage();

  if (!booking) return null;

  const pt = language === 'pt';
  const pkgName = booking.packages
    ? (pt ? booking.packages.name_pt : booking.packages.name_en)
    : (pt ? 'Serviço' : 'Service');
  const extras = Array.isArray(booking.extras) ? booking.extras : [];
  const extrasTotal = Number(booking.total_price) - Number(booking.packages?.base_price || booking.total_price);
  const addr = booking.addresses;

  const formatDuration = (mins: number) => {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return h > 0 ? `${h}h${m > 0 ? ` ${m}m` : ''}` : `${m}m`;
  };

  return (
    <MobileSheet open={open} onOpenChange={onOpenChange}>
      <MobileSheetContent>
        <MobileSheetHeader>
          <MobileSheetTitle className="text-2xl font-black tracking-tight">
            {pt ? 'Recibo' : 'Receipt'}
          </MobileSheetTitle>
        </MobileSheetHeader>

        <MobileSheetBody className="pb-10">
          {/* Hero banner — Uber style */}
          <div className="rounded-2xl bg-muted p-6 mb-6">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">Clinlix</p>
            <p className="text-sm text-muted-foreground mb-4">
              {format(parseISO(booking.created_at), "MMM d, yyyy, h:mm a", { locale: pt ? ptLocale : undefined })}
            </p>
            <h2 className="text-2xl font-black text-foreground leading-tight tracking-tight">
              {pt ? `Obrigado pelo serviço,` : `Thanks for booking,`}
              <br />
              {personName}
            </h2>
            <p className="text-sm text-muted-foreground mt-2">
              {pt ? 'Esperamos que tenha ficado satisfeito com o serviço.' : 'We hope you enjoyed the service.'}
            </p>
          </div>

          {/* Total */}
          <div className="flex items-center justify-between mb-2">
            <p className="text-2xl font-black text-foreground">Total</p>
            <p className="text-2xl font-black text-foreground">€{Number(booking.total_price).toFixed(2)}</p>
          </div>

          {/* Provider Earnings */}
          {isProvider && (
            <>
              <Separator className="my-4" />
              <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-3">
                {pt ? 'Os seus ganhos' : 'Your earnings'}
              </p>
              <ReceiptLine label={pt ? 'Total da reserva' : 'Booking total'} value={`€${Number(booking.total_price).toFixed(2)}`} />
              <div className="flex justify-between mt-1">
                <p className="text-sm text-destructive">{pt ? 'Taxa da plataforma (15%)' : 'Platform fee (15%)'}</p>
                <p className="text-sm text-destructive">-€{calcPlatformFee(Number(booking.total_price)).toFixed(2)}</p>
              </div>
              <div className="flex justify-between mt-2">
                <p className="text-lg font-black text-emerald-600 dark:text-emerald-400">{pt ? 'Você ganha' : 'You earn'}</p>
                <p className="text-lg font-black text-emerald-600 dark:text-emerald-400">€{calcProviderEarnings(Number(booking.total_price)).toFixed(2)}</p>
              </div>
            </>
          )}

          <Separator className="my-4" />

          {/* Line items */}
          <div className="space-y-4">
            <ReceiptLine label={pkgName} value={`€${Number(booking.packages?.base_price || booking.total_price).toFixed(2)}`} />
            {extras.length > 0 && extras.map((extra, i: number) => {
              if (typeof extra === 'string') {
                return <ReceiptLine key={i} label={extra} value="" />;
              }
              const name = (pt ? extra.name_pt : extra.name_en) || extra.name || `Extra ${i + 1}`;
              const price = extra.price ? `€${Number(extra.price).toFixed(2)}` : '';
              return <ReceiptLine key={i} label={name} value={price} />;
            })}
            {booking.extra_time_minutes > 0 && (
              <ReceiptLine
                label={pt ? 'Tempo extra aprovado' : 'Approved extra time'}
                value={`+${booking.extra_time_minutes}m`}
                muted
              />
            )}
          </div>

          <Separator className="my-5" />

          {/* Service details section */}
          <p className="text-xl font-black text-foreground mb-4 tracking-tight">
            {pt ? 'Detalhes do serviço' : 'Service details'}
          </p>

          <div className="flex items-center gap-4 mb-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
              <Clock className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-sm font-bold text-foreground">{pkgName}</p>
              <p className="text-xs text-muted-foreground">
                {formatDuration(booking.total_time_minutes + booking.extra_time_minutes)}
              </p>
            </div>
          </div>

          <Separator className="my-4" />

          {/* Address timeline — Uber style */}
          {addr && (
            <div className="mb-4">
              <div className="flex items-start gap-4">
                <div className="flex flex-col items-center">
                  <div className="flex h-6 w-6 items-center justify-center">
                    <Circle className="h-3.5 w-3.5 text-foreground fill-foreground" />
                  </div>
                  <div className="w-px h-8 bg-border" />
                </div>
                <div className="flex-1 flex items-start justify-between pb-3">
                  <div>
                    <p className="text-sm font-bold text-foreground">{formatTime12h(booking.scheduled_time)}</p>
                    <p className="text-xs text-muted-foreground">{addr.street}, {addr.city}{addr.postal_code ? `, ${addr.postal_code}` : ''}</p>
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-4">
                <div className="flex flex-col items-center">
                  <div className="flex h-6 w-6 items-center justify-center">
                    <Square className="h-3 w-3 text-foreground fill-foreground" />
                  </div>
                </div>
                <div className="flex-1 pb-3">
                  <p className="text-sm font-bold text-foreground">
                    {booking.status === 'completed'
                      ? (booking.job_started_at
                        ? format(parseISO(booking.job_started_at), 'h:mm a')
                        : (pt ? 'Concluído' : 'Completed'))
                      : (pt ? 'Em andamento' : 'In progress')}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {booking.status === 'completed'
                      ? (pt ? 'Serviço concluído' : 'Service completed')
                      : (pt ? 'Serviço agendado' : 'Service scheduled')}
                  </p>
                </div>
              </div>
            </div>
          )}

          <Separator className="my-4" />

          {/* Disclaimer */}
          <p className="text-xs text-muted-foreground leading-relaxed">
            {pt
              ? 'O total pode não incluir taxas adicionais cobradas pelo seu banco. Contacte o seu banco diretamente para esclarecimentos.'
              : 'Total does not include fees that may be charged by your bank. Please contact your bank directly for inquiries.'}
          </p>

          {/* Reference */}
          <div className="mt-6 pt-4 border-t border-border">
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>{pt ? 'Referência' : 'Booking ID'}</span>
              <span className="font-mono">{booking.id.slice(0, 8).toUpperCase()}</span>
            </div>
            <div className="flex justify-between text-xs text-muted-foreground mt-1">
              <span>{pt ? 'Data' : 'Date'}</span>
              <span>{format(parseISO(booking.scheduled_date), 'MMM d, yyyy', { locale: pt ? ptLocale : undefined })}</span>
            </div>
          </div>
        </MobileSheetBody>
      </MobileSheetContent>
    </MobileSheet>
  );
};

const ReceiptLine = ({ label, value, muted }: { label: string; value: string; muted?: boolean }) => (
  <div className="flex justify-between">
    <p className={`text-sm ${muted ? 'text-muted-foreground' : 'text-foreground'}`}>{label}</p>
    <p className={`text-sm ${muted ? 'text-muted-foreground' : 'text-foreground'}`}>{value}</p>
  </div>
);

export default ReceiptSheet;
