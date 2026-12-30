/* Ce qui sort du téléphone et ce qui y rentre : la sauvegarde, une tâche envoyée à quelqu'un.
   Rien ne part tout seul : chaque sortie demande un toucher. */
const Dehors = (() => {
  // ---------- relire ce qui vient d'ailleurs : on ne garde que ce qu'on connaît ----------
  const jour = /^\d{4}-\d\d-\d\d$/, heure = /^\d\d:\d\d$/, mot = (x, n = 500) => typeof x === 'string' ? x.replace(/\s+/g, ' ').trim().slice(0, n) : '';
  // le jour et le rappel d'une sous-tâche se relisent comme ceux d'une tâche
  const plus = y => { if (!y || !(y.q || y.al || y.tps || y.ou || y.nrj || y.imp)) return {}; const t = tache({ mot: 'x', q: y.q, al: y.al, rappel: y.rappel, depuis: y.depuis, sonne: y.sonne, tps: y.tps, min: y.min, ou: y.ou, nrj: y.nrj, imp: y.imp }), o = {}; for (const k of ['q', 'al', 'rappel', 'depuis', 'sonne', 'tps', 'min', 'ou', 'nrj', 'imp']) if (t[k]) o[k] = t[k]; return o; };
  function tache(x) {
    const m = x && mot(x.mot); if (!m) return null; const t = { mot: m, dit: mot(x.dit) || m, q: null, r: null, le: Number.isFinite(x.le) ? x.le : Date.now(), fait: Number.isFinite(x.fait) && x.fait ? x.fait : null };
    if (x.q && jour.test(x.q.j)) { t.q = { ...x.q }; if (t.q.h && !heure.test(t.q.h)) delete t.q.h; if (t.q.du && !jour.test(t.q.du)) { delete t.q.du; delete t.q.nom; delete t.q.des; } if (t.q.nom) t.q.nom = mot(t.q.nom, 60); } if (t.q && x.r && typeof x.r === 'object') t.r = x.r;
    const s = Array.isArray(x.sous) ? x.sous.slice(0, 500).map(y => ({ m: mot(y && y.m, 200), f: y && Number.isFinite(y.f) ? y.f : 0, ...(y && y.d ? { d: 1 } : {}), ...plus(y) })).filter(y => y.m) : []; if (s.length) { delete s[0].d; t.sous = s; }
    if (['travail', 'dehors', 'maison'].includes(x.ou)) t.ou = x.ou; for (const k of ['tps', 'nrj']) if ([1, 2, 3].includes(x[k])) t[k] = x[k]; for (const k of ['min', 'depuis', 'rang', 'rj', 'fixe', 'sonne']) if (Number.isFinite(x[k])) t[k] = x[k];
    if (x.imp) t.imp = true; if (jour.test(x.eu || '')) t.eu = x.eu; if (x.non && typeof x.non === 'object') { t.non = {}; for (const k of ['tps', 'ou', 'nrj', 'imp']) if (x.non[k]) t.non[k] = 1; } if (x.sans) t.sans = 1; if (typeof x.rappel === 'boolean') t.rappel = x.rappel; if (x.al && jour.test(x.al.j) && heure.test(x.al.h)) t.al = { j: x.al.j, h: x.al.h, ...(x.al.flou && { flou: 1 }) };
    try { const n = new Date(); Quand.direTout(t, n); Quand.rappel({ ...t }, n); if (t.r) { Quand.renouveler(JSON.parse(JSON.stringify(t)), n); Quand.direRegle(t.r); } } catch (e) { t.r = null; try { Quand.direTout(t, new Date()); } catch (_) { t.q = null; } }
    return t;
  }
  const sauver = (taches, appris) => JSON.stringify({ app: 'to do now', v: 1, le: new Date().toISOString(), taches, appris });
  function savoir(s) { // ce que la personne avait appris à l'appli
    const o = {}; try { const x = JSON.parse(s.slice(s.indexOf('{'), s.lastIndexOf('}') + 1)).appris; for (const [c, e] of Object.entries(x || {}).slice(0, 600)) { const y = {}; if (!mot(c, 200) || c === '__proto__' || !e || typeof e !== 'object') continue; for (const k of ['tps', 'nrj']) if ([0, 1, 2, 3].includes(e[k])) y[k] = e[k]; if (['maison', 'travail', 'dehors', 0].includes(e.ou)) y.ou = e.ou; if ('imp' in e) y.imp = e.imp ? true : 0; if (y.tps && Number.isFinite(e.min)) y.min = e.min; if (typeof e.c === 'string') y.c = mot(e.c, 200); y.le = Number.isFinite(e.le) ? e.le : 0; o[mot(c, 200)] = y; } } catch (e) {} return o;
  }
  function relire(s) { try { const x = JSON.parse(s.slice(s.indexOf('{'), s.lastIndexOf('}') + 1)); return x && /^to do (?:now|here)$/.test(x.app) && Array.isArray(x.taches) ? x.taches.slice(0, 5000).map(tache).filter(Boolean) : null; } catch (e) { return null; } }
  // ---------- une tâche ou une liste à quelqu'un ----------
  const b64 = s => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), de64 = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)));
  const seul = window.self === window.top; // une vraie page, pas un cadre dans une autre appli
  /** en clair, pour être lu dans un message, et recollé tel quel dans la bulle */
  function dire(t, now) { const l = (t.sous || []).filter(x => !x.f).map(x => (x.d ? '   - ' : '- ') + x.m + (x.q ? ', ' + Quand.direTout({ q: x.q }, now) : '')), d = t.q ? Quand.direTout(t, now) : ''; return t.mot + (d ? ', ' + d : '') + (l.length ? ' :\n' + l.join('\n') : ''); }
  function lien(t) { if (!seul) return ''; const { mot, q, r, ou, imp, sous } = t; return location.origin + location.pathname + '#recu=' + b64(JSON.stringify({ mot, q, r, ou, imp, sous: (sous || []).filter(x => !x.f).map(x => ({ m: x.m, ...(x.d && { d: 1 }), ...(x.q && { q: x.q }) })) })); }
  function recu(s) { const m = /#recu=([\w-]+)/.exec(s); if (!m) return null; try { const t = tache(JSON.parse(de64(m[1]))); if (t) { t.le = Date.now(); t.depuis = t.le; } return t; } catch (e) { return null; } }

  // ---------- donner un fichier, par le chemin que ce téléphone permet ----------
  let depot = null; try { if (window.claude && window.claude.use) window.claude.use('downloads').then(x => { depot = x; }, () => {}); } catch (e) {}
  const copier = s => navigator.clipboard.writeText(s).then(() => 'copié', () => 'refusé');
  async function fichier(nom, contenu, type) {
    if (depot) try { await depot.save({ filename: nom, data: contenu }); return 'enregistré'; } catch (e) { return copier(contenu); }
    if (!seul) return copier(contenu);
    const f = new File([contenu], nom, { type }), tel = /iP(hone|ad|od)|Android/.test(navigator.userAgent);
    if (tel && navigator.canShare && navigator.canShare({ files: [f] })) try { await navigator.share({ files: [f] }); return 'enregistré'; } catch (e) { if (e.name === 'AbortError') return ''; }
    const a = document.createElement('a'), u = URL.createObjectURL(f); a.href = u; a.download = nom; a.onclick = e => e.stopPropagation(); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 6e4); return 'enregistré';
  }
  async function envoyer(t, now) {
    const s = dire(t, now), l = lien(t); if (seul && navigator.share) try { await navigator.share({ text: s + (l ? '\n\n' + l : '') }); return 'envoyé'; } catch (e) { if (e.name === 'AbortError') return ''; }
    return copier(s + (l ? '\n\n' + l : ''));
  }
  return { copier, sauver, savoir, relire, tache, dire, lien, recu, fichier, envoyer, seul };
})();
