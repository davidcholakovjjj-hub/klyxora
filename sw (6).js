/* KLYXORA service worker: installable shell + real background Web Push.
   Never touches Supabase API or WebRTC traffic: only "/" and "/index.html" navigations are handled. */
const CACHE = 'klyxora-shell-v1';
const SHELL = ['/index.html', '/manifest.json', '/icons/logo.png'];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE).then((c) => Promise.allSettled(SHELL.map((u) => c.add(u)))));
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

// Network-first for the app shell so updates load immediately; cache only as an offline fallback.
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;                 // Supabase, CDNs, WebRTC signalling: untouched
  if (url.pathname !== '/' && url.pathname !== '/index.html') return;
  event.respondWith((async () => {
    try {
      const fresh = await fetch(req);
      if (fresh && fresh.ok) { const c = await caches.open(CACHE); c.put('/index.html', fresh.clone()); }
      return fresh;
    } catch (_) {
      return (await caches.match('/index.html')) || Response.error();
    }
  })());
});

// Push arrives even when KLYXORA is completely closed.
self.addEventListener('push', (event) => {
  let p = {};
  try { p = event.data ? event.data.json() : {}; } catch (_) { try { p = { body: event.data.text() }; } catch (__) {} }
  const d = p.data || {};
  const type = d.type || p.type || 'message';
  const isCall = type === 'call';
  const options = {
    body: p.body || '',
    icon: p.icon || '/icons/logo.png',
    badge: p.badge || '/icons/logo.png',
    tag: p.tag || (isCall ? 'call' : 'klyxora'),
    renotify: true,
    requireInteraction: isCall || !!p.requireInteraction,
    vibrate: isCall ? [300, 150, 300, 150, 300] : [120],
    data: { url: d.url || p.url || '/', type, senderId: d.senderId || null }
  };
  event.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    // If KLYXORA is open and in focus, the app already shows the message/call itself.
    if (wins.some((w) => w.visibilityState === 'visible' && w.focused)) return;
    await self.registration.showNotification(p.title || 'KLYXORA', options);
  })());
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const d = event.notification.data || {};
  const url = new URL(d.url || '/', self.location.origin);
  // Notifications created by the page itself carry roomId / callId instead of a url.
  if (d.callId && !url.searchParams.get('callId')) url.searchParams.set('callId', d.callId);
  else if (d.roomId && !url.searchParams.get('roomId') && !url.searchParams.get('callId')) url.searchParams.set('roomId', d.roomId);
  const callId = url.searchParams.get('callId'), roomId = url.searchParams.get('roomId');
  event.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const w of wins) {
      if (new URL(w.url).origin === self.location.origin) {
        try { await w.focus(); } catch (_) {}
        w.postMessage(callId ? { type: 'KLYXORA_OPEN_CALL', callId } : { type: 'KLYXORA_OPEN_ROOM', roomId });
        return;
      }
    }
    await self.clients.openWindow(url.href);
  })());
});
