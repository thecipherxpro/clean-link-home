import { supabase } from '@/integrations/supabase/client';

const VAPID_PUBLIC_KEY = 'BGr83YP76QvkZcEFNqvfvteg8_w_QW8kliISKUHiZoEakinru_JeKU6gRyELVd8Td-gerkfvaKdTnC0cRbOwaYM';

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(base64);
  const arr = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) arr[i] = raw.charCodeAt(i);
  return arr;
}

/**
 * Check if the browser supports Push notifications
 */
export function isPushSupported(): boolean {
  return 'Notification' in window && 'serviceWorker' in navigator && 'PushManager' in window;
}

/**
 * Get current push subscription status
 */
export async function getSubscriptionStatus(): Promise<'subscribed' | 'unsubscribed' | 'denied' | 'unsupported'> {
  if (!isPushSupported()) return 'unsupported';
  if (Notification.permission === 'denied') return 'denied';

  try {
    const registration = await navigator.serviceWorker.ready;
    const subscription = await registration.pushManager.getSubscription();
    return subscription ? 'subscribed' : 'unsubscribed';
  } catch {
    return 'unsubscribed';
  }
}

/**
 * Request notification permission and subscribe for Web Push.
 * Returns true if permission was granted (push subscription may or may not succeed).
 */
export async function requestPermissionAndSubscribe(userId: string): Promise<boolean> {
  // Check PushManager support (hides/disables UI if not available)
  if (!isPushSupported()) {
    console.warn('Push API is not supported in this browser');
    return false;
  }

  // Already denied — don't prompt again
  if (Notification.permission === 'denied') {
    console.warn('Notification permission was previously denied');
    return false;
  }

  // Request permission first (gives more control over when the prompt shows)
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') return false;

  // Subscribe via PushManager
  try {
    const registration = await navigator.serviceWorker.ready;

    // Check existing subscription first
    let subscription = await registration.pushManager.getSubscription();

    if (!subscription) {
      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY) as BufferSource,
      });
    }

    // Save subscription to backend
    await saveSubscription(userId, subscription);
    return true;
  } catch (err) {
    console.error('Push subscription failed, but permission was granted:', err);
    return true; // Permission granted — push subscription can retry later
  }
}

/**
 * Unsubscribe from push notifications
 */
export async function unsubscribeFromPush(userId: string): Promise<boolean> {
  if (!('serviceWorker' in navigator)) return false;

  try {
    const registration = await navigator.serviceWorker.ready;
    const subscription = await registration.pushManager.getSubscription();

    if (subscription) {
      const endpoint = subscription.endpoint;
      await subscription.unsubscribe();

      // Remove from database
      await supabase
        .from('push_subscriptions')
        .delete()
        .eq('user_id', userId)
        .eq('endpoint', endpoint);
    }

    return true;
  } catch (err) {
    console.error('Unsubscribe failed:', err);
    return false;
  }
}

/**
 * Save push subscription to the backend
 */
async function saveSubscription(userId: string, subscription: PushSubscription): Promise<void> {
  const key = subscription.getKey('p256dh');
  const auth = subscription.getKey('auth');

  if (!key || !auth) {
    console.warn('Push subscription keys unavailable');
    return;
  }

  // Convert to base64url (not base64) to match Web Push standard
  const p256dh = arrayBufferToBase64Url(key);
  const authKey = arrayBufferToBase64Url(auth);

  const { error } = await supabase.from('push_subscriptions').upsert(
    {
      user_id: userId,
      endpoint: subscription.endpoint,
      p256dh: p256dh,
      auth: authKey,
    },
    { onConflict: 'user_id,endpoint' }
  );

  if (error) console.error('Failed to save push subscription:', error);
}

/**
 * Convert ArrayBuffer to base64url string (Web Push standard format)
 */
function arrayBufferToBase64Url(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export async function sendWelcomeNotification(userId: string, role: string): Promise<void> {
  const titles: Record<string, string> = {
    customer: 'Welcome to Clinlix! 🏠',
    provider: 'Welcome to Clinlix! 💼',
    admin: 'Welcome to Clinlix! ⚙️',
  };

  const bodies: Record<string, string> = {
    customer: 'Ready to book your next cleaning? Browse available services now.',
    provider: 'Check available jobs in your area and start earning.',
    admin: 'Your admin dashboard is ready. Monitor your platform.',
  };

  try {
    await supabase.functions.invoke('send-push-notification', {
      body: {
        user_id: userId,
        title: titles[role] || titles.customer,
        body: bodies[role] || bodies.customer,
        data: { type: 'welcome', role },
      },
    });
  } catch (err) {
    console.error('Failed to send welcome notification:', err);
  }
}
