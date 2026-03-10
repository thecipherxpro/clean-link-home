/**
 * PWA Reset & Cache Purge Utilities
 * Production-ready cache clearing, SW reset, and emergency recovery.
 */

const LOG = '[PWA-Reset]';

/** Clear all Cache Storage buckets */
async function clearCacheStorage(): Promise<number> {
  if (!('caches' in window)) return 0;
  try {
    const names = await caches.keys();
    await Promise.all(names.map((n) => caches.delete(n)));
    console.log(LOG, `Cleared ${names.length} cache bucket(s):`, names);
    return names.length;
  } catch (e) {
    console.warn(LOG, 'Cache Storage clear failed:', e);
    return 0;
  }
}

/** Unregister all service workers */
async function unregisterServiceWorkers(): Promise<boolean> {
  if (!('serviceWorker' in navigator)) return false;
  try {
    const registrations = await navigator.serviceWorker.getRegistrations();
    for (const reg of registrations) {
      // Tell waiting SW to activate immediately
      if (reg.waiting) {
        reg.waiting.postMessage({ type: 'SKIP_WAITING' });
      }
      await reg.unregister();
    }
    console.log(LOG, `Unregistered ${registrations.length} service worker(s)`);
    return registrations.length > 0;
  } catch (e) {
    console.warn(LOG, 'SW unregister failed:', e);
    return false;
  }
}

/** Clear localStorage (preserving Supabase auth tokens) */
function clearLocalStorage() {
  try {
    // Preserve auth session so user doesn't get logged out
    const authKey = Object.keys(localStorage).find((k) => k.startsWith('sb-') && k.endsWith('-auth-token'));
    const authValue = authKey ? localStorage.getItem(authKey) : null;

    localStorage.clear();

    // Restore auth
    if (authKey && authValue) {
      localStorage.setItem(authKey, authValue);
    }
    console.log(LOG, 'localStorage cleared (auth preserved)');
  } catch (e) {
    console.warn(LOG, 'localStorage clear failed:', e);
  }
}

/** Clear sessionStorage */
function clearSessionStorage() {
  try {
    sessionStorage.clear();
    console.log(LOG, 'sessionStorage cleared');
  } catch (e) {
    console.warn(LOG, 'sessionStorage clear failed:', e);
  }
}

/** Delete known IndexedDB databases used by workbox/PWA */
async function clearIndexedDB() {
  if (!('indexedDB' in window)) return;
  try {
    const dbs = await indexedDB.databases?.();
    if (!dbs) return;
    const pwaDBs = dbs.filter(
      (db) =>
        db.name &&
        (db.name.startsWith('workbox-') ||
          db.name.includes('precache') ||
          db.name.includes('runtime'))
    );
    for (const db of pwaDBs) {
      if (db.name) {
        indexedDB.deleteDatabase(db.name);
        console.log(LOG, 'Deleted IndexedDB:', db.name);
      }
    }
  } catch (e) {
    console.warn(LOG, 'IndexedDB clear failed:', e);
  }
}

/**
 * Full cache purge — clears everything stale before reload.
 * Does NOT reload the page; caller decides when to reload.
 */
export async function purgeAllCaches(): Promise<void> {
  console.log(LOG, '🧹 Cache purge started');
  await Promise.all([
    clearCacheStorage(),
    unregisterServiceWorkers(),
    clearIndexedDB(),
  ]);
  clearLocalStorage();
  clearSessionStorage();
  console.log(LOG, '✅ Cache purge completed');
}

/**
 * Emergency full reset — available globally for support/debugging.
 * Clears everything and hard-reloads.
 */
export async function resetApp(): Promise<void> {
  console.log(LOG, '🚨 Emergency reset triggered');
  await purgeAllCaches();
  console.log(LOG, '🔄 Reloading app...');
  window.location.reload();
}

// Expose globally for console debugging
if (typeof window !== 'undefined') {
  (window as any).resetApp = resetApp;
  (window as any).purgeAllCaches = purgeAllCaches;
}
