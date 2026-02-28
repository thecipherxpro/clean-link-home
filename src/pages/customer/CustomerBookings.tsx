import { useLanguage } from '@/i18n/LanguageContext';
import PortalHeader from '@/components/PortalHeader';
import BottomNav from '@/components/BottomNav';
import { Calendar } from 'lucide-react';

const CustomerBookings = () => {
  const { t } = useLanguage();

  return (
    <div className="min-h-screen bg-background pb-24">
      <PortalHeader title={t('bookings')} showBack />
      <div className="px-5 pt-2">
        <div className="rounded-2xl border border-border bg-card p-8 text-center">
          <Calendar className="mx-auto mb-2 h-10 w-10 text-muted-foreground/40" />
          <p className="text-sm text-muted-foreground">{t('no_bookings')}</p>
        </div>
      </div>
      <BottomNav />
    </div>
  );
};

export default CustomerBookings;
