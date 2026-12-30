// Le réveil de To Do Now : il sait à quelle heure réveiller quel téléphone. Le texte des tâches n'y passe pas :
// le téléphone reçoit un signal vide et retrouve lui-même quoi afficher.
// Une exception, si la personne s'en sert : le bouton « noter » de l'écran verrouillé. Sa phrase traverse ce serveur, qui la chiffre
// aussitôt avec une clé que seul le téléphone peut ouvrir, la garde jusqu'à ce qu'il l'ait prise, puis l'efface.
import { DurableObject } from 'cloudflare:workers';

const SITE = 'https://rytrtest1.github.io', AN = 366 * 864e5;
// les seuls endroits où l'on envoie un signal : les services de notification des téléphones et des navigateurs
const HOTES = '^https://(?:[\\w-]+\\.)*(?:push\\.apple\\.com|fcm\\.googleapis\\.com|push\\.services\\.mozilla\\.com|notify\\.windows\\.com)/';
const b64 = x => btoa(String.fromCharCode(...new Uint8Array(typeof x === 'string' ? new TextEncoder().encode(x) : x))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

/** la signature qui prouve au service de notification que le signal vient bien d'ici */
async function signature(endpoint, env) {
  const cle = await crypto.subtle.importKey('jwk', JSON.parse(env.CLE_PRIVEE), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const s = b64(JSON.stringify({ typ: 'JWT', alg: 'ES256' })) + '.' + b64(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: SITE + '/todohere/' }));
  return 'vapid t=' + s + '.' + b64(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, cle, new TextEncoder().encode(s))) + ', k=' + env.CLE_PUBLIQUE;
}

/** un signal vide : il réveille le téléphone, et ne dit rien */
const signal = async (endpoint, env, duree) => { const r = await fetch(endpoint, { method: 'POST', headers: { TTL: String(duree), Urgency: 'high', 'Content-Length': '0', Authorization: await signature(endpoint, env) } }); await r.body?.cancel(); return r; };
const octets = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
/** fermé pour ce téléphone : une clé neuve à chaque phrase, et seul celui qui a l'autre moitié peut rouvrir */
async function fermer(texte, pub) {
  const EC = { name: 'ECDH', namedCurve: 'P-256' }, lui = await crypto.subtle.importKey('raw', octets(pub), EC, false, []), moi = await crypto.subtle.generateKey(EC, true, ['deriveBits']);
  const cle = await crypto.subtle.importKey('raw', await crypto.subtle.digest('SHA-256', await crypto.subtle.deriveBits({ name: 'ECDH', public: lui }, moi.privateKey, 256)), 'AES-GCM', false, ['encrypt']), iv = crypto.getRandomValues(new Uint8Array(12));
  return { e: b64(await crypto.subtle.exportKey('raw', moi.publicKey)), iv: b64(iv), c: b64(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, cle, new TextEncoder().encode(texte))) };
}
const MOIS = 30 * 864e5, PLACE = 60;

/** un par téléphone pour les rappels, et un autre, à part, pour son bouton « noter » */
export class Telephone extends DurableObject {
  // ---------- le bouton « noter »
  async relier({ lire, pub, endpoint }) { const la = await this.ctx.storage.get('boite'); if (la && la.lire !== lire) return false; await this.ctx.storage.put('boite', { lire, pub, endpoint }); if (!la) await this.ctx.storage.setAlarm(Date.now() + 12 * MOIS); return true; }
  async delier(lire) { const la = await this.ctx.storage.get('boite'); if (!la || la.lire !== lire) return false; await this.ctx.storage.deleteAlarm(); await this.ctx.storage.deleteAll(); return true; }
  async noter(texte) {
    const la = await this.ctx.storage.get('boite'); if (!la) return 'inconnu';
    const l = (await this.ctx.storage.get('phrases') || []).filter(x => x.at > Date.now() - MOIS); if (l.length >= PLACE) return 'plein';
    l.push({ id: crypto.randomUUID(), at: Date.now(), ...await fermer(texte, la.pub) }); await this.ctx.storage.put('phrases', l); await this.ctx.storage.setAlarm(Date.now() + 12 * MOIS);
    if (la.endpoint) try { const r = await signal(la.endpoint, this.env, 7 * 86400); if (r.status === 404 || r.status === 410) await this.ctx.storage.put('boite', { ...la, endpoint: '' }); } catch (_) {} // sans signal, l'appli la trouvera en s'ouvrant
    return 'note';
  }
  async prendre(lire, prises) {
    const la = await this.ctx.storage.get('boite'); if (!la || la.lire !== lire) return null; let l = await this.ctx.storage.get('phrases') || [];
    if (prises.length) { l = l.filter(x => !prises.includes(x.id)); await this.ctx.storage.put('phrases', l); } return l;
  }
  // ---------- les rappels
  async regler(endpoint, heures) {
    if (!heures.length) { await this.ctx.storage.deleteAlarm(); await this.ctx.storage.deleteAll(); return; }
    await this.ctx.storage.put({ endpoint, heures });
    await this.ctx.storage.setAlarm(heures[0]);
  }
  async alarm(info) {
    if (await this.ctx.storage.get('boite')) { await this.ctx.storage.deleteAll(); return; } // un bouton dont personne ne s'est servi depuis un an
    const { endpoint, heures } = Object.fromEntries(await this.ctx.storage.get(['endpoint', 'heures'])); if (!endpoint) return;
    const reste = (heures || []).filter(h => h > Date.now() + 1000);
    const r = await signal(endpoint, this.env, 43200);
    if (r.status === 404 || r.status === 410) { await this.ctx.storage.deleteAll(); return; } // l'appli a été supprimée du téléphone : on oublie tout
    if ((r.status === 429 || r.status >= 500) && (info?.retryCount || 0) < 5) throw new Error('service de notification : ' + r.status); // l'alarme réessaie d'elle-même, puis passe au rappel suivant
    if (!r.ok) console.error('refusé', r.status, new URL(endpoint).hostname);
    if (!reste.length) { await this.ctx.storage.deleteAll(); return; }
    await this.ctx.storage.put('heures', reste); await this.ctx.storage.setAlarm(reste[0]);
  }
}

