import { useNavigate } from 'react-router-dom';
import { useState, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { Loader2 } from 'lucide-react';
import clinlixLogo from '@/assets/clinlix-logo.png';
import LanguageToggle from '@/components/LanguageToggle';
import { useAuth } from '@/contexts/AuthContext';
import onboarding1 from '@/assets/onboarding-1.jpg';
import onboarding2 from '@/assets/onboarding-2.jpg';
import onboarding3 from '@/assets/onboarding-3.jpg';

const slides = [
  {
    image: onboarding1,
    title: 'Professional Cleaners',
    description: 'Book trusted and verified cleaning professionals with just a few taps.',
  },
  {
    image: onboarding2,
    title: 'Easy Booking',
    description: 'Schedule your cleaning at a time that works best for you. Fast and simple.',
  },
  {
    image: onboarding3,
    title: 'Spotless Results',
    description: 'Enjoy a sparkling clean home every time. Quality guaranteed.',
  },
];

const Home = () => {
  const navigate = useNavigate();
  const { user, role, profile, loading, initialized } = useAuth();
  const [current, setCurrent] = useState(0);
  const [direction, setDirection] = useState(1);

  // Redirect authenticated users to their dashboard
  useEffect(() => {
    if (loading || !initialized) return;
    if (!user || !role) return;

    if (profile && !profile.onboarding_completed) {
      if (role === 'provider') {
        navigate('/provider-onboarding', { replace: true });
      } else {
        navigate('/onboarding', { replace: true });
      }
      return;
    }

    if (role === 'admin') navigate('/admin', { replace: true });
    else if (role === 'provider') navigate('/provider', { replace: true });
    else navigate('/customer', { replace: true });
  }, [user, role, profile, loading, initialized, navigate]);

  const goNext = useCallback(() => {
    if (current === slides.length - 1) {
      navigate('/login');
    } else {
      setDirection(1);
      setCurrent((p) => p + 1);
    }
  }, [current, navigate]);

  const skip = () => navigate('/login');

  const variants = {
    enter: (d: number) => ({ x: d > 0 ? 300 : -300, opacity: 0 }),
    center: { x: 0, opacity: 1 },
    exit: (d: number) => ({ x: d > 0 ? -300 : 300, opacity: 0 }),
  };

  const slide = slides[current];

  // Show loading while checking auth
  if (loading || !initialized) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-background gap-4">
        <img src={clinlixLogo} alt="Clinlix" className="h-14 w-14 rounded-2xl object-contain animate-pulse" />
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  // If user is authenticated, the useEffect will redirect — don't render onboarding
  if (user && role) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-background gap-4">
        <img src={clinlixLogo} alt="Clinlix" className="h-14 w-14 rounded-2xl object-contain animate-pulse" />
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      {/* Sticky header card */}
      <div className="sticky top-0 z-50">
        <div className="flex items-center justify-between bg-card px-5 py-4">
          <div className="flex items-center gap-2">
            <img src={clinlixLogo} alt="Clinlix" className="h-8 w-8 object-contain" />
            <span className="text-lg font-bold text-foreground">Clinlix</span>
          </div>
          <LanguageToggle />
        </div>
        <div className="pointer-events-none h-6 bg-gradient-to-b from-card to-transparent" aria-hidden="true" />
      </div>

      {/* Image area */}
      <div className="relative w-full flex-1 min-h-0 overflow-hidden rounded-b-[2rem] mx-auto max-w-md">
        <AnimatePresence custom={direction} mode="wait">
          <motion.img
            key={current}
            src={slide.image}
            alt={slide.title}
            custom={direction}
            variants={variants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.35, ease: 'easeInOut' }}
            className="absolute inset-0 h-full w-full object-cover rounded-b-[2rem]"
          />
        </AnimatePresence>
      </div>

      {/* Bottom content */}
      <div className="px-6 pt-8 pb-10 space-y-6 max-w-md mx-auto w-full">
        <AnimatePresence mode="wait">
          <motion.div
            key={current}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3 }}
            className="text-center space-y-3"
          >
            <h1 className="text-2xl font-extrabold tracking-tight text-primary uppercase">
              {slide.title}
            </h1>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {slide.description}
            </p>
          </motion.div>
        </AnimatePresence>

        {/* Dots */}
        <div className="flex items-center justify-center gap-2">
          {slides.map((_, i) => (
            <button
              key={i}
              onClick={() => { setDirection(i > current ? 1 : -1); setCurrent(i); }}
              className={`h-2 rounded-full transition-all duration-300 ${
                i === current
                  ? 'w-7 bg-primary'
                  : 'w-2 bg-muted-foreground/25'
              }`}
            />
          ))}
        </div>

        {/* Skip / Next */}
        <div className="flex items-center justify-between pt-2">
          <button
            onClick={skip}
            className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            Skip
          </button>
          <button
            onClick={goNext}
            className="h-14 w-14 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-lg active:scale-95 transition-transform"
          >
            <ArrowRight className="h-6 w-6" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default Home;
