/* Kitchen and counter apps: network first, the app itself opens offline; orders are never cached. */
const CACHE = 'mb-tablette-1', COQUE = ['/css/tablette.css', '/css/polices.css', '/js/tablette.js', '/js/routines.js', '/js/cuisine.js', '/js/caisse.js', '/assets/logo-mamaboon.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(COQUE)).catch(() => {})); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/')) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok && r.type === 'basic') { const c = r.clone(); caches.open(CACHE).then(k => k.put(e.request, c)).catch(() => {}); } return r; }).catch(async () => (await caches.match(e.request, { ignoreSearch: true })) || Response.error()));
});
