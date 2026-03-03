import { useLanguage } from '@/i18n/LanguageContext';
import { Package, Clock, Check as CheckIcon } from 'lucide-react';
import { motion } from 'framer-motion';
import type { Tables } from '@/integrations/supabase/types';

type PackageRow = Tables<'packages'>;

interface Props {
  selectedPackage: PackageRow | null;
}

const formatTime = (mins: number) => {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? `${h}h${m > 0 ? ` ${m}m` : ''}` : `${m}m`;
};

const INCLUSIONS = [
  'Kitchen & Dining',
  'Bathrooms',
  'Living Room',
  'Bedrooms',
  'Dusting & Surfaces',
  'Vacuuming & Mopping',
];

const BookingStepPackage = ({ selectedPackage }: Props) => {
  const { t, language } = useLanguage();

  if (!selectedPackage) return null;

  const name = language === 'pt' ? selectedPackage.name_pt : selectedPackage.name_en;

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      transition={{ duration: 0.25 }}
      className="space-y-4"
    >
      <div className="mb-1">
        <h2 className="text-xl font-bold text-foreground tracking-tight">{t('select_package')}</h2>
        <p className="text-sm text-muted-foreground mt-0.5">{t('package_auto_selected')}</p>
      </div>

      {/* Package Card */}
      <motion.div
        initial={{ scale: 0.95 }}
        animate={{ scale: 1 }}
        className="rounded-2xl bg-primary p-5 text-primary-foreground shadow-lg"
      >
        <div className="flex items-center gap-3 mb-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-foreground/20">
            <Package className="h-6 w-6" />
          </div>
          <div>
            <p className="text-lg font-bold">{name}</p>
            <p className="text-sm opacity-80">Clinlix Cleaning Package</p>
          </div>
        </div>

        <div className="flex items-center justify-between rounded-xl bg-primary-foreground/10 px-4 py-3">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 opacity-80" />
            <span className="text-sm font-medium">{formatTime(selectedPackage.base_time_minutes)}</span>
          </div>
          <span className="text-xl font-bold">€{Number(selectedPackage.base_price).toFixed(2)}</span>
        </div>
      </motion.div>

      {/* Inclusions */}
      <div className="rounded-2xl bg-card p-4">
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">{t('package_includes')}</p>
        <div className="grid grid-cols-2 gap-2">
          {INCLUSIONS.map((item, i) => (
            <motion.div
              key={item}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="flex items-center gap-2"
            >
              <div className="flex h-5 w-5 items-center justify-center rounded-full bg-primary/10">
                <CheckIcon className="h-3 w-3 text-primary" />
              </div>
              <span className="text-sm text-foreground">{item}</span>
            </motion.div>
          ))}
        </div>
      </div>
    </motion.div>
  );
};

export default BookingStepPackage;
