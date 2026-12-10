/* Service Worker: berkas statis dimuat dari cache lebih dulu (stale-while-revalidate).
   Permintaan ke Google Apps Script (lintas-origin) TIDAK pernah disentuh/di-cache. */
const CACHE = 'bt-static-v3';
const ASSETS = ['./', 'index.html', 'css/style.css', 'js/config.js', 'js/api.js', 'js/core.js', 'js/public.js', 'js/auth.js', 'js/panel.js', 'js/butterfly.js', 'js/attract.js', 'js/app.js'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).catch(() => {})); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(e.request, { ignoreSearch: true });
    const net = fetch(e.request).then(r => { if (r && r.ok) c.put(e.request, r.clone()); return r; }).catch(() => hit);
    return hit || net;
  }));
});
