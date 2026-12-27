/* Network first: visitors always get the newest site; the cache is only used offline. Never caches the API, the admin or orders. */
const CACHE = 'mamaboon-2'; /* 2 = the copies with the video in the corner are deleted (27 Dec 2026) */
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(['/index.html', '/css/site.css', '/css/polices.css', '/js/catalogue.js', '/js/art.js', '/js/en.js', '/js/site.js', '/assets/logo-mamaboon.png'])).catch(() => {})); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(n => n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || /^\/(api\/|g\/|admin|commande|js\/admin|css\/admin)/.test(u.pathname)) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok && r.type === 'basic' && !u.searchParams.has('d')) { const c = r.clone(); caches.open(CACHE).then(k => k.put(e.request, c)).catch(() => {}); } return r; })
    .catch(async () => (await caches.match(e.request)) || (await caches.match(e.request, { ignoreSearch: true })) || (e.request.mode === 'navigate' ? (await caches.match('/index.html')) : null) || Response.error()));
});
