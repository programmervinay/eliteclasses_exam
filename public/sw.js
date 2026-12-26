// Elite_Classes Service Worker - PWA & Push Notifications
const CACHE_NAME = 'elite-classes-v5';
const STATIC_ASSETS = [
  '/',
  '/manifest.json',
  '/icons/logo.png',
  '/icons/icon-192x192.png',
  '/icons/icon-512x512.png',
  '/icons/apple-touch-icon.png',
  '/favicon.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(STATIC_ASSETS).catch((err) => {
        console.warn('PWA cache pre-fetch warning:', err);
      });
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

// Network-first strategy with cache fallback
self.addEventListener('fetch', (event) => {
  // Only handle GET requests and http/https schemes
  if (event.request.method !== 'GET' || !event.request.url.startsWith('http')) {
    return;
  }

  // Skip supabase and api calls from cache
  if (event.request.url.includes('supabase.co') || event.request.url.includes('/api/')) {
    return;
  }

  const networkReq =
    event.request.mode === 'navigate'
      ? new Request(event.request, { cache: 'no-cache' })
      : event.request;

  event.respondWith(
    fetch(networkReq)
      .then((networkResponse) => {
        // Cache successful local responses
        if (
          networkResponse &&
          networkResponse.status === 200 &&
          networkResponse.type === 'basic'
        ) {
          const responseToCache = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseToCache);
          });
        }
        return networkResponse;
      })
      .catch(() => {
        return caches.match(event.request).then((cachedResponse) => {
          if (cachedResponse) {
            return cachedResponse;
          }
          // Fallback to root if navigating
          if (event.request.mode === 'navigate') {
            return caches.match('/');
          }
        });
      })
  );
});

// Native Background Web Push Event (Triggered even when App is closed)
self.addEventListener('push', (event) => {
  let data = {};
  if (event.data) {
    try {
      data = event.data.json();
    } catch (e) {
      data = {
        title: 'Elite Classes Alert',
        message: event.data.text(),
      };
    }
  }

  const title = data.title || 'Elite Classes Announcement';
  const body = data.message || data.body || 'You have a new update from Sir Vinay.';
  const linkUrl = data.link_url || data.url || '/dashboard';
  const origin = self.location ? self.location.origin : '';
  const iconUrl = origin ? `${origin}/icons/icon-192x192.png` : '/icons/icon-192x192.png';

  const options = {
    body,
    icon: iconUrl,
    badge: iconUrl,
    vibrate: [200, 100, 200, 100, 200],
    tag: data.tag || `elite-notif-${Date.now()}`,
    renotify: true,
    data: {
      url: linkUrl,
    },
  };

  event.waitUntil(
    self.registration.showNotification(title, options).catch((err) => {
      console.warn('showNotification failed with rich options, falling back:', err);
      return self.registration.showNotification(title, { body });
    })
  );
});

// Push notification handling
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || '/dashboard';

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      for (const client of windowClients) {
        if (client.url && 'focus' in client) {
          client.focus();
          if ('navigate' in client) {
            client.navigate(targetUrl);
          }
          return;
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(targetUrl);
      }
    })
  );
});
