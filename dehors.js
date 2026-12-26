/* Ce qui sort du téléphone et ce qui y rentre : la sauvegarde, une tâche envoyée à quelqu'un, les rappels confiés au calendrier.
   Rien ne part tout seul : chaque sortie demande un toucher. */
const Dehors = (() => {
  const p2 = n => String(n).padStart(2, '0'), J = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
  // ---------- le calendrier du téléphone ----------
  const brut = d => d.getFullYear() + p2(d.getMonth() + 1) + p2(d.getDate()) + 'T' + p2(d.getHours()) + p2(d.getMinutes()) + '00'; // l'heure du téléphone, sans fuseau
  const texte = s => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
  function plier(l) { // une ligne ne dépasse pas 75 octets, sans couper une lettre
    const e = new TextEncoder(); let s = '', n = 0; for (const c of l) { const k = e.encode(c).length; if (n + k > 73) { s += '\r\n '; n = 1; } s += c; n += k; } return s;
  }
  function regle(r) {
    const fin = (r.fin ? ';UNTIL=' + r.fin.replace(/-/g, '') + 'T235959' : '') + (r.fois ? ';COUNT=' + r.fois : '');
    if (r.jours) return 'FREQ=DAILY;INTERVAL=' + r.jours + fin;
    if (r.sem) return 'FREQ=WEEKLY;INTERVAL=' + (r.n || 1) + ';BYDAY=' + r.sem.map(j => J[j]).join() + fin;
    if (r.rang) return 'FREQ=MONTHLY;INTERVAL=' + (r.mois || 1) + ';BYDAY=' + r.rang + J[r.j] + fin;
    if (r.mois) return 'FREQ=MONTHLY;INTERVAL=' + r.mois + (r.le > 28 ? ';BYMONTHDAY=' + Array.from({ length: r.le - 27 }, (_, k) => 28 + k).join() + ';BYSETPOS=-1' : r.le ? ';BYMONTHDAY=' + r.le : '') + fin;
    return r.ans ? 'FREQ=YEARLY;INTERVAL=' + r.ans + fin : '';
  }
  /** les tâches qui ont une date, en événements ; sonne : le moment du rappel, ou null */
  function calendrier(taches, sonne, now) {
    const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//To Do Here//FR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
    for (const t of taches) {
      if (!t.q) continue; const r = sonne(t), h = t.q.h && !t.q.dit ? t.q.h : null, fois = t.r && t.r.hj ? t.r.sem.map(j => ({ j, h: t.r.hj[j] || null })) : [null];
      fois.forEach((f, k) => {
        let d; if (f) { d = new Date(t.q.j + 'T' + (f.h || '09:00')); while (d.getDay() !== f.j) d.setDate(d.getDate() + 1); } else d = h ? new Date(t.q.j + 'T' + h) : r || new Date(t.q.j + 'T09:00');
        const avance = !r ? null : f ? (f.h ? 60 : 0) : Math.max(0, Math.round((d - r) / 6e4)), rr = t.r ? regle(f ? { ...t.r, sem: [f.j], fois: t.r.fois ? 1 : 0 } : t.r) : '', sous = (t.sous || []).filter(x => !x.f).map(x => '- ' + x.m).join('\n');
        L.push('BEGIN:VEVENT', 'UID:' + t.le + (k ? '-' + k : '') + '@todohere', 'DTSTAMP:' + new Date(now).toISOString().replace(/[-:]|\.\d+/g, ''), 'DTSTART:' + brut(d), 'DURATION:PT15M', 'SUMMARY:' + texte(t.mot), ...(sous ? ['DESCRIPTION:' + texte(sous)] : []), ...(rr ? ['RRULE:' + rr] : []), 'TRANSP:TRANSPARENT',
          ...(avance == null ? [] : ['BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + texte(t.mot), 'TRIGGER:' + (avance ? '-PT' + avance + 'M' : 'PT0S'), 'END:VALARM']), 'END:VEVENT');
      });
    }
    return [...L, 'END:VCALENDAR'].map(plier).join('\r\n') + '\r\n';
  }
  // ---------- relire ce qui vient d'ailleurs : on ne garde que ce qu'on connaît ----------
  const jour = /^\d{4}-\d\d-\d\d$/, heure = /^\d\d:\d\d$/, mot = (x, n = 500) => typeof x === 'string' ? x.replace(/\s+/g, ' ').trim().slice(0, n) : '';
  function tache(x) {
    const m = x && mot(x.mot); if (!m) return null; const t = { mot: m, dit: mot(x.dit) || m, q: null, r: null, le: Number.isFinite(x.le) ? x.le : Date.now(), fait: Number.isFinite(x.fait) && x.fait ? x.fait : null };
    if (x.q && jour.test(x.q.j)) { t.q = { ...x.q }; if (t.q.h && !heure.test(t.q.h)) delete t.q.h; } if (t.q && x.r && typeof x.r === 'object') t.r = x.r;
    const s = Array.isArray(x.sous) ? x.sous.slice(0, 500).map(y => ({ m: mot(y && y.m, 200), f: y && Number.isFinite(y.f) ? y.f : 0 })).filter(y => y.m) : []; if (s.length) t.sous = s;
    if (['travail', 'dehors', 'maison'].includes(x.ou)) t.ou = x.ou; for (const k of ['tps', 'nrj']) if ([1, 2, 3].includes(x[k])) t[k] = x[k]; for (const k of ['depuis', 'rang', 'fixe', 'sonne']) if (Number.isFinite(x[k])) t[k] = x[k];
    if (x.imp) t.imp = true; if (x.sans) t.sans = 1; if (typeof x.rappel === 'boolean') t.rappel = x.rappel;
    try { const n = new Date(); Quand.direTout(t, n); Quand.rappel({ ...t }, n); if (t.r) { Quand.renouveler(JSON.parse(JSON.stringify(t)), n); Quand.direRegle(t.r); regle(t.r); } } catch (e) { t.r = null; try { Quand.direTout(t, new Date()); } catch (_) { t.q = null; } }
    return t;
  }
  const sauver = taches => JSON.stringify({ app: 'to do here', v: 1, le: new Date().toISOString(), taches });
  function relire(s) { try { const x = JSON.parse(s.slice(s.indexOf('{'), s.lastIndexOf('}') + 1)); return x && x.app === 'to do here' && Array.isArray(x.taches) ? x.taches.slice(0, 5000).map(tache).filter(Boolean) : null; } catch (e) { return null; } }
  // ---------- une tâche ou une liste à quelqu'un ----------
  const b64 = s => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), de64 = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)));
  const seul = window.self === window.top; // une vraie page, pas un cadre dans une autre appli
  /** en clair, pour être lu dans un message, et recollé tel quel dans la bulle */
  function dire(t, now) { const l = (t.sous || []).filter(x => !x.f).map(x => '- ' + x.m), d = t.q ? Quand.direTout(t, now) : ''; return t.mot + (d ? ', ' + d : '') + (l.length ? ' :\n' + l.join('\n') : ''); }
  function lien(t) { if (!seul) return ''; const { mot, q, r, ou, imp, sous } = t; return location.origin + location.pathname + '#recu=' + b64(JSON.stringify({ mot, q, r, ou, imp, sous: (sous || []).filter(x => !x.f).map(x => ({ m: x.m })) })); }
  function recu(s) { const m = /#recu=([\w-]+)/.exec(s); if (!m) return null; try { const t = tache(JSON.parse(de64(m[1]))); if (t) { t.le = Date.now(); t.depuis = t.le; } return t; } catch (e) { return null; } }

  // ---------- donner un fichier, par le chemin que ce téléphone permet ----------
  let depot = null; try { if (window.claude && window.claude.use) window.claude.use('downloads').then(x => { depot = x; }, () => {}); } catch (e) {}
  const copier = s => navigator.clipboard.writeText(s).then(() => 'copié', () => 'refusé');
  async function fichier(nom, contenu, type) {
    if (depot) try { await depot.save({ filename: nom, data: contenu }); return 'enregistré'; } catch (e) { return copier(contenu); }
    if (!seul) return copier(contenu);
    const f = new File([contenu], nom, { type }), tel = /iP(hone|ad|od)|Android/.test(navigator.userAgent);
    if (tel && type !== 'text/calendar' && navigator.canShare && navigator.canShare({ files: [f] })) try { await navigator.share({ files: [f] }); return 'enregistré'; } catch (e) { if (e.name === 'AbortError') return ''; }
    const a = document.createElement('a'), u = URL.createObjectURL(f); a.href = u; a.download = nom; a.onclick = e => e.stopPropagation(); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 6e4); return 'enregistré';
  }
  async function envoyer(t, now) {
    const s = dire(t, now), l = lien(t); if (seul && navigator.share) try { await navigator.share({ text: s + (l ? '\n\n' + l : '') }); return 'envoyé'; } catch (e) { if (e.name === 'AbortError') return ''; }
    return copier(s + (l ? '\n\n' + l : ''));
  }
  return { calendrier, sauver, relire, tache, dire, lien, recu, fichier, envoyer, seul };
})();
