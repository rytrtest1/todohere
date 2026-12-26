// Le réveil de To Do Here. Il sait une seule chose : à quelle heure réveiller quel téléphone.
// Le texte des tâches ne passe jamais ici : le téléphone reçoit un signal vide et retrouve lui-même quoi afficher.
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

/** un par téléphone */
export class Telephone extends DurableObject {
  async regler(endpoint, heures) {
    if (!heures.length) { await this.ctx.storage.deleteAlarm(); await this.ctx.storage.deleteAll(); return; }
    await this.ctx.storage.put({ endpoint, heures });
    await this.ctx.storage.setAlarm(heures[0]);
  }
  async alarm(info) {
    const { endpoint, heures } = Object.fromEntries(await this.ctx.storage.get(['endpoint', 'heures'])); if (!endpoint) return;
    const reste = (heures || []).filter(h => h > Date.now() + 1000);
    const r = await fetch(endpoint, { method: 'POST', headers: { TTL: '43200', Urgency: 'high', 'Content-Length': '0', Authorization: await signature(endpoint, this.env) } });
    await r.body?.cancel();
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
    if (req.method !== 'POST' || pathname !== '/rappels') return dire({ erreur: 'rien ici' }, 404);
    if (req.headers.get('origin') !== (env.SITE || SITE)) return dire({ erreur: 'refusé' }, 403);
    if (+req.headers.get('content-length') > 16000) return dire({ erreur: 'trop long' }, 413);
    let x; try { x = JSON.parse((await req.text()).slice(0, 16000)); } catch (_) { return dire({ erreur: 'illisible' }, 400); }
    const { qui, endpoint, heures } = x || {}, n = Date.now();
    if (!/^[\w-]{32,64}$/.test(qui) || !Array.isArray(heures) || heures.length > 300 || typeof endpoint !== 'string' || endpoint.length > 1500 || !new RegExp(env.HOTES || HOTES).test(endpoint)) return dire({ erreur: 'incomplet' }, 400);
    const l = [...new Set(heures.filter(h => Number.isInteger(h) && h > n - 6e4 && h < n + AN))].sort((a, b) => a - b);
    await env.TELEPHONES.getByName(qui).regler(endpoint, l); return dire({ ok: l.length });
  },
};
