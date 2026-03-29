import { useState, useEffect } from 'react';
import { useLanguage } from '@/i18n/LanguageContext';
import { WifiOff } from 'lucide-react';
import { cn } from '@/lib/utils';

const OfflineBanner = () => {
  const [isOffline, setIsOffline] = useState(!navigator.onLine);
  const [showReconnected, setShowReconnected] = useState(false);
  const { language } = useLanguage();
  const pt = language === 'pt';

  useEffect(() => {
    const handleOffline = () => {
      setIsOffline(true);
      setShowReconnected(false);
    };
    const handleOnline = () => {
      setIsOffline(false);
      setShowReconnected(true);
      setTimeout(() => setShowReconnected(false), 3000);
    };

    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);
    return () => {
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
    };
  }, []);

  if (!isOffline && !showReconnected) return null;

  return (
    <div
      className={cn(
        'fixed top-0 left-0 right-0 z-[9999] flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium transition-colors duration-300',
        isOffline
          ? 'bg-destructive text-destructive-foreground'
          : 'bg-emerald-600 text-white'
      )}
    >
      {isOffline ? (
        <>
          <WifiOff className="h-4 w-4" />
          {pt ? 'Sem ligação à internet' : 'No internet connection'}
        </>
      ) : (
        pt ? 'Ligação restabelecida' : 'Back online'
      )}
    </div>
  );
};

export default OfflineBanner;
