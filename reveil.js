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
  return { possible, iphone, permis, refuse, demander, confier, taire };
})();
