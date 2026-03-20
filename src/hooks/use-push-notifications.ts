import { useState, useEffect, useCallback } from 'react';
import { isPushSupported, requestPermissionAndSubscribe, unsubscribeFromPush, getSubscriptionStatus } from '@/lib/push-notifications';

type PushStatus = 'subscribed' | 'unsubscribed' | 'denied' | 'unsupported' | 'loading';

export function usePushNotifications(userId: string | undefined) {
  const [status, setStatus] = useState<PushStatus>('loading');

  useEffect(() => {
    if (!userId) {
      setStatus('unsupported');
      return;
    }
    getSubscriptionStatus().then(setStatus);
  }, [userId]);

  const subscribe = useCallback(async (): Promise<boolean> => {
    if (!userId || !isPushSupported()) return false;
    const ok = await requestPermissionAndSubscribe(userId);
    const newStatus = await getSubscriptionStatus();
    setStatus(newStatus);
    return ok;
  }, [userId]);

  const unsubscribe = useCallback(async (): Promise<boolean> => {
    if (!userId) return false;
    const ok = await unsubscribeFromPush(userId);
    if (ok) setStatus('unsubscribed');
    return ok;
  }, [userId]);

  return { status, subscribe, unsubscribe, isSupported: isPushSupported() };
}
