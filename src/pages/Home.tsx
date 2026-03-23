import { useNavigate } from 'react-router-dom';
import { useState, useCallback, useEffect, useRef } from 'react';
import { Loader2, ChevronRight } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import clinlixLogo from '@/assets/clinlix-logo.png';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/i18n/LanguageContext';
import LanguageToggle from '@/components/LanguageToggle';
import onboarding1 from '@/assets/onboarding-1.jpg';
import onboarding2 from '@/assets/onboarding-2.jpg';
import onboarding3 from '@/assets/onboarding-3.jpg';

const slideImages = [onboarding1, onboarding2, onboarding3];

const Home = () => {
  const navigate = useNavigate();
  const { user, role, profile, loading, initialized } = useAuth();
  const { t } = useLanguage();
  const [current, setCurrent] = useState(0);
  const [direction, setDirection] = useState(1);
  const touchStartX = useRef(0);
  const autoTimer = useRef<ReturnType<typeof setInterval>>();

  // Redirect authenticated users
  useEffect(() => {
    if (loading || !initialized) return;
    if (!user || !role) return;
    if (profile && !profile.onboarding_completed) {
      navigate(role === 'provider' ? '/provider-onboarding' : '/onboarding', { replace: true });
      return;
    }
    if (role === 'admin') navigate('/admin', { replace: true });
    else if (role === 'provider') navigate('/provider', { replace: true });
    else navigate('/customer', { replace: true });
  }, [user, role, profile, loading, initialized, navigate]);

  const goTo = useCallback((index: number) => {
    if (index === current) return;
    setDirection(index > current ? 1 : -1);
    setCurrent(index);
  }, [current]);

  const next = useCallback(() => {
    setDirection(1);
    setCurrent(prev => (prev >= 2 ? 0 : prev + 1));
  }, []);

  // Auto-advance
  useEffect(() => {
    if (loading || !initialized || (user && role)) return;
    autoTimer.current = setInterval(next, 5000);
    return () => clearInterval(autoTimer.current);
  }, [current, loading, initialized, user, role, next]);

  // Swipe handling
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
    clearInterval(autoTimer.current);
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    const diff = touchStartX.current - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 50) {
      if (diff > 0) {
        setDirection(1);
        setCurrent(prev => Math.min(prev + 1, 2));
      } else {
        setDirection(-1);
        setCurrent(prev => Math.max(prev - 1, 0));
      }
    }
  };

  if (loading || !initialized || (user && role)) {
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center bg-background gap-4">
        <img src={clinlixLogo} alt="Clinlix" className="h-14 w-14 rounded-2xl object-contain animate-pulse" />
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  const tags = [
    t('onboarding_tag_1'),
    t('onboarding_tag_2'),
    t('onboarding_tag_3'),
  ];
  const titles = [
    t('onboarding_title_1'),
    t('onboarding_title_2'),
    t('onboarding_title_3'),
  ];
  const descs = [
    t('onboarding_desc_1'),
    t('onboarding_desc_2'),
    t('onboarding_desc_3'),
  ];

  const slideVariants = {
    enter: (dir: number) => ({ x: dir > 0 ? '100%' : '-100%', opacity: 0 }),
    center: { x: 0, opacity: 1 },
    exit: (dir: number) => ({ x: dir > 0 ? '-100%' : '100%', opacity: 0 }),
  };

  return (
    <div className="flex min-h-[100dvh] flex-col bg-background overflow-hidden">
      {/* Top bar */}
      <div className="flex items-center justify-between px-5 pt-[env(safe-area-inset-top,12px)] pb-1 z-10">
        <LanguageToggle />
        <button
          onClick={() => navigate('/auth')}
          className="flex items-center gap-0.5 text-sm font-semibold text-muted-foreground active:opacity-70 transition-opacity"
        >
          {t('skip')}
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {/* Image area */}
      <div
        className="relative mx-5 mt-2 aspect-[4/3] overflow-hidden rounded-3xl bg-muted/40"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <AnimatePresence initial={false} custom={direction} mode="popLayout">
          <motion.img
            key={current}
            src={slideImages[current]}
            alt={tags[current]}
            custom={direction}
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            className="absolute inset-0 h-full w-full object-cover rounded-3xl"
          />
        </AnimatePresence>

        {/* Dots overlay on image bottom */}
        <div className="absolute bottom-3 left-0 right-0 flex items-center justify-center gap-2 z-10">
          {[0, 1, 2].map(i => (
            <button
              key={i}
              onClick={() => goTo(i)}
              className={`h-2 rounded-full transition-all duration-300 ${
                i === current
                  ? 'w-7 bg-card'
                  : 'w-2 bg-card/50'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Content area */}
      <div className="flex flex-1 flex-col px-6 pt-6">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={current}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
          >
            {/* Tag */}
            <span className="inline-block rounded-full bg-primary/10 px-4 py-1.5 text-xs font-bold text-primary tracking-wide uppercase">
              {tags[current]}
            </span>

            {/* Title */}
            <h1 className="mt-4 text-[1.75rem] font-extrabold leading-[1.15] text-foreground whitespace-pre-line">
              {titles[current]}
            </h1>

            {/* Description */}
            <p className="mt-3 text-[0.9rem] leading-relaxed text-muted-foreground max-w-[320px]">
              {descs[current]}
            </p>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Bottom buttons */}
      <div className="px-6 pb-[env(safe-area-inset-bottom,20px)] space-y-3 pt-4">
        <button
          onClick={() => navigate('/auth', { state: { mode: 'signup' } })}
          className="w-full rounded-2xl bg-foreground py-4 text-base font-bold text-background active:scale-[0.97] transition-transform"
        >
          {t('onboarding_get_started')}
        </button>
        <button
          onClick={() => navigate('/auth', { state: { mode: 'login' } })}
          className="w-full rounded-2xl border-2 border-border bg-background py-4 text-base font-bold text-foreground active:scale-[0.97] transition-transform"
        >
          {t('onboarding_sign_in')}
        </button>
      </div>
    </div>
  );
};

export default Home;
