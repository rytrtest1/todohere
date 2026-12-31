// Une version arrive entière ou pas du tout : chaque fichier est vérifié, et tant qu'il en manque un, on garde celle d'avant.
const VERSION = '8f52853902', FICHIERS = {"./": "8e3074505e3bfda1", "style.css": "fcf0846e3769e4ce", "appli.js": "11e8e29f8e670b96", "devine.js": "e9287db8d565291a", "quand.js": "c64d05def1468b41", "mots.js": "60f0dd30814fa113", "couper.js": "78befa354eaeefca", "courses.js": "c184ec879c80f887", "dehors.js": "fc8438aba1ab5c65", "reveil.js": "4d2c7ede560d8990", "ecran.js": "a8506161ea5c2b0d", "importer.js": "8f01324d287f1ccd", "manifest.webmanifest": "a6f72b4b5f07b690", "logo.svg": "1b2f2a9db974a8ae", "icone-180.png": "08dbf2a42bc53eb6", "icone-192.png": "20337483fa77552f", "police/instrument-sans.woff2": "2ee17598a98d8a59"}, NOM = 'to-do-here-' + VERSION;
try { importScripts(...['devine.js', 'quand.js', 'mots.js', 'couper.js', 'courses.js'].map(f => f + '?v=' + FICHIERS[f])); } catch (_) {} // pour répondre ce qui a été compris
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(NOM);
  try {
    await Promise.all(Object.entries(FICHIERS).map(async ([f, empreinte]) => {
      const x = await fetch(f + '?v=' + empreinte, { cache: 'reload' }); if (!x.ok) throw 0;
      const d = new Uint8Array(await crypto.subtle.digest('SHA-256', await x.clone().arrayBuffer())); if ([...d.slice(0, 8)].map(n => n.toString(16).padStart(2, '0')).join('') !== empreinte) throw 0;
      await c.put(f, x);
    }));
  } catch (x) { await caches.delete(NOM); throw x; }
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  const l = (await caches.keys()).filter(k => /^to-do-here/.test(k) && k !== NOM && k !== 'to-do-here-lecture'), melange = l.includes('to-do-here'); for (const k of l) await caches.delete(k);
  await self.clients.claim(); if (melange) for (const c of await self.clients.matchAll({ type: 'window' })) c.navigate(c.url).catch(() => {}); // les anciennes versions pouvaient se mélanger : on repart d'une version entière
})()));
// de quoi lire les captures : lourd, gardé à part, une fois pour toutes
async function lecture(q) { const c = await caches.open('to-do-here-lecture'), l = await c.match(q); if (l) return l; const x = await fetch(q); if (x.ok) c.put(q, x.clone()); return x; }
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => { const c = await caches.open(NOM); return await c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true }) || (/\/lecture\//.test(e.request.url) ? await lecture(e.request) : fetch(e.request)); })());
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
  const dire = [], liste = await lire(b, 'liste'), avant = (await lire(b, 'rappels') || []).filter(x => x.at > Date.now()); let rappels = avant;
  for (const x of neuves) { let titre = 'noté : ' + x.texte, corps = '';
    try { const o = liste && Quand.ordres(x.texte, liste.filter(t => !t.fait));
      if (o && !o.vague) { // « enlève le lait des courses et ajoute du beurre »
        const q = new Date(x.at), l = [], T = new Set(o.dans ? [o.dans] : []), oublier = le => { rappels = rappels.filter(y => y.le !== le && !String(y.le).startsWith(le + '/')); };
        for (const y of o.ordres) { const { t, x: s } = y; if (t && (s || y.op === 'mettre')) T.add(t);
          if (y.op === 'fait') { if (s) { s.f = 1; oublier(s.le); if (t.sous.every(z => z.f)) { t.fait = 1; oublier(t.le); } } else { t.fait = 1; oublier(t.le); } l.push('✓ ' + (s ? s.m : t.mot)); }
          else if (y.op === 'changer') { l.push(s.m + ' → ' + y.m); s.m = y.m; }
          else if (y.op === 'oter') { l.push('− ' + (s ? s.m : t.mot)); oublier(s ? s.le : t.le); if (s) t.sous = t.sous.filter(z => z !== s); else t.fait = 1; }
          else for (const m of y.quoi) { const lu = Quand.lire(m, q), n = lu.mot && !lu.r ? { ...lu, mot: Mots.bas(lu.mot), r: null, depuis: x.at } : { mot: m, depuis: x.at }, le = (t ? t.le : 'v' + x.id) + '/' + n.mot; if (t) { const d = (t.sous ??= []).find(z => Quand.meme(z.m, n.mot)); if (d) d.f = 0; else t.sous.push({ m: n.mot, f: 0, le }); } const d = Quand.rappel(n, q); if (d && +d > Date.now()) rappels = [...rappels, { at: +d, le, titre: n.mot, corps: t ? t.mot : '' }]; l.push('+ ' + n.mot); } }
        const nom = T.size === 1 ? [...T][0].mot : ''; dire.push({ titre: (nom ? nom + ' : ' : '') + (l.join(', ') || (o.entre ? 'laquelle ? ' + o.entre.join(', ') : 'pas trouvé, ' + o.manque.join(', '))), corps: !l.length ? 'RIEN N’A CHANGÉ' : o.manque.length ? 'PAS TROUVÉ : ' + o.manque.join(', ').toUpperCase() : o.entre ? 'LAQUELLE ? ' + o.entre.join(', ').toUpperCase() : '', le: x.id }); continue;
      }
      const fin = liste && Quand.fini(x.texte, liste.filter(t => !t.fait));
      if (fin) { // « j'ai fait la vaisselle »
        if (!fin.faites) { dire.push(fin.entre ? { titre: 'laquelle ? ' + fin.entre.join(', '), corps: 'RIEN N’EST COCHÉ', le: x.id } : { titre: 'pas dans ta liste : ' + x.texte, corps: 'RIEN N’EST COCHÉ', le: x.id }); continue; }
        const soir = new Date(x.at).setHours(24, 0, 0, 0); let reste = '';
        for (const { t, x: s } of fin.faites) {
          if (s) { s.f = 1; rappels = rappels.filter(y => y.le !== s.le); const n = t.sous.filter(y => !y.f).length; if (n) { reste = t.mot + ', reste ' + n; continue; } }
          t.fait = 1; rappels = rappels.filter(y => y.le !== t.le && !String(y.le).startsWith(t.le + '/') || t.r && y.at >= soir);
        }
        dire.push({ titre: 'fait : ' + fin.faites.map(({ t, x: s }) => s ? s.m : t.mot).join(', '), corps: reste.toUpperCase(), le: x.id }); continue;
      }
      const q = new Date(x.at); if (liste) { // « ajoute du lait aux courses », « 60 ans de papa : louer une sono »
        const a = Quand.ajout(x.texte); let v = null, plus = {}; if (a && a.a) { let t = Quand.trouver(a.a, liste); if (!t) { const lu = Quand.lire(a.a, q); if (lu.mot && !lu.r && (t = Quand.trouver(lu.mot, liste))) for (const k of ['q', 'al', 'rappel']) if (lu[k]) plus[k] = lu[k]; } if (t) v = { t, quoi: a.quoi }; } else if (!a) v = Quand.dansTache(x.texte, liste, q);
        if (v) {
          let sonne = false; const pas = v.quoi.map(m => { const lu = Quand.lire(m, q), y = lu.mot && !lu.r ? { ...lu, ...plus } : { mot: m, ...plus }; return { ...y, mot: Mots.bas(y.mot), r: null, sous: undefined, depuis: x.at }; });
          for (const y of pas) { const le = v.t.le + '/' + y.mot, deja = (v.t.sous ??= []).find(z => Quand.meme(z.m, y.mot)); if (deja) deja.f = 0; else v.t.sous.push({ m: y.mot, f: 0, le }); const d = Quand.rappel(y, q); if (d && +d > Date.now()) { rappels = [...rappels, { at: +d, le, titre: y.mot, corps: v.t.mot }]; sonne = true; } }
          dire.push({ titre: 'ajouté : ' + pas.map(y => y.mot).join(', '), corps: [pas.length === 1 && pas[0].q ? Quand.direTout(pas[0], new Date()).toUpperCase() : '', sonne ? 'ÇA SONNERA' : '', 'dans ' + v.t.mot].filter(Boolean).join(', '), le: x.id }); continue;
        }
      }
      const l = Quand.couper(x.texte, q).filter(y => y.mot).map(y => ({ ...y, mot: Mots.bas(y.mot), r: y.r || null, depuis: x.at, le: x.at }));
      if (l.length) { titre = 'noté : ' + l.map(y => y.mot + (y.sous ? ' : ' + y.sous.join(', ') : '')).join(' ; '); if (l.length === 1) corps = [l[0].q ? Quand.direTout(l[0], new Date()) : '', l[0].imp ? 'important' : ''].filter(Boolean).join(', '); }
      for (const y of l) { if (liste) liste.push({ le: 'v' + x.id, mot: y.mot, ...(y.q && { q: { j: y.q.j } }), ...(y.r && { r: 1 }), ...(y.sous && { sous: y.sous.map(m => ({ m, f: 0 })) }) }); const d = Quand.rappel(y, new Date(x.at)); if (d && +d > Date.now()) { rappels = [...rappels, { at: +d, le: 'v' + x.id, titre: y.mot, corps: '' }]; corps = [corps, 'ça sonnera'].filter(Boolean).join(', '); } } } catch (_) {}
    dire.push({ titre, corps: corps.toUpperCase(), le: x.id }); }
  if (liste && neuves.length) await ecrire(b, 'liste', liste.filter(t => !t.fait));
  if (rappels !== avant) try { const l = rappels.sort((x, y) => x.at - y.at), qui = await lire(b, 'qui'), a = await self.registration.pushManager.getSubscription(); await ecrire(b, 'rappels', l); await ecrire(b, 'confie', ''); if (qui && a) await poster('/rappels', { qui, endpoint: a.endpoint, heures: [...new Set(l.map(x => x.at))].slice(0, 250) }); } catch (_) {}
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
