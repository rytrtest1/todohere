/* Sonner même appli fermée. Le téléphone garde, dans sa petite base, quoi dire et quand. Le serveur reçoit seulement les heures
   et l'adresse de notification de ce téléphone ; à l'heure dite il envoie un signal vide, et le téléphone affiche lui-même le texte. */
const Reveil = (() => {
  const SERVEUR = 'https://to-do-here.rytrtest1.workers.dev';
  const iphone = /iP(hone|ad|od)/.test(navigator.userAgent), possible = window.self === window.top && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  const base = () => new Promise((oui, non) => { const r = indexedDB.open('to-do-here', 1); r.onupgradeneeded = () => r.result.createObjectStore('x'); r.onsuccess = () => oui(r.result); r.onerror = () => non(r.error); });
  const ecrire = async (k, v) => { const b = await base(); await new Promise((oui, non) => { const t = b.transaction('x', 'readwrite'); t.objectStore('x').put(v, k); t.oncomplete = oui; t.onerror = () => non(t.error); }); b.close(); };
  const lire = async k => { const b = await base(), v = await new Promise((oui, non) => { const r = b.transaction('x').objectStore('x').get(k); r.onsuccess = () => oui(r.result); r.onerror = () => non(r.error); }); b.close(); return v; };
  const octets = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  async function moi() { let q = await lire('qui'); if (!q) { q = Array.from(crypto.getRandomValues(new Uint8Array(24)), x => x.toString(16).padStart(2, '0')).join(''); await ecrire('qui', q); } return q; } // un numéro au hasard, sans rapport avec la personne
  async function abonnement() {
    const sw = await navigator.serviceWorker.ready; let a = await sw.pushManager.getSubscription();
    if (!a) { const { cle } = await (await fetch(SERVEUR + '/cle')).json(); a = await sw.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: octets(cle) }); } return a;
  }
  const envoyer = async (endpoint, heures) => { const r = await fetch(SERVEUR + '/rappels', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ qui: await moi(), endpoint, heures }) }); if (!r.ok) throw new Error('serveur ' + r.status); };
  const permis = () => possible && Notification.permission === 'granted', refuse = () => possible && Notification.permission === 'denied';
  /** à appeler dans un toucher */
  async function demander() { try { const p = await Notification.requestPermission(); if (p !== 'granted') return false; await abonnement(); return true; } catch (e) { return false; } }
  let dernier = null;
  async function confier(l) {
    if (!permis()) return false; try {
      await ecrire('rappels', l); const a = await abonnement(), heures = [...new Set(l.map(x => x.at))], cle = a.endpoint + heures.join(); if (dernier === null) dernier = await lire('confie') || '';
      if (cle === dernier) return true; await envoyer(a.endpoint, heures); dernier = cle; await ecrire('confie', cle); return true;
    } catch (e) { return false; } // sans réseau : on réessaie au prochain changement, ou dès qu'il revient
  }
  async function taire() { try { await ecrire('rappels', []); const a = await (await navigator.serviceWorker.ready).pushManager.getSubscription(); dernier = ''; await ecrire('confie', ''); if (a) { try { await envoyer(a.endpoint, []); } finally { await a.unsubscribe(); } } } catch (e) {} }
  /* Le bouton « noter » de l'écran verrouillé : un raccourci envoie la phrase au serveur, qui la ferme avec notre clé et nous fait signe.
     Le code sert à déposer, « lire » à prendre : celui qui a l'adresse du bouton peut ajouter une phrase, jamais en lire une. */
  const b64 = x => btoa(String.fromCharCode(...new Uint8Array(x))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), hasard = n => b64(crypto.getRandomValues(new Uint8Array(n)));
  const boite = async (n, x) => { const r = await fetch(SERVEUR + '/boite', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code: n.code, lire: n.lire, ...x }) }); if (!r.ok) throw Object.assign(new Error('serveur ' + r.status), { status: r.status }); return r.json(); };
  const ouvrable = !!(window.crypto && crypto.subtle && window.indexedDB), adresse = n => SERVEUR + '/noter/' + n.code;
  const ici = async () => { try { return permis() ? (await abonnement()).endpoint : ''; } catch (e) { return ''; } };
  const relier = async n => { const endpoint = await ici(); await boite(n, { faire: 'relier', pub: n.pub, endpoint }); n.endpoint = endpoint; await ecrire('noter', n); };
  /** l'adresse à mettre dans le raccourci, ou null */
  async function bouton() { try { const n = await lire('noter'); return n ? adresse(n) : null; } catch (e) { return null; } }
  async function creerBouton() {
    let n = await lire('noter'); if (!n) { const k = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveBits']); n = { code: hasard(16), lire: hasard(32), pub: b64(await crypto.subtle.exportKey('raw', k.publicKey)), priv: k.privateKey }; }
    await relier(n); return adresse(n);
  }
  async function oterBouton() { const n = await lire('noter'); if (!n) return; await boite(n, { faire: 'delier' }); await ecrire('noter', undefined); await ecrire('liste', undefined); deja = ''; }
  async function rouvrir(n, x) {
    const EC = { name: 'ECDH', namedCurve: 'P-256' }, elle = await crypto.subtle.importKey('raw', octets(x.e), EC, false, []), k = await crypto.subtle.importKey('raw', await crypto.subtle.digest('SHA-256', await crypto.subtle.deriveBits({ name: 'ECDH', public: elle }, n.priv, 256)), 'AES-GCM', false, ['decrypt']);
    return { id: x.id, at: x.at, texte: new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: octets(x.iv) }, k, octets(x.c))) };
  }
  /** les phrases arrivées : [{ id, at, texte }], celles que le téléphone a déjà reçues et celles qui attendent encore */
  async function arrivees() {
    const n = await lire('noter'); if (!n) return []; const l = new Map((await lire('arrivees') || []).map(x => [x.id, x]));
    try { const { phrases } = await boite(n, {}); for (const x of phrases) if (!l.has(x.id)) try { l.set(x.id, await rouvrir(n, x)); } catch (e) { l.set(x.id, { id: x.id, at: x.at, texte: '' }); } if (await ici() !== n.endpoint) await relier(n); } catch (e) { if (e.status === 404) try { await relier(n); } catch (_) {} } // sans réseau : celles d'ici suffisent
    return [...l.values()].sort((a, b) => a.at - b.at);
  }
  /** rangées dans la liste : plus rien n'en reste ailleurs */
  async function prises(ids) { dernier = ''; const n = await lire('noter'); await ecrire('arrivees', (await lire('arrivees') || []).filter(x => !ids.includes(x.id))); await ecrire('confie', ''); if (n) await boite(n, { prises: ids }); }
  /** ce qui reste à faire, pour que le bouton sache cocher quand l'appli est fermée. Sans bouton, rien n'est gardé. */
  let deja = ''; async function liste(l) { if (!ouvrable) return; const x = JSON.stringify(l); if (x === deja) return; try { if (!await lire('noter')) return; await ecrire('liste', l); deja = x; } catch (e) {} }
  return { ouvrable, bouton, creerBouton, oterBouton, arrivees, prises, possible, iphone, permis, refuse, demander, confier, taire, liste };
})();
