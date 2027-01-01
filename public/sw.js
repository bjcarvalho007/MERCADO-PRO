// MercadoPro Service Worker — Full Offline Support + Background & Lock-Screen Notifications
const CACHE_VERSION = 'v3';
const APP_CACHE = `mercadopro-app-${CACHE_VERSION}`;
const FONTS_CACHE = 'mercadopro-fonts-v1';

// Replaced at build time by vite.config.ts with all hashed JS/CSS/image files
const PRECACHE_ASSETS = /*__PRECACHE_MANIFEST__*/[];

const CORE_SHELL_ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/icon.svg',
  '/pwa-192x192.png',
  '/pwa-512x512.png',
  '/pwa-maskable-512x512.png',
  '/apple-touch-icon.png',
];

const BYPASS_HOST_PATTERNS = [
  'firestore.googleapis.com',
  'firebase.googleapis.com',
  'firebaseinstallations.googleapis.com',
  'identitytoolkit.googleapis.com',
  'securetoken.googleapis.com',
  'www.googleapis.com',
  'fcm.googleapis.com',
  'cloudfunctions.net',
];

function shouldBypassRequest(url) {
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return true;
  if (BYPASS_HOST_PATTERNS.some((host) => url.hostname.includes(host))) return true;
  // Never interfere with Vite dev HMR websocket/client polling
  if (url.pathname.startsWith('/@vite') || url.pathname.startsWith('/__vite')) return true;
  return false;
}

function isFontRequest(url) {
  return (
    url.hostname === 'fonts.googleapis.com' ||
    url.hostname === 'fonts.gstatic.com'
  );
}

function isCacheableStaticAsset(request, url) {
  if (url.origin !== self.location.origin) return false;
  if (url.pathname.startsWith('/assets/')) return true;
  const dest = request.destination;
  if (dest === 'script' || dest === 'style' || dest === 'image' || dest === 'font' || dest === 'manifest') {
    return true;
  }
  return /\.(?:js|mjs|css|png|jpg|jpeg|svg|webp|ico|woff2?|json)$/i.test(url.pathname);
}

async function cacheUrlsSafely(cacheName, urls) {
  const cache = await caches.open(cacheName);
  const unique = Array.from(new Set(urls.filter(Boolean)));
  await Promise.all(
    unique.map(async (rawUrl) => {
      try {
        const res = await fetch(rawUrl, { cache: 'reload' });
        if (res && (res.ok || res.type === 'opaque')) {
          await cache.put(rawUrl, res);
        }
      } catch {
        // Skip unreachable individual assets so install/warm never breaks
      }
    })
  );
}

self.addEventListener('install', (event) => {
  const toCache = [...CORE_SHELL_ASSETS, ...PRECACHE_ASSETS];
  event.waitUntil(
    cacheUrlsSafely(APP_CACHE, toCache).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  const keep = new Set([APP_CACHE, FONTS_CACHE]);
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => !keep.has(k)).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

async function handleNavigationRequest(request) {
  const cache = await caches.open(APP_CACHE);
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3500);
    const networkResponse = await fetch(request, { signal: controller.signal });
    clearTimeout(timeoutId);

    if (networkResponse && networkResponse.ok) {
      cache.put('/index.html', networkResponse.clone()).catch(() => {});
      cache.put('/', networkResponse.clone()).catch(() => {});
    }
    return networkResponse;
  } catch {
    return (
      (await cache.match(request, { ignoreSearch: true })) ||
      (await cache.match('/index.html')) ||
      (await cache.match('/')) ||
      new Response(
        '<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>MercadoPro Offline</title><style>body{font-family:system-ui,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;background:#F7F9F8;color:#202824;padding:24px;text-align:center}button{background:#16A36A;color:#fff;border:0;padding:12px 24px;border-radius:14px;font-weight:700;margin-top:16px;font-size:15px}</style></head><body><div><h2>Você está offline</h2><p>Abra o MercadoPro uma vez com internet para salvar todos os recursos no aparelho.</p><button onclick="location.reload()">Tentar novamente</button></div></body></html>',
        { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
      )
    );
  }
}

async function handleFontRequest(request) {
  const cache = await caches.open(FONTS_CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;
  try {
    const networkResponse = await fetch(request);
    if (networkResponse && (networkResponse.ok || networkResponse.type === 'opaque')) {
      cache.put(request, networkResponse.clone()).catch(() => {});
    }
    return networkResponse;
  } catch {
    return cached || Response.error();
  }
}

async function handleStaticAssetRequest(request) {
  const cache = await caches.open(APP_CACHE);
  const cached = await cache.match(request);

  const networkPromise = fetch(request)
    .then((networkResponse) => {
      if (networkResponse && networkResponse.ok) {
        cache.put(request, networkResponse.clone()).catch(() => {});
      }
      return networkResponse;
    })
    .catch(() => null);

  if (cached) {
    // Serve immediately offline/online and update in background when online
    return cached;
  }

  const networkResponse = await networkPromise;
  if (networkResponse) return networkResponse;

  return Response.error();
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }

  if (shouldBypassRequest(url)) return;

  if (request.mode === 'navigate') {
    event.respondWith(handleNavigationRequest(request));
    return;
  }

  if (isFontRequest(url)) {
    event.respondWith(handleFontRequest(request));
    return;
  }

  if (isCacheableStaticAsset(request, url)) {
    event.respondWith(handleStaticAssetRequest(request));
    return;
  }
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

// Handle messages from the main app (notifications + offline cache warming)
self.addEventListener('message', (event) => {
  if (!event.data) return;

  if (event.data.type === 'WARM_OFFLINE_CACHE') {
    const urls = Array.isArray(event.data.urls) ? event.data.urls : [];
    const safeUrls = urls.filter((u) => {
      try {
        const parsed = new URL(u, self.location.origin);
        return parsed.origin === self.location.origin && !shouldBypassRequest(parsed);
      } catch {
        return false;
      }
    });
    event.waitUntil(cacheUrlsSafely(APP_CACHE, [...CORE_SHELL_ASSETS, ...safeUrls]));
    return;
  }

  if (event.data.type !== 'SHOW_NOTIFICATION') return;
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
