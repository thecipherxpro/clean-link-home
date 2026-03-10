import { useState, useEffect, useCallback, useRef } from 'react';

const POLL_INTERVAL = 60 * 1000; // 60 seconds
const LOG_PREFIX = '[VersionCheck]';

declare global {
  interface Window {
    APP_VERSION?: string;
  }
}

export function useVersionPolling() {
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const dismissed = useRef(false);
  const notified = useRef(false);

  const checkForUpdate = useCallback(async () => {
    // Skip if already notified or dismissed
    if (notified.current || dismissed.current) return;

    const clientVersion = window.APP_VERSION;
    // Skip in dev mode or if version not set
    if (!clientVersion || clientVersion === 'dev') return;

    try {
      const res = await fetch('/version.json?_t=' + Date.now(), {
        cache: 'no-store',
        headers: { 'Cache-Control': 'no-cache' },
      });
      if (!res.ok) return;

      const data = await res.json();
      const serverVersion = data.version;

      console.log(LOG_PREFIX, 'Client:', clientVersion, '| Server:', serverVersion);

      if (serverVersion && serverVersion !== 'dev' && serverVersion !== clientVersion) {
        console.log(LOG_PREFIX, '🔄 Update detected!', { from: clientVersion, to: serverVersion });
        notified.current = true;
        setUpdateAvailable(true);
      }
    } catch {
      // Network error — skip silently
    }
  }, []);

  const applyUpdate = useCallback(async () => {
    console.log(LOG_PREFIX, '🚀 Refresh triggered — clearing caches...');

    // 1. Clear all service worker caches
    if ('caches' in window) {
      try {
        const cacheNames = await caches.keys();
        await Promise.all(cacheNames.map((name) => caches.delete(name)));
        console.log(LOG_PREFIX, 'Cleared', cacheNames.length, 'cache(s)');
      } catch (e) {
        console.warn(LOG_PREFIX, 'Cache clear failed:', e);
      }
    }

    // 2. Tell service worker to skip waiting
    if ('serviceWorker' in navigator) {
      try {
        const reg = await navigator.serviceWorker.getRegistration();
        if (reg?.waiting) {
          reg.waiting.postMessage({ type: 'SKIP_WAITING' });
        }
        // Unregister to ensure clean slate on next load
        await reg?.unregister();
        console.log(LOG_PREFIX, 'Service worker unregistered');
      } catch (e) {
        console.warn(LOG_PREFIX, 'SW cleanup failed:', e);
      }
    }

    // 3. Hard reload — bypass browser cache
    window.location.reload();
  }, []);

  const dismissUpdate = useCallback(() => {
    dismissed.current = true;
    setUpdateAvailable(false);
    console.log(LOG_PREFIX, 'Update dismissed by user');
  }, []);

  // Start polling
  useEffect(() => {
    // Delay first check by 5s to not interfere with initial load
    const timeout = setTimeout(() => {
      checkForUpdate();
    }, 5000);

    const interval = setInterval(checkForUpdate, POLL_INTERVAL);
    return () => {
      clearTimeout(timeout);
      clearInterval(interval);
    };
  }, [checkForUpdate]);

  // Listen for SW controller change (new SW activated externally)
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    const onControllerChange = () => {
      console.log(LOG_PREFIX, 'SW controller changed — update available');
      if (!dismissed.current) setUpdateAvailable(true);
    };
    navigator.serviceWorker.addEventListener('controllerchange', onControllerChange);
    return () => navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange);
  }, []);

  // Listen for visibility change — check immediately when user returns to tab
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        checkForUpdate();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [checkForUpdate]);

  return { updateAvailable, applyUpdate, dismissUpdate };
}
