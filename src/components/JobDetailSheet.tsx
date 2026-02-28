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
import { useLanguage } from '@/i18n/LanguageContext';
import { Calendar, Clock, MapPin, Package, FileText, Timer, Home, Building2, PawPrint, BedDouble, Send, CheckCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

interface JobAddress {
  label: string;
  street: string;
  city: string;
  property_type: string;
  num_bedrooms: number;
  has_pets: boolean;
}

interface JobPackage {
  name_en: string;
  name_pt: string;
  base_time_minutes: number;
}

interface JobData {
  id: string;
  scheduled_date: string;
  scheduled_time: string;
  total_price: number;
  total_time_minutes: number;
  notes: string | null;
  extras: any;
  addresses?: JobAddress | null;
  packages?: JobPackage | null;
}

interface JobDetailSheetProps {
  job: JobData | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  applied: boolean;
  onApply: () => void;
}

const JobDetailSheet = ({ job, open, onOpenChange, applied, onApply }: JobDetailSheetProps) => {
  const { language } = useLanguage();

  if (!job) return null;

  const pkgName = job.packages
    ? language === 'pt' ? job.packages.name_pt : job.packages.name_en
    : '';
  const addr = job.addresses;
  const extras = Array.isArray(job.extras) ? job.extras : [];

  const formatTime = (mins: number) => {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return h > 0 ? `${h}h ${m > 0 ? `${m}m` : ''}` : `${m}m`;
  };

  const getBedroomLabel = (num: number) => {
    if (num === 0) return language === 'pt' ? 'Estúdio / T0' : 'Bachelor / Studio';
    return `${num} ${language === 'pt' ? 'quartos' : 'beds'}`;
  };

  return (
    <MobileSheet open={open} onOpenChange={onOpenChange}>
      <MobileSheetContent>
        <MobileSheetHeader>
          <MobileSheetTitle>
            {language === 'pt' ? 'Detalhes do Trabalho' : 'Job Details'}
          </MobileSheetTitle>
        </MobileSheetHeader>

        <MobileSheetBody>
          {/* Price highlight */}
          <div className="mb-5 rounded-2xl bg-primary/5 p-4 text-center">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1">
              {language === 'pt' ? 'Pagamento' : 'Payment'}
            </p>
            <p className="text-3xl font-extrabold text-primary">
              €{Number(job.total_price).toFixed(2)}
            </p>
          </div>

          <div className="space-y-4 pb-4">
            {pkgName && (
              <DetailRow icon={Package} label={language === 'pt' ? 'Pacote' : 'Package'} value={pkgName} />
            )}

            <DetailRow icon={Calendar} label={language === 'pt' ? 'Data' : 'Date'} value={job.scheduled_date} />
            <DetailRow icon={Clock} label={language === 'pt' ? 'Hora' : 'Time'} value={job.scheduled_time} />
            <DetailRow icon={Timer} label={language === 'pt' ? 'Duração' : 'Duration'} value={formatTime(job.total_time_minutes)} />

            {addr && (
              <>
                <Separator className="my-2" />
                <DetailRow icon={MapPin} label={language === 'pt' ? 'Localização' : 'Location'} value={`${addr.street}, ${addr.city}`} />
                <DetailRow
                  icon={addr.property_type === 'house' ? Home : Building2}
                  label={language === 'pt' ? 'Imóvel' : 'Property'}
                  value={`${language === 'pt' ? (addr.property_type === 'house' ? 'Moradia' : 'Apartamento') : (addr.property_type === 'house' ? 'House' : 'Apartment')}`}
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
                      </p>
                    </div>
                  </div>
                )}
              </>
            )}

            {extras.length > 0 && (
              <>
                <Separator className="my-2" />
                <div>
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Extras</p>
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

            {job.notes && (
              <>
                <Separator className="my-2" />
                <DetailRow icon={FileText} label={language === 'pt' ? 'Notas' : 'Notes'} value={job.notes} />
              </>
            )}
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

export default JobDetailSheet;
