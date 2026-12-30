// Avec du réseau, la dernière version ; sans réseau, celle d'avant.
try { importScripts('devine.js', 'quand.js', 'mots.js', 'couper.js', 'courses.js'); } catch (_) {} // pour répondre ce qui a été compris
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
// le bouton « noter » : la phrase attend au serveur, fermée avec notre clé. On la prend, on l'ouvre, on dit ce qu'on a compris ; l'appli la rangera en s'ouvrant.
const SERVEUR = 'https://to-do-here.rytrtest1.workers.dev', octets = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)), poster = (ou, x) => fetch(SERVEUR + ou, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(x) });
async function noter() {
  const b = await base(), n = await lire(b, 'noter'); if (!n) { b.close(); return []; }
  const r = await poster('/boite', { code: n.code, lire: n.lire }); if (!r.ok) { b.close(); return []; }
  const la = await lire(b, 'arrivees') || [], vues = await lire(b, 'montrees') || [], neuves = [], EC = { name: 'ECDH', namedCurve: 'P-256' };
  for (const x of (await r.json()).phrases) if (!vues.includes(x.id)) try {
    const elle = await crypto.subtle.importKey('raw', octets(x.e), EC, false, []), k = await crypto.subtle.importKey('raw', await crypto.subtle.digest('SHA-256', await crypto.subtle.deriveBits({ name: 'ECDH', public: elle }, n.priv, 256)), 'AES-GCM', false, ['decrypt']);
    neuves.push({ id: x.id, at: x.at, texte: new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: octets(x.iv) }, k, octets(x.c))) });
  } catch (_) {}
  await ecrire(b, 'arrivees', [...la.filter(x => !neuves.some(y => y.id === x.id)), ...neuves]); await ecrire(b, 'montrees', [...vues, ...neuves.map(x => x.id)].slice(-200));
  const dire = [], sonner = [];
  for (const x of neuves) { let titre = x.texte, corps = '';
    try { const q = new Date(x.at), l = Quand.couper(x.texte, q).filter(y => y.mot).map(y => ({ ...y, mot: Mots.bas(y.mot), r: y.r || null, depuis: x.at, le: x.at }));
      if (l.length) { titre = l.map(y => y.mot + (y.sous ? ' : ' + y.sous.join(', ') : '')).join(' ; '); if (l.length === 1) corps = [l[0].q ? Quand.direTout(l[0], new Date()) : '', l[0].imp ? 'important' : ''].filter(Boolean).join(', '); }
      for (const y of l) { const d = Quand.rappel(y, new Date(x.at)); if (d && +d > Date.now()) { sonner.push({ at: +d, le: 'v' + x.id, titre: y.mot, corps: '' }); corps = [corps, 'ça sonnera'].filter(Boolean).join(', '); } } } catch (_) {}
    dire.push({ titre: 'noté : ' + titre, corps: corps.toUpperCase(), le: x.id }); }
  if (sonner.length) try { const l = [...(await lire(b, 'rappels') || []).filter(x => x.at > Date.now()), ...sonner].sort((x, y) => x.at - y.at), qui = await lire(b, 'qui'), a = await self.registration.pushManager.getSubscription(); await ecrire(b, 'rappels', l); await ecrire(b, 'confie', ''); if (qui && a) await poster('/rappels', { qui, endpoint: a.endpoint, heures: [...new Set(l.map(x => x.at))].slice(0, 250) }); } catch (_) {}
  b.close(); (await self.clients.matchAll({ type: 'window' })).forEach(c => c.postMessage('noter')); return dire;
}
self.addEventListener('push', e => e.waitUntil((async () => {
  let dus = []; const n = Date.now();
  const notes = await noter().catch(() => []); // une phrase dite à l'écran verrouillé
  try {
    const b = await base(), l = await lire(b, 'rappels') || [], dits = await lire(b, 'dits') || [];
    dus = l.filter(x => x.at <= n + 6e4 && x.at > n - 12 * 36e5 && !dits.includes(x.at + '.' + x.le)); await ecrire(b, 'dits', [...dits, ...dus.map(x => x.at + '.' + x.le)].slice(-200)); b.close();
  } catch (_) {}
  dus.push(...notes); if (!dus.length) dus = [{ titre: 'to do now', corps: 'une chose à faire', le: 0 }]; // le téléphone exige que chaque signal se voie
  await Promise.all(dus.map(x => self.registration.showNotification(x.titre, { body: x.corps || '', tag: String(x.le), icon: 'icone-192.png', lang: 'fr' })));
})()));
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(self.clients.matchAll({ type: 'window' }).then(l => l[0] ? l[0].focus() : self.clients.openWindow('./'))); });
