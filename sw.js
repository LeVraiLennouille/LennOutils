'use strict';
const VERSION = '__BUILD__', PRECACHE = [], FALLBACK = {}, CORE = 'lo-core-' + VERSION, RUN = 'lo-run';

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CORE).then(c => Promise.all(PRECACHE.map(u => c.add(u).catch(() => null)))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('lo-core-') && k !== CORE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

async function swr(req, cacheName) {
  const c = await caches.open(cacheName), hit = await c.match(req);
  const net = fetch(req).then(r => { if (r && (r.ok || r.type === 'opaque')) c.put(req, r.clone()); return r; }).catch(() => null);
  return hit || (await net) || Response.error();
}
async function nav(req) {
  const url = new URL(req.url), c = await caches.match(req, { ignoreSearch: true });
  try {
    const r = await fetch(req);
    if (r.ok) (await caches.open(RUN)).put(req, r.clone());
    return r;
  } catch (e) {
    return c || (await caches.match(FALLBACK[url.pathname] || '/index.html')) || Response.error();
  }
}
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (req.mode === 'navigate') return e.respondWith(nav(req));
  if (url.origin === location.origin) return e.respondWith(caches.match(req).then(h => h || swr(req, CORE)));
  if (/(^|\.)(jsdelivr\.net|cdnjs\.cloudflare\.com|unpkg\.com)$/.test(url.hostname)) e.respondWith(swr(req, RUN));
});
