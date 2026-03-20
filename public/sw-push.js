// Push notification event handler for service worker
// This file is imported by the generated Workbox service worker

self.addEventListener('push', (event) => {
  if (!event.data) {
    console.warn('Push event received but no data');
    return;
  }

  let notificationData;
  try {
    notificationData = event.data.json();
  } catch (e) {
    notificationData = {
      title: 'Clinlix',
      body: event.data.text(),
    };
  }

  const title = notificationData.title || 'Clinlix';
  const options = {
    body: notificationData.body || '',
    icon: notificationData.icon || '/icons/icon-192.png',
    badge: notificationData.badge || '/icons/icon-72.png',
    data: notificationData.data || {},
    tag: notificationData.tag || `clinlix-${Date.now()}`,
    renotify: !!notificationData.tag,
    vibrate: [100, 50, 100],
    actions: notificationData.actions || [],
  };

  event.waitUntil(
    self.registration.showNotification(title, options)
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  const data = event.notification.data || {};
  let targetUrl = '/';

  // Route based on notification type
  if (data.type === 'booking' && data.booking_id) {
    targetUrl = `/booking/${data.booking_id}`;
  } else if (data.type === 'message' && data.booking_id) {
    targetUrl = `/booking/${data.booking_id}`;
  } else if (data.type === 'payment') {
    targetUrl = '/customer/payments';
  } else if (data.url) {
    targetUrl = data.url;
  }

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      // Focus existing window if available
      for (const client of clientList) {
        if (client.url.includes(self.location.origin) && 'focus' in client) {
          client.navigate(targetUrl);
          return client.focus();
        }
      }
      // Otherwise open new window
      return clients.openWindow(targetUrl);
    })
  );
});

self.addEventListener('notificationclose', (event) => {
  // Optional: track notification dismissals
  console.log('Notification closed:', event.notification.tag);
});
