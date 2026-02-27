import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/i18n/LanguageContext';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { Sparkles, MapPin, Star, Briefcase, DollarSign, CheckCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

const Onboarding = () => {
  const [currentSlide, setCurrentSlide] = useState(0);
  const { role, user, refreshProfile } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const customerSlides = [
    { icon: Sparkles, title: t('onboarding_customer_1'), color: 'bg-primary' },
    { icon: MapPin, title: t('onboarding_customer_2'), color: 'bg-primary' },
    { icon: CheckCircle, title: t('onboarding_customer_3'), color: 'bg-primary' },
  ];

  const providerSlides = [
    { icon: Briefcase, title: t('onboarding_provider_1'), color: 'bg-primary' },
    { icon: Star, title: t('onboarding_provider_2'), color: 'bg-primary' },
    { icon: DollarSign, title: t('onboarding_provider_3'), color: 'bg-primary' },
  ];

  const slides = role === 'provider' ? providerSlides : customerSlides;

  const handleComplete = async () => {
    if (user) {
      await supabase.from('profiles').update({ onboarding_completed: true }).eq('user_id', user.id);
      await refreshProfile();
    }
    navigate(role === 'provider' ? '/provider' : '/customer');
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-6">
      <div className="mx-auto w-full max-w-sm text-center">
        <div className={cn('mx-auto mb-8 flex h-24 w-24 items-center justify-center rounded-3xl', slides[currentSlide].color)}>
          {(() => {
            const Icon = slides[currentSlide].icon;
            return <Icon className="h-12 w-12 text-primary-foreground" />;
          })()}
        </div>

        <h2 className="mb-4 text-2xl font-bold text-foreground">{slides[currentSlide].title}</h2>

        <div className="mb-8 flex justify-center gap-2">
          {slides.map((_, i) => (
            <div key={i} className={cn('h-2 w-2 rounded-full transition-colors', i === currentSlide ? 'bg-primary w-6' : 'bg-border')} />
          ))}
        </div>

        {currentSlide < slides.length - 1 ? (
          <div className="space-y-3">
            <Button className="w-full rounded-xl py-6 text-base font-semibold" onClick={() => setCurrentSlide(currentSlide + 1)}>
              {t('next')}
            </Button>
            <Button variant="ghost" className="w-full" onClick={handleComplete}>
              {t('skip')}
            </Button>
          </div>
        ) : (
          <Button className="w-full rounded-xl py-6 text-base font-semibold" onClick={handleComplete}>
            {t('get_started')}
          </Button>
        )}
      </div>
    </div>
  );
};

export default Onboarding;
