/* KLYXORA service worker: installable shell + background Web Push.
   Works on both root domains and subpath hosts (e.g., GitHub Pages).
   Never touches Supabase API, /api/* routes, or WebRTC traffic. */
const CACHE = 'klyxora-shell-v3';
const BASE_URL = new URL('./', self.location.href);
const BASE_PATH = BASE_URL.pathname;
const INDEX_URL = new URL('index.html', BASE_URL).href;
const SHELL = [
  BASE_URL.href,
  INDEX_URL,
  new URL('manifest.json', BASE_URL).href,
  new URL('icons/logo.png', BASE_URL).href,
  new URL('icons/favicon-192.png', BASE_URL).href,
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE).then((c) => Promise.allSettled(SHELL.map((u) => c.add(u))))
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)));
      await self.clients.claim();
    })()
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return;
  const isEntry =
    url.pathname === BASE_PATH ||
    url.pathname === BASE_PATH.replace(/\/$/, '') ||
    url.pathname === BASE_PATH + 'index.html';
  if (!isEntry) return;

  event.respondWith(
    (async () => {
      try {
        const fresh = await fetch(req);
        if (fresh && fresh.ok) {
          const c = await caches.open(CACHE);
          c.put(INDEX_URL, fresh.clone());
        }
        return fresh;
      } catch {
        return (await caches.match(INDEX_URL)) || Response.error();
      }
    })()
  );
});

self.addEventListener('push', (event) => {
  let p = {};
  try {
    p = event.data ? event.data.json() : {};
  } catch {
    try {
      p = { body: event.data ? event.data.text() : '' };
    } catch {
      p = {};
    }
  }
  const d = p.data || {};
  const type = d.type || p.type || 'message';
  const isCall = type === 'call';
  const options = {
    body: p.body || '',
    icon: p.icon || new URL('icons/favicon-192.png', BASE_URL).href,
    badge: p.badge || new URL('icons/favicon-96.png', BASE_URL).href,
    tag: p.tag || (isCall ? 'call' : 'klyxora'),
    renotify: true,
    requireInteraction: isCall || !!p.requireInteraction,
    vibrate: isCall ? [300, 150, 300, 150, 300] : [120],
    data: { url: d.url || p.url || BASE_URL.href, type, senderId: d.senderId || null },
  };
  event.waitUntil(
    (async () => {
      const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      if (wins.some((w) => w.visibilityState === 'visible' && w.focused)) return;
      await self.registration.showNotification(p.title || 'KLYXORA', options);
    })()
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const d = event.notification.data || {};
  const url = new URL(d.url || BASE_URL.href, BASE_URL);
  if (url.origin !== self.location.origin) {
    url.href = BASE_URL.href;
  }
  if (d.callId && !url.searchParams.get('callId')) url.searchParams.set('callId', d.callId);
  else if (d.roomId && !url.searchParams.get('roomId') && !url.searchParams.get('callId')) {
    url.searchParams.set('roomId', d.roomId);
  }
  const callId = url.searchParams.get('callId');
  const roomId = url.searchParams.get('roomId');
  event.waitUntil(
    (async () => {
      const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      for (const w of wins) {
        if (new URL(w.url).origin === self.location.origin) {
          try {
            await w.focus();
          } catch {
            // focus may be blocked by browser policy
          }
          w.postMessage(
            callId ? { type: 'KLYXORA_OPEN_CALL', callId } : { type: 'KLYXORA_OPEN_ROOM', roomId }
          );
          return;
        }
      }
      await self.clients.openWindow(url.href);
    })()
  );
});
