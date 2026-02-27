import { useNavigate } from 'react-router-dom';
import { useLanguage } from '@/i18n/LanguageContext';
import WelcomeBanner from '@/components/WelcomeBanner';
import BottomNav from '@/components/BottomNav';
import { Button } from '@/components/ui/button';
import { CalendarPlus, Calendar } from 'lucide-react';

const CustomerHome = () => {
  const { t } = useLanguage();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background pb-24">
      <div className="px-5 pt-12">
        <WelcomeBanner />

        <div className="mt-6 space-y-4">
          {/* Quick Book */}
          <button
            onClick={() => navigate('/customer/book')}
            className="flex w-full items-center gap-4 rounded-2xl border border-border bg-card p-5 text-left transition-colors hover:bg-accent"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
              <CalendarPlus className="h-6 w-6 text-primary" />
            </div>
            <div>
              <p className="font-semibold text-foreground">{t('quick_book')}</p>
              <p className="text-sm text-muted-foreground">{t('book_now')}</p>
            </div>
          </button>

          {/* Upcoming Bookings */}
          <div>
            <h3 className="mb-3 text-lg font-semibold text-foreground">{t('upcoming_bookings')}</h3>
            <div className="rounded-2xl border border-border bg-card p-8 text-center">
              <Calendar className="mx-auto mb-2 h-10 w-10 text-muted-foreground/40" />
              <p className="text-sm text-muted-foreground">{t('no_bookings')}</p>
              <Button variant="link" className="mt-2" onClick={() => navigate('/customer/book')}>
                {t('book_now')}
              </Button>
            </div>
          </div>
        </div>
      </div>
      <BottomNav />
    </div>
  );
};

export default CustomerHome;
