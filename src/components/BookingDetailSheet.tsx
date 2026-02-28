import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { useLanguage } from '@/i18n/LanguageContext';
import { Calendar, Clock, MapPin, Package, FileText, DollarSign, Hash, Timer } from 'lucide-react';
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
  addresses: BookingAddress | null;
  packages: BookingPackage | null;
}

interface BookingDetailSheetProps {
  booking: BookingData | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const statusConfig: Record<string, { color: string; label_en: string; label_pt: string }> = {
  posted: { color: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300', label_en: 'Posted', label_pt: 'Publicado' },
  applied: { color: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300', label_en: 'Applied', label_pt: 'Candidaturas' },
  accepted: { color: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300', label_en: 'Accepted', label_pt: 'Aceite' },
  in_progress: { color: 'bg-violet-100 text-violet-800 dark:bg-violet-900/30 dark:text-violet-300', label_en: 'In Progress', label_pt: 'Em Progresso' },
  completed: { color: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300', label_en: 'Completed', label_pt: 'Concluído' },
  cancelled: { color: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300', label_en: 'Cancelled', label_pt: 'Cancelado' },
};

const BookingDetailSheet = ({ booking, open, onOpenChange }: BookingDetailSheetProps) => {
  const { language } = useLanguage();

  if (!booking) return null;

  const cfg = statusConfig[booking.status] || statusConfig.posted;
  const pkgName = booking.packages
    ? language === 'pt' ? booking.packages.name_pt : booking.packages.name_en
    : '';
  const addr = booking.addresses;
  const extras = Array.isArray(booking.extras) ? booking.extras : [];

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="rounded-t-3xl px-5 pb-10 pt-3 max-h-[85vh] overflow-y-auto">
        {/* Drag handle */}
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-muted-foreground/20" />

        <SheetHeader className="mb-4 text-left">
          <div className="flex items-center justify-between">
            <SheetTitle className="text-lg font-bold text-foreground">
              {language === 'pt' ? 'Detalhes da Reserva' : 'Booking Details'}
            </SheetTitle>
            <Badge variant="secondary" className={cn('rounded-full text-xs font-semibold px-3 py-1 border-0', cfg.color)}>
              {language === 'pt' ? cfg.label_pt : cfg.label_en}
            </Badge>
          </div>
        </SheetHeader>

        {/* Price highlight */}
        <div className="mb-5 rounded-2xl bg-primary/5 p-4 text-center">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1">
            {language === 'pt' ? 'Total' : 'Total'}
          </p>
          <p className="text-3xl font-extrabold text-primary">
            €{Number(booking.total_price).toFixed(2)}
          </p>
        </div>

        {/* Details grid */}
        <div className="space-y-4">
          {/* Package */}
          {pkgName && (
            <DetailRow icon={Package} label={language === 'pt' ? 'Pacote' : 'Package'} value={pkgName} />
          )}

          {/* Date & Time */}
          <DetailRow
            icon={Calendar}
            label={language === 'pt' ? 'Data' : 'Date'}
            value={format(parseISO(booking.scheduled_date), 'EEEE, MMM d, yyyy')}
          />
          <DetailRow icon={Clock} label={language === 'pt' ? 'Hora' : 'Time'} value={booking.scheduled_time} />

          {/* Duration */}
          <DetailRow
            icon={Timer}
            label={language === 'pt' ? 'Duração' : 'Duration'}
            value={`${Math.floor(booking.total_time_minutes / 60)}h ${booking.total_time_minutes % 60}m`}
          />

          {/* Address */}
          {addr && (
            <DetailRow
              icon={MapPin}
              label={language === 'pt' ? 'Endereço' : 'Address'}
              value={`${addr.label} — ${addr.street}, ${addr.city}`}
            />
          )}

          {/* Extras */}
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

          {/* Notes */}
          {booking.notes && (
            <>
              <Separator className="my-2" />
              <DetailRow icon={FileText} label={language === 'pt' ? 'Notas' : 'Notes'} value={booking.notes} />
            </>
          )}

          {/* Booking ID */}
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
      </SheetContent>
    </Sheet>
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
