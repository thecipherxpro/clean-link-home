import { useState, useEffect } from 'react';
import clinlixLogo from '@/assets/clinlix-logo.png';

/**
 * Native-style splash screen shown during PWA cold-start.
 * Auto-fades out after the app hydrates.
 * Uses the brand primary dark navy and the Clinlix logo.
 */
const SplashScreen = () => {
  const [visible, setVisible] = useState(true);
  const [fadeOut, setFadeOut] = useState(false);

  const isStandalone = window.matchMedia('(display-mode: standalone)').matches
    || (window.navigator as any).standalone === true;

  useEffect(() => {
    if (!isStandalone) {
      setVisible(false);
      return;
    }
    // Start fade after a brief delay to let app hydrate
    const fadeTimer = setTimeout(() => setFadeOut(true), 800);
    // Remove from DOM after fade completes
    const removeTimer = setTimeout(() => setVisible(false), 1400);
    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(removeTimer);
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      className={`fixed inset-0 z-[9999] flex flex-col items-center justify-center transition-opacity duration-500 ${
        fadeOut ? 'opacity-0' : 'opacity-100'
      }`}
      style={{ backgroundColor: 'hsl(222, 47%, 11%)' }}
    >
      {/* Logo with pulse animation */}
      <div className="flex flex-col items-center gap-5 animate-splash-enter">
        <div className="flex h-24 w-24 items-center justify-center rounded-[28px] bg-white/10 backdrop-blur-sm shadow-2xl">
          <img
            src={clinlixLogo}
            alt="Clinlix"
            className="h-16 w-16 object-contain"
          />
        </div>
        <h1
          className="text-[28px] font-black tracking-tight"
          style={{ color: 'hsl(250, 100%, 97%)' }}
        >
          Clinlix
        </h1>
        <p
          className="text-sm font-medium opacity-60"
          style={{ color: 'hsl(250, 100%, 97%)' }}
        >
          Home Cleaning Marketplace
        </p>
      </div>

      {/* Bottom loading indicator */}
      <div className="absolute bottom-16 flex flex-col items-center gap-3">
        <div className="h-1 w-16 overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full animate-splash-loader"
            style={{ backgroundColor: 'hsl(258, 89%, 66%)' }}
          />
        </div>
      </div>
    </div>
  );
};

export default SplashScreen;
