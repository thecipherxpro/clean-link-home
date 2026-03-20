import { useEffect, useRef } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { usePushNotifications } from '@/hooks/use-push-notifications';
import { sendWelcomeNotification } from '@/lib/push-notifications';

/**
 * Silently triggers push subscribe() once per session, 1.5s after login.
 * Renders nothing — mount it inside authenticated layouts.
 */
export function PushNotificationPrompt() {
  const { user, role, initialized } = useAuth();
  const { status, subscribe } = usePushNotifications(user?.id);
  const prompted = useRef(false);

  useEffect(() => {
    if (!initialized || !user || !role) return;
    if (prompted.current) return;
    if (status !== 'unsubscribed') return; // already subscribed, denied, or unsupported

    prompted.current = true;

    const timer = setTimeout(async () => {
      try {
        const subscribed = await subscribe();
        if (subscribed) {
          await sendWelcomeNotification(user.id, role);
        }
      } catch (err) {
        console.error('Push notification prompt failed:', err);
      }
    }, 1500);

    return () => clearTimeout(timer);
  }, [initialized, user, role, status, subscribe]);

  return null;
}
