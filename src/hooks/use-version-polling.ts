import { useState, useEffect, useCallback, useRef } from 'react';

const POLL_INTERVAL = 5 * 60 * 1000; // 5 minutes
const VERSION_KEY = 'clinlix_app_version';

export function useVersionPolling() {
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const knownVersion = useRef<string | null>(null);

  const checkForUpdate = useCallback(async () => {
    try {
      const res = await fetch('/meta.json?t=' + Date.now(), { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      const serverVersion = data.version;

      if (!knownVersion.current) {
        // First check — store the version
        knownVersion.current = serverVersion;
        const stored = localStorage.getItem(VERSION_KEY);
        if (stored && stored !== serverVersion) {
          // Version changed since last visit
          setUpdateAvailable(true);
          localStorage.setItem(VERSION_KEY, serverVersion);
        } else {
          localStorage.setItem(VERSION_KEY, serverVersion);
        }
      } else if (serverVersion !== knownVersion.current) {
        // Version changed while app is running
        knownVersion.current = serverVersion;
        localStorage.setItem(VERSION_KEY, serverVersion);
        setUpdateAvailable(true);
      }
    } catch {
      // Network error — skip
    }
  }, []);

  const applyUpdate = useCallback(() => {
    // Tell service worker to skip waiting if available
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.getRegistration().then((reg) => {
        if (reg?.waiting) {
          reg.waiting.postMessage({ type: 'SKIP_WAITING' });
        }
      });
    }
    // Hard reload to get new assets
    window.location.reload();
  }, []);

  const dismissUpdate = useCallback(() => {
    setUpdateAvailable(false);
  }, []);

  useEffect(() => {
    checkForUpdate();
    const interval = setInterval(checkForUpdate, POLL_INTERVAL);
    return () => clearInterval(interval);
  }, [checkForUpdate]);

  // Also listen for SW controller change (new SW activated)
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;

    const onControllerChange = () => {
      setUpdateAvailable(true);
    };

    navigator.serviceWorker.addEventListener('controllerchange', onControllerChange);
    return () => navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange);
  }, []);

  return { updateAvailable, applyUpdate, dismissUpdate };
}
