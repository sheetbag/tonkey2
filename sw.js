/* Tonkey offline: nettverk først (så du alltid får nyeste versjon), cache som reserve. */
const C = 'tonkey-v1';
const CORE = ['./', 'index.html', 'okt.html', 'core.js', 'manifest.webmanifest',
  'formogfarge/', 'bunnlinja/', 'gitar/', 'gitar/innhold.js', 'gitar/lyd.js', 'gitar/okt.js', 'gitar/spilldata.js', 'gitar/spill.js', 'icons/ff-192.png', 'icons/bl-192.png', 'icons/ff-512.png'];

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(C).then(c => Promise.all(CORE.map(u => c.add(u).catch(() => {})))));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  const font = u.host === 'fonts.googleapis.com' || u.host === 'fonts.gstatic.com';
  if (font) {
    e.respondWith(caches.match(r).then(hit => hit || fetch(r).then(res => { const cp = res.clone(); caches.open(C).then(c => c.put(r, cp)); return res; })));
    return;
  }
  if (u.origin !== location.origin) return;
  e.respondWith(fetch(r).then(res => {
    if (res.ok) { const cp = res.clone(); caches.open(C).then(c => c.put(r.url.split('?')[0], cp)); }
    return res;
  }).catch(() => caches.match(r, { ignoreSearch: true }).then(hit => hit || caches.match(r.url.split('?')[0]))));
});