export default {
  async fetch(req, env) {
    const cors = { 'Access-Control-Allow-Origin': env.SITE || SITE, 'Access-Control-Allow-Methods': 'GET, POST', 'Access-Control-Allow-Headers': 'content-type', 'Access-Control-Max-Age': '86400', Vary: 'Origin' }, dire = (x, status = 200) => Response.json(x, { status, headers: cors }), { pathname } = new URL(req.url);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (req.method === 'GET' && pathname === '/cle') return dire({ cle: env.CLE_PUBLIQUE });
    const taille = +req.headers.get('content-length') || 0, boite = c => env.TELEPHONES.getByName('noter ' + c), CODE = /^[\w-]{22}$/;
    // le raccourci de l'iPhone : POST /noter/<code>, avec la phrase, seule ou dans du JSON
    if (req.method === 'POST' && pathname.startsWith('/noter/')) {
      const code = pathname.slice(7), mots = (x, s) => new Response(x, { status: s, headers: { 'content-type': 'text/plain; charset=utf-8' } }); if (!CODE.test(code)) return mots('adresse incomplète : recopie-la depuis To Do Now', 404); if (taille > 8000) return mots('trop long', 413);
      let t = (await req.text()).slice(0, 8000); try { const x = JSON.parse(t); if (x && typeof x === 'object') t = Object.values(x).find(v => typeof v === 'string') || ''; } catch (_) {}
      t = t.replace(/[\u0000-\u0009\u000b-\u001f]/g, ' ').trim().slice(0, 1000); if (!t) return mots('rien entendu', 400);
      const x = await boite(code).noter(t); return x === 'note' ? mots('noté', 200) : x === 'plein' ? mots('ouvre To Do Now, beaucoup de phrases attendent', 429) : mots('adresse inconnue : recopie-la depuis To Do Now', 404);
    }
    if (req.method === 'POST' && pathname === '/boite') {
      if (req.headers.get('origin') !== (env.SITE || SITE)) return dire({ erreur: 'refusé' }, 403); if (taille > 16000) return dire({ erreur: 'trop long' }, 413);
      let x; try { x = JSON.parse((await req.text()).slice(0, 16000)); } catch (_) { return dire({ erreur: 'illisible' }, 400); } const { code, lire, faire } = x || {};
      if (!CODE.test(code) || !/^[\w-]{43}$/.test(lire)) return dire({ erreur: 'incomplet' }, 400); const b = boite(code);
      if (faire === 'relier') { const { pub, endpoint } = x; if (!/^[\w-]{87}$/.test(pub) || endpoint && (typeof endpoint !== 'string' || endpoint.length > 1500 || !new RegExp(env.HOTES || HOTES).test(endpoint))) return dire({ erreur: 'incomplet' }, 400); return await b.relier({ lire, pub, endpoint: endpoint || '' }) ? dire({ ok: 1 }) : dire({ erreur: 'refusé' }, 403); }
      if (faire === 'delier') return dire({ ok: await b.delier(lire) ? 1 : 0 });
      const l = await b.prendre(lire, Array.isArray(x.prises) ? x.prises.filter(y => typeof y === 'string').slice(0, 200) : []); return l ? dire({ phrases: l }) : dire({ erreur: 'inconnu' }, 404);
    }
    if (req.method !== 'POST' || pathname !== '/rappels') return dire({ erreur: 'rien ici' }, 404);
    if (req.headers.get('origin') !== (env.SITE || SITE)) return dire({ erreur: 'refusé' }, 403);
    if (taille > 16000) return dire({ erreur: 'trop long' }, 413);
    let x; try { x = JSON.parse((await req.text()).slice(0, 16000)); } catch (_) { return dire({ erreur: 'illisible' }, 400); }
    const { qui, endpoint, heures } = x || {}, n = Date.now();
    if (!/^[\w-]{32,64}$/.test(qui) || !Array.isArray(heures) || heures.length > 300 || typeof endpoint !== 'string' || endpoint.length > 1500 || !new RegExp(env.HOTES || HOTES).test(endpoint)) return dire({ erreur: 'incomplet' }, 400);
    const l = [...new Set(heures.filter(h => Number.isInteger(h) && h > n - 6e4 && h < n + AN))].sort((a, b) => a - b);
    await env.TELEPHONES.getByName(qui).regler(endpoint, l); return dire({ ok: l.length });
  },
};
