import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Download, CheckCircle, Share, MoreVertical, Smartphone, ArrowLeft, Zap, WifiOff, Bell } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import clinlixLogo from '@/assets/clinlix-logo.png';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const InstallPage = () => {
  const navigate = useNavigate();
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);

  useEffect(() => {
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
    setIsIOS(ios);
    setIsStandalone(window.matchMedia('(display-mode: standalone)').matches);

    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener('beforeinstallprompt', handler);
    window.addEventListener('appinstalled', () => setInstalled(true));

    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    if (navigator.vibrate) navigator.vibrate(30);
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') setInstalled(true);
    setDeferredPrompt(null);
  };

  return (
    <div className="min-h-[100dvh] bg-background flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-card border-b border-border/30">
        <div className="flex items-center px-5 py-3">
          <button
            onClick={() => navigate(-1)}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors active:bg-accent/60 active:scale-95 text-[hsl(var(--purple-icon))]"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="ml-3 text-[17px] font-semibold text-foreground">Install App</h1>
        </div>
      </header>

      {/* Content */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 pb-12">
        {/* App Icon */}
        <div className="mb-6 flex h-24 w-24 items-center justify-center rounded-[28px] bg-card border border-border shadow-lg">
          <img src={clinlixLogo} alt="Clinlix" className="h-16 w-16 object-contain" />
        </div>

        <h2 className="text-2xl font-black text-foreground tracking-tight text-center mb-1">
          Clinlix
        </h2>
        <p className="text-sm text-muted-foreground text-center mb-8 max-w-[280px]">
          Install Clinlix on your device for the best experience — fast, offline-ready, and always at your fingertips.
        </p>

        {/* Status */}
        {isStandalone ? (
          <div className="flex flex-col items-center gap-3 mb-8">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[hsl(var(--purple-icon-bg)/0.12)]">
              <CheckCircle className="h-8 w-8 text-[hsl(var(--purple-icon))]" />
            </div>
            <p className="text-base font-bold text-foreground">Already Installed!</p>
            <p className="text-sm text-muted-foreground text-center max-w-[260px]">
              You're using Clinlix as an installed app. Enjoy the full experience.
            </p>
          </div>
        ) : installed ? (
          <div className="flex flex-col items-center gap-3 mb-8">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[hsl(var(--purple-icon-bg)/0.12)]">
              <CheckCircle className="h-8 w-8 text-[hsl(var(--purple-icon))]" />
            </div>
            <p className="text-base font-bold text-foreground">Installed Successfully!</p>
            <p className="text-sm text-muted-foreground text-center">
              Find Clinlix on your home screen.
            </p>
          </div>
        ) : (
          <>
            {/* Install Button (Android / Desktop) */}
            {deferredPrompt && (
              <Button
                onClick={handleInstall}
                className="w-full max-w-[300px] h-14 rounded-2xl text-base font-bold gap-3 mb-4 bg-[hsl(var(--purple-icon))] hover:bg-[hsl(var(--purple-icon)/0.9)] text-white"
              >
                <Download className="h-5 w-5" />
                Download & Install
              </Button>
            )}

            {/* iOS Instructions */}
            {isIOS && !deferredPrompt && (
              <div className="w-full max-w-[320px] rounded-2xl border border-border bg-card p-5 mb-4">
                <p className="text-sm font-bold text-foreground mb-4 text-center">
                  Install on iPhone / iPad
                </p>
                <div className="space-y-4">
                  <div className="flex items-start gap-3">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[hsl(var(--purple-icon-bg)/0.12)]">
                      <Share className="h-4 w-4 text-[hsl(var(--purple-icon))]" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-foreground">1. Tap Share</p>
                      <p className="text-xs text-muted-foreground">Tap the share icon in Safari's toolbar</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[hsl(var(--purple-icon-bg)/0.12)]">
                      <Smartphone className="h-4 w-4 text-[hsl(var(--purple-icon))]" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-foreground">2. Add to Home Screen</p>
                      <p className="text-xs text-muted-foreground">Scroll down and tap "Add to Home Screen"</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[hsl(var(--purple-icon-bg)/0.12)]">
                      <CheckCircle className="h-4 w-4 text-[hsl(var(--purple-icon))]" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-foreground">3. Confirm</p>
                      <p className="text-xs text-muted-foreground">Tap "Add" to install Clinlix</p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Fallback: no prompt available and not iOS */}
            {!deferredPrompt && !isIOS && (
              <div className="w-full max-w-[320px] rounded-2xl border border-border bg-card p-5 mb-4">
                <p className="text-sm font-bold text-foreground mb-4 text-center">
                  Install from Browser Menu
                </p>
                <div className="flex items-start gap-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[hsl(var(--purple-icon-bg)/0.12)]">
                    <MoreVertical className="h-4 w-4 text-[hsl(var(--purple-icon))]" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-foreground">Open browser menu</p>
                    <p className="text-xs text-muted-foreground">
                      Tap the menu icon (⋮) and select "Install app" or "Add to Home Screen"
                    </p>
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {/* Features */}
        <div className="w-full max-w-[320px] mt-4">
          <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-3 text-center">Why install?</p>
          <div className="grid grid-cols-3 gap-3">
            {[
              { Icon: Zap, label: 'Instant Launch' },
              { Icon: WifiOff, label: 'Works Offline' },
              { Icon: Bell, label: 'Notifications' },
            ].map((f) => (
              <div key={f.label} className="flex flex-col items-center gap-1.5 rounded-2xl bg-card border border-border p-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <f.Icon className="h-4 w-4" strokeWidth={2.25} />
                </span>
                <span className="text-[11px] font-semibold text-foreground text-center leading-tight">{f.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default InstallPage;
