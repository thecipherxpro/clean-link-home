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

export async function requestPermissionAndSubscribe(userId: string): Promise<boolean> {
  // Check basic Notification API support (works on all modern desktop & mobile browsers)
  if (!('Notification' in window)) {
    console.warn('Notifications not supported in this browser');
    return false;
  }

  // Already denied — don't bother
  if (Notification.permission === 'denied') {
    console.warn('Notification permission was previously denied');
    return false;
  }

  // Request permission (this shows the browser prompt on both desktop & mobile)
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') return false;

  // If Push API + Service Worker are available, subscribe for push notifications
  if ('serviceWorker' in navigator && 'PushManager' in window) {
    try {
      const registration = await navigator.serviceWorker.ready;
      let subscription = await registration.pushManager.getSubscription();

      if (!subscription) {
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY) as BufferSource,
        });
      }

      const key = subscription.getKey('p256dh');
      const auth = subscription.getKey('auth');
      if (!key || !auth) {
        console.warn('Push subscription keys unavailable, permission granted but push not saved');
        return true; // Permission was granted even if push sub failed
      }

      const p256dh = btoa(String.fromCharCode(...new Uint8Array(key)));
      const authKey = btoa(String.fromCharCode(...new Uint8Array(auth)));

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
      return true;
    } catch (err) {
      console.error('Push subscription failed, but permission was granted:', err);
      return true; // Permission granted — push subscription can retry later
    }
  }

  // No SW/PushManager (e.g. dev mode) but permission was granted
  console.info('Notification permission granted (no push subscription — SW not available)');
  return true;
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
