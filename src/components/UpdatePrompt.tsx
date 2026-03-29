import { useVersionPolling } from '@/hooks/use-version-polling';
import { useRef, useEffect } from 'react';
import { RefreshCw, X, Loader2 } from 'lucide-react';
import gsap from 'gsap';

const UpdatePrompt = () => {
  const { updateAvailable, isUpdating, applyUpdate, dismissUpdate } = useVersionPolling();
  const bannerRef = useRef<HTMLDivElement>(null);
  const isVisible = updateAvailable || isUpdating;

  // GSAP slide-in / slide-out
  useEffect(() => {
    if (!bannerRef.current) return;
    if (isVisible) {
      gsap.fromTo(
        bannerRef.current,
        { y: -80, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.5, ease: 'power3.out' }
      );
    } else {
      gsap.to(bannerRef.current, {
        y: -80, opacity: 0, duration: 0.3, ease: 'power2.in',
      });
    }
  }, [isVisible]);

  if (!isVisible) return null;

  return (
    <div
      ref={bannerRef}
      className="fixed top-0 left-0 right-0 z-[9999] safe-top"
      style={{ opacity: 0 }}
    >
      <div className="mx-4 mt-4 flex items-center gap-3 rounded-2xl border border-border bg-card p-3 shadow-lg backdrop-blur-sm">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10">
          {isUpdating ? (
            <Loader2 className="h-5 w-5 text-primary animate-spin" />
          ) : (
            <RefreshCw className="h-5 w-5 text-primary" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          {isUpdating ? (
            <>
              <p className="text-sm font-semibold text-foreground">Updating app…</p>
              <p className="text-xs text-muted-foreground">Loading the latest version.</p>
            </>
          ) : (
            <>
              <p className="text-sm font-semibold text-foreground">New version available</p>
              <p className="text-xs text-muted-foreground">Refresh the app to update.</p>
            </>
          )}
        </div>
        {!isUpdating && (
          <>
            <button
              onClick={applyUpdate}
              className="shrink-0 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground active:scale-95 transition-transform"
            >
              Refresh
            </button>
            <button
              onClick={dismissUpdate}
              className="shrink-0 rounded-lg p-1.5 text-muted-foreground hover:bg-accent active:scale-95 transition-transform"
              aria-label="Dismiss update"
            >
              <X className="h-4 w-4" />
            </button>
          </>
        )}
      </div>
    </div>
  );
};

export default UpdatePrompt;
