// Avec du réseau, la dernière version ; sans réseau, celle d'avant.
const NOM = 'to-do-here', TOUT = ['./', 'style.css', 'appli.js', 'quand.js', 'couper.js', 'courses.js', 'dehors.js', 'manifest.webmanifest', 'logo.svg', 'icone-180.png', 'icone-192.png', 'police/instrument-sans.woff2'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(NOM).then(c => c.addAll(TOUT))); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(NOM), vieux = () => c.match(e.request, { ignoreSearch: true });
    try { const x = await Promise.race([fetch(e.request), new Promise((_, non) => setTimeout(non, 2500))]); if (x.ok) c.put(e.request, x.clone()); return x; } catch (_) { return await vieux() || fetch(e.request); }
  })());
});
