import { useNavigate } from 'react-router-dom';
import { useLanguage } from '@/i18n/LanguageContext';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { MapPin, Check, Home, Building2, PawPrint } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import type { Tables } from '@/integrations/supabase/types';

type Address = Tables<'addresses'>;

interface Props {
  addresses: Address[];
  selectedAddressId: string;
  onSelect: (id: string) => void;
}

const BookingStepAddress = ({ addresses, selectedAddressId, onSelect }: Props) => {
  const { t } = useLanguage();
  const navigate = useNavigate();

  if (addresses.length === 0) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col items-center justify-center py-12 px-4"
      >
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-muted mb-4">
          <MapPin className="h-7 w-7 text-muted-foreground" />
        </div>
        <p className="text-base font-semibold text-foreground mb-1">{t('no_addresses')}</p>
        <p className="text-sm text-muted-foreground text-center mb-5">Add your first address to start booking</p>
        <Button onClick={() => navigate('/customer/addresses')} className="rounded-xl px-6">
          {t('add_address')}
        </Button>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      transition={{ duration: 0.25 }}
      className="space-y-3"
    >
      <div className="mb-1">
        <h2 className="text-xl font-bold text-foreground tracking-tight">{t('select_address')}</h2>
        <p className="text-sm text-muted-foreground mt-0.5">Choose where you need cleaning</p>
      </div>

      <AnimatePresence>
        {addresses.map((addr, i) => {
          const selected = selectedAddressId === addr.id;
          const PropertyIcon = addr.property_type === 'house' ? Home : Building2;
          return (
            <motion.button
              key={addr.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              onClick={() => onSelect(addr.id)}
              className={cn(
                'flex w-full items-center gap-3.5 rounded-2xl border-2 p-4 text-left transition-all active:scale-[0.98]',
                selected
                  ? 'border-primary bg-primary/5 shadow-sm'
                  : 'border-transparent bg-card'
              )}
            >
              <div className={cn(
                'flex h-11 w-11 items-center justify-center rounded-xl transition-colors',
                selected ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
              )}>
                <PropertyIcon className="h-5 w-5" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-foreground truncate">{addr.label}</p>
                <p className="text-sm text-muted-foreground truncate">{addr.street}, {addr.city}</p>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
                    {addr.num_bedrooms === 0 ? 'Studio' : `${addr.num_bedrooms} bed`}
                  </span>
                  {addr.has_pets && (
                    <span className="inline-flex items-center gap-1 text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
                      <PawPrint className="h-3 w-3" strokeWidth={2.25} /> Pets
                    </span>
                  )}
                </div>
              </div>
              <div className={cn(
                'flex h-6 w-6 items-center justify-center rounded-full border-2 transition-all',
                selected ? 'border-primary bg-primary' : 'border-muted'
              )}>
                {selected && <Check className="h-3.5 w-3.5 text-primary-foreground" />}
              </div>
            </motion.button>
          );
        })}
      </AnimatePresence>
    </motion.div>
  );
};

export default BookingStepAddress;
