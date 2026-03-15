import { useNavigate } from 'react-router-dom';
import { useState, useCallback, useEffect, useRef } from 'react';
import { Loader2 } from 'lucide-react';
import gsap from 'gsap';
import clinlixLogo from '@/assets/clinlix-logo.png';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/i18n/LanguageContext';
import onboarding1 from '@/assets/onboarding-1.jpg';
import onboarding2 from '@/assets/onboarding-2.jpg';
import onboarding3 from '@/assets/onboarding-3.jpg';

const slides = [
  {
    image: onboarding1,
    tag: 'Cleaning',
    title: 'Professional\nCleaners',
    description: 'Book trusted and verified cleaning professionals with just a few taps.',
  },
  {
    image: onboarding2,
    tag: 'Booking',
    title: 'Easy\nBooking',
    description: 'Schedule your cleaning at a time that works best for you. Fast and simple.',
  },
  {
    image: onboarding3,
    tag: 'Results',
    title: 'Spotless\nResults',
    description: 'Enjoy a sparkling clean home every time. Quality guaranteed.',
  },
];

const Home = () => {
  const navigate = useNavigate();
  const { user, role, profile, loading, initialized } = useAuth();
  const { language } = useLanguage();
  const [current, setCurrent] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const logoRef = useRef<HTMLDivElement>(null);
  const tagRef = useRef<HTMLSpanElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const descRef = useRef<HTMLParagraphElement>(null);
  const dotsRef = useRef<HTMLDivElement>(null);
  const btnsRef = useRef<HTMLDivElement>(null);
  const skipRef = useRef<HTMLButtonElement>(null);
  const hasAnimated = useRef(false);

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

  // GSAP entrance animation
  useEffect(() => {
    if (loading || !initialized || hasAnimated.current) return;
    if (user && role) return;
    hasAnimated.current = true;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

      // Set initial states
      gsap.set([logoRef.current, tagRef.current, titleRef.current, descRef.current, dotsRef.current, btnsRef.current, skipRef.current], {
        opacity: 0,
      });
      gsap.set(logoRef.current, { scale: 0.5, y: 40 });
      gsap.set(tagRef.current, { y: 20 });
      gsap.set(titleRef.current, { y: 30 });
      gsap.set(descRef.current, { y: 20 });
      gsap.set(dotsRef.current, { y: 15 });
      gsap.set(btnsRef.current, { y: 30 });
      gsap.set(skipRef.current, { x: 20 });

      tl.to(logoRef.current, { opacity: 1, scale: 1, y: 0, duration: 0.8 })
        .to(skipRef.current, { opacity: 1, x: 0, duration: 0.4 }, '-=0.4')
        .to(tagRef.current, { opacity: 1, y: 0, duration: 0.5 }, '-=0.2')
        .to(titleRef.current, { opacity: 1, y: 0, duration: 0.6 }, '-=0.3')
        .to(descRef.current, { opacity: 1, y: 0, duration: 0.5 }, '-=0.3')
        .to(dotsRef.current, { opacity: 1, y: 0, duration: 0.4 }, '-=0.2')
        .to(btnsRef.current, { opacity: 1, y: 0, duration: 0.6 }, '-=0.3');
    }, containerRef);

    return () => ctx.revert();
  }, [loading, initialized, user, role]);

  // Slide change animation
  const animateSlideChange = useCallback((index: number) => {
    if (index === current) return;
    const tl = gsap.timeline({ defaults: { ease: 'power2.out' } });

    tl.to([tagRef.current, titleRef.current, descRef.current], {
      opacity: 0, y: -15, duration: 0.25, stagger: 0.05,
    })
      .call(() => setCurrent(index))
      .set([tagRef.current, titleRef.current, descRef.current], { y: 20 })
      .to([tagRef.current, titleRef.current, descRef.current], {
        opacity: 1, y: 0, duration: 0.35, stagger: 0.08,
      });
  }, [current]);

  // Auto-advance slides
  useEffect(() => {
    if (loading || !initialized || (user && role)) return;
    const timer = setInterval(() => {
      const next = current >= slides.length - 1 ? 0 : current + 1;
      animateSlideChange(next);
    }, 4000);
    return () => clearInterval(timer);
  }, [current, loading, initialized, user, role, animateSlideChange]);

  if (loading || !initialized || (user && role)) {
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center bg-background gap-4">
        <img src={clinlixLogo} alt="Clinlix" className="h-14 w-14 rounded-2xl object-contain animate-pulse" />
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  const slide = slides[current];

  return (
    <div ref={containerRef} className="flex min-h-[100dvh] flex-col bg-background">
      {/* Skip */}
      <div className="flex justify-end px-5 pt-4">
        <button
          ref={skipRef}
          onClick={() => navigate('/auth')}
          className="text-sm font-semibold text-foreground"
        >
          Skip
        </button>
      </div>

      {/* Logo icon area */}
      <div className="flex flex-1 flex-col items-center justify-center px-6">
        <div ref={logoRef} className="mb-6">
          <div className="flex h-44 w-44 items-center justify-center rounded-[2rem] bg-muted/50">
            <div className="flex h-28 w-28 items-center justify-center rounded-[1.5rem] bg-muted/70">
              <img src={clinlixLogo} alt="Clinlix" className="h-16 w-16 rounded-xl object-contain" />
            </div>
          </div>
        </div>

        {/* Tag */}
        <span ref={tagRef} className="mb-4 rounded-full bg-muted/60 px-5 py-1.5 text-xs font-semibold text-foreground tracking-wide">
          {slide.tag}
        </span>

        {/* Title */}
        <h1
          ref={titleRef}
          className="text-center text-[1.75rem] font-extrabold leading-tight text-foreground whitespace-pre-line"
        >
          {slide.title}
        </h1>

        {/* Description */}
        <p ref={descRef} className="mt-3 text-center text-sm leading-relaxed text-muted-foreground max-w-[280px]">
          {slide.description}
        </p>
      </div>

      {/* Bottom section */}
      <div className="px-6 pb-[env(safe-area-inset-bottom,16px)]">
        {/* Dots */}
        <div ref={dotsRef} className="flex items-center justify-center gap-2 mb-6">
          {slides.map((_, i) => (
            <button
              key={i}
              onClick={() => animateSlideChange(i)}
              className={`h-2 rounded-full transition-all duration-300 ${
                i === current ? 'w-7 bg-foreground' : 'w-2 bg-muted-foreground/30'
              }`}
            />
          ))}
        </div>

        {/* Buttons */}
        <div ref={btnsRef} className="space-y-3 pb-4">
          <button
            onClick={() => navigate('/auth', { state: { mode: 'signup' } })}
            className="w-full rounded-2xl bg-foreground py-4 text-base font-bold text-background active:scale-[0.98] transition-transform"
          >
            {language === 'pt' ? 'Criar Conta' : 'Create Account'}
          </button>
          <button
            onClick={() => navigate('/auth', { state: { mode: 'login' } })}
            className="w-full rounded-2xl border-2 border-foreground bg-background py-4 text-base font-bold text-foreground active:scale-[0.98] transition-transform"
          >
            {language === 'pt' ? 'Entrar' : 'Sign In'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default Home;
