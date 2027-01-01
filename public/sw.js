// MercadoPro Service Worker — Background & Lock-Screen Notifications
const CACHE_NAME = 'mercadopro-assets-v2';
const ICON_ASSETS = [
  '/icon.svg',
  '/manifest.json',
  '/pwa-192x192.png',
  '/pwa-512x512.png',
  '/apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(ICON_ASSETS).catch(() => {}))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k !== CACHE_NAME)
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

// Handle future Web Push payloads (e.g. Firebase Cloud Messaging / server push)
self.addEventListener('push', (event) => {
  let payload = {
    title: 'MercadoPro',
    body: 'Nova atualização na sua lista compartilhada!',
    listId: undefined,
    tag: 'mercadopro-shared',
  };

  if (event.data) {
    try {
      const parsed = event.data.json();
      payload = {
        ...payload,
        title: parsed.title || parsed.notification?.title || payload.title,
        body: parsed.body || parsed.notification?.body || payload.body,
        listId: parsed.data?.listId || parsed.listId,
        tag: parsed.tag || payload.tag,
      };
    } catch {
      payload.body = event.data.text() || payload.body;
    }
  }

  const isBroadcast = String(payload.tag || '').startsWith('broadcast-');
  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: '/pwa-192x192.png',
      badge: '/pwa-192x192.png',
      tag: payload.tag,
      renotify: true,
      silent: false,
      requireInteraction: isBroadcast,
      timestamp: Date.now(),
      vibrate: isBroadcast ? [240, 100, 240, 100, 320] : [180, 90, 180, 90, 260],
      data: {
        listId: payload.listId,
        url: '/',
      },
    })
  );
});

// Allow main app to request a system notification directly via SW registration
self.addEventListener('message', (event) => {
  if (!event.data || event.data.type !== 'SHOW_NOTIFICATION') return;
  const { title, body, tag, listId, requireInteraction } = event.data.payload || {};
  event.waitUntil(
    self.registration.showNotification(title || 'MercadoPro', {
      body: body || 'Nova atualização na lista compartilhada!',
      icon: '/pwa-192x192.png',
      badge: '/pwa-192x192.png',
      tag: tag || `mp-${Date.now()}`,
      renotify: true,
      silent: false,
      requireInteraction: Boolean(requireInteraction),
      vibrate: [180, 90, 180, 90, 260],
      data: {
        listId,
        url: '/',
      },
    })
  );
});

// Focus existing MercadoPro window or open a new one when user taps notification on lock screen
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const listId = event.notification?.data?.listId;

  event.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((clientList) => {
        for (const client of clientList) {
          if ('focus' in client) {
            client.focus();
            if (listId) {
              client.postMessage({ type: 'OPEN_LIST', listId });
            }
            return;
          }
        }
        if (self.clients.openWindow) {
          const targetUrl = listId ? `/?openList=${encodeURIComponent(listId)}` : '/';
          return self.clients.openWindow(targetUrl);
        }
      })
  );
});
