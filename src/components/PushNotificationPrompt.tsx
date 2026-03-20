import { useEffect, useRef } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { usePushNotifications } from '@/hooks/use-push-notifications';

const welcomeMessages: Record<string, { title: string; body: string }> = {
  customer: {
    title: 'Welcome to Clinlix! 🏠',
    body: 'Ready to book your next cleaning? Browse available services now.',
  },
  provider: {
    title: 'Welcome to Clinlix! 💼',
    body: 'Check available jobs in your area and start earning.',
  },
  admin: {
    title: 'Welcome to Clinlix! ⚙️',
    body: 'Your admin dashboard is ready. Monitor your platform.',
  },
};

/**
 * Silently triggers push subscribe() once per session, 1.5s after login.
 * Shows a local welcome notification immediately after permission is granted.
 */
export function PushNotificationPrompt() {
  const { user, role, initialized } = useAuth();
  const { status, subscribe } = usePushNotifications(user?.id);
  const prompted = useRef(false);

  useEffect(() => {
    if (!initialized || !user || !role) return;
    if (prompted.current) return;
    if (status !== 'unsubscribed') return;

    prompted.current = true;

    const timer = setTimeout(async () => {
      try {
        const subscribed = await subscribe();
        if (subscribed) {
          // Show welcome notification locally via service worker — instant, no round-trip
          const registration = await navigator.serviceWorker.ready;
          const msg = welcomeMessages[role] || welcomeMessages.customer;
          await registration.showNotification(msg.title, {
            body: msg.body,
            icon: '/icons/icon-192.png',
            badge: '/icons/icon-72.png',
            tag: 'clinlix-welcome',
            vibrate: [100, 50, 100],
          });
        }
      } catch (err) {
        console.error('Push notification prompt failed:', err);
      }
    }, 1500);

    return () => clearTimeout(timer);
  }, [initialized, user, role, status, subscribe]);

  return null;
}
