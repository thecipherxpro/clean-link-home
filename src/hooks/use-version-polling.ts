import { useState, useEffect, useCallback, useRef } from 'react';
import { purgeAllCaches } from '@/lib/pwa-reset';

const POLL_INTERVAL = 60_000; // 60 seconds
const LOG = '[VersionCheck]';

declare global {
  interface Window {
    APP_VERSION?: string;
  }
}

export function useVersionPolling() {
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);

  // Guard flags — persist across re-renders, reset only on full page reload
  const hasNotified = useRef(false);
  const hasDismissed = useRef(false);
  const isApplying = useRef(false);

  const checkForUpdate = useCallback(async () => {
    // Skip if already notified, dismissed, or applying
    if (hasNotified.current || hasDismissed.current || isApplying.current) return;

    const clientVersion = window.APP_VERSION;
    if (!clientVersion || clientVersion === 'dev') return;

    try {
      const res = await fetch('/version.json?_t=' + Date.now(), {
        cache: 'no-store',
        headers: { 'Cache-Control': 'no-cache, no-store', Pragma: 'no-cache' },
      });
      if (!res.ok) return;

      const data = await res.json();
      const serverVersion = data?.version;

      console.log(LOG, 'Client:', clientVersion, '| Server:', serverVersion);

      if (
        serverVersion &&
        serverVersion !== 'dev' &&
        serverVersion !== clientVersion
      ) {
        console.log(LOG, '🔄 Update detected!', { from: clientVersion, to: serverVersion });
        hasNotified.current = true; // one-time flag
        setUpdateAvailable(true);
      }
    } catch {
      // Network error — skip silently
    }
  }, []);

  /** Purge all caches + reload */
  const applyUpdate = useCallback(async () => {
    if (isApplying.current) return; // prevent double-trigger
    isApplying.current = true;
    setIsUpdating(true);

    console.log(LOG, '🚀 Applying update — purging caches...');
    await purgeAllCaches();

    console.log(LOG, '🔄 Reloading app...');
    window.location.reload();
  }, []);

  /** Dismiss — stops further checks this session */
  const dismissUpdate = useCallback(() => {
    hasDismissed.current = true;
    setUpdateAvailable(false);
    console.log(LOG, 'Update dismissed by user');
  }, []);

  // Polling timer
  useEffect(() => {
    const timeout = setTimeout(checkForUpdate, 5_000); // first check after 5s
    const interval = setInterval(checkForUpdate, POLL_INTERVAL);
    return () => {
      clearTimeout(timeout);
      clearInterval(interval);
    };
  }, [checkForUpdate]);

  // SW controller change (new SW activated externally)
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    const handler = () => {
      console.log(LOG, 'SW controller changed');
      if (!hasDismissed.current && !hasNotified.current) {
        hasNotified.current = true;
        setUpdateAvailable(true);
      }
    };
    navigator.serviceWorker.addEventListener('controllerchange', handler);
    return () => navigator.serviceWorker.removeEventListener('controllerchange', handler);
  }, []);

  // Check on tab re-focus
  useEffect(() => {
    const handler = () => {
      if (document.visibilityState === 'visible') checkForUpdate();
    };
    document.addEventListener('visibilitychange', handler);
    return () => document.removeEventListener('visibilitychange', handler);
  }, [checkForUpdate]);

  return { updateAvailable, isUpdating, applyUpdate, dismissUpdate };
}
