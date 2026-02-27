import { useLanguage } from '@/i18n/LanguageContext';
import WelcomeBanner from '@/components/WelcomeBanner';
import BottomNav from '@/components/BottomNav';
import { Briefcase, DollarSign, Calendar } from 'lucide-react';

const ProviderDashboard = () => {
  const { t } = useLanguage();

  return (
    <div className="min-h-screen bg-background pb-24">
      <div className="px-5 pt-12">
        <WelcomeBanner />

        <div className="mt-6 grid grid-cols-2 gap-3">
          <div className="rounded-2xl border border-border bg-card p-4">
            <Briefcase className="mb-2 h-6 w-6 text-primary" />
            <p className="text-2xl font-bold text-foreground">0</p>
            <p className="text-xs text-muted-foreground">{t('todays_jobs')}</p>
          </div>
          <div className="rounded-2xl border border-border bg-card p-4">
            <DollarSign className="mb-2 h-6 w-6 text-primary" />
            <p className="text-2xl font-bold text-foreground">€0</p>
            <p className="text-xs text-muted-foreground">{t('my_earnings')}</p>
          </div>
        </div>

        <div className="mt-6">
          <h3 className="mb-3 text-lg font-semibold text-foreground">{t('upcoming_bookings')}</h3>
          <div className="rounded-2xl border border-border bg-card p-8 text-center">
            <Calendar className="mx-auto mb-2 h-10 w-10 text-muted-foreground/40" />
            <p className="text-sm text-muted-foreground">{t('no_bookings')}</p>
          </div>
        </div>
      </div>
      <BottomNav />
    </div>
  );
};

export default ProviderDashboard;
