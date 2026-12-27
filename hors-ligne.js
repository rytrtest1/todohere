// Avec du réseau, la dernière version ; sans réseau, celle d'avant.
const NOM = 'to-do-here', TOUT = ['./', 'style.css', 'appli.js', 'devine.js', 'quand.js', 'mots.js', 'couper.js', 'courses.js', 'dehors.js', 'reveil.js', 'ecran.js', 'importer.js', 'manifest.webmanifest', 'logo.svg', 'icone-180.png', 'icone-192.png', 'police/instrument-sans.woff2'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(NOM).then(c => c.addAll(TOUT))); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(NOM), vieux = () => c.match(e.request, { ignoreSearch: true });
    try { const x = await Promise.race([fetch(e.request.mode === 'navigate' ? e.request.url : e.request, { cache: 'no-cache' }), new Promise((_, non) => setTimeout(non, 2500))]); if (x.ok) c.put(e.request, x.clone()); return x; } catch (_) { return await vieux() || fetch(e.request); }
  })());
});

// ---------- le rappel ----------
// Le signal arrive vide : le texte est déjà ici, dans la base du téléphone, écrit par l'appli.
const base = () => new Promise((oui, non) => { const r = indexedDB.open('to-do-here', 1); r.onupgradeneeded = () => r.result.createObjectStore('x'); r.onsuccess = () => oui(r.result); r.onerror = () => non(r.error); });
const lire = (b, k) => new Promise((oui, non) => { const r = b.transaction('x').objectStore('x').get(k); r.onsuccess = () => oui(r.result); r.onerror = () => non(r.error); });
const ecrire = (b, k, v) => new Promise((oui, non) => { const t = b.transaction('x', 'readwrite'); t.objectStore('x').put(v, k); t.oncomplete = oui; t.onerror = () => non(t.error); });
self.addEventListener('push', e => e.waitUntil((async () => {
  let dus = []; const n = Date.now();
  try {
    const b = await base(), l = await lire(b, 'rappels') || [], dits = await lire(b, 'dits') || [];
    dus = l.filter(x => x.at <= n + 6e4 && x.at > n - 12 * 36e5 && !dits.includes(x.at + '.' + x.le)); await ecrire(b, 'dits', [...dits, ...dus.map(x => x.at + '.' + x.le)].slice(-200)); b.close();
  } catch (_) {}
  if (!dus.length) dus = [{ titre: 'to do here', corps: 'une chose à faire', le: 0 }]; // le téléphone exige que chaque signal se voie
  await Promise.all(dus.map(x => self.registration.showNotification(x.titre, { body: x.corps || '', tag: String(x.le), icon: 'icone-192.png', lang: 'fr' })));
})()));
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(self.clients.matchAll({ type: 'window' }).then(l => l[0] ? l[0].focus() : self.clients.openWindow('./'))); });
