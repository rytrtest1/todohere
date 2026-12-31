{
  const $ = i => document.getElementById(i), CLE = 'to-do-here', JOUR = 864e5;
  const neuf = () => ({ v: 1, vus: {}, matin: 9, vibre: true, lieu: null, tps: 0, nrj: 0, vu: 0, taches: [], appris: {}, brouillon: '' });
  let S = neuf();
  try { const x = JSON.parse(localStorage.getItem(CLE) || 'null'); if (x && x.v === 1) { S = x; } } catch (e) {}
  S.nrj ??= 0; S.vus ??= {}; S.matin ??= 9; S.vibre ??= true; S.notifs ??= false; Quand.regler({ matin: String(S.matin).padStart(2, '0') + ':00' });
  // ce que la personne a choisi elle-même, pour le proposer la prochaine fois. Jamais ce que l'appli a deviné seule.
  const choisi_ = new Map(), etudier = () => { if (choisi_.size) { for (const [t, ks] of choisi_) if (S.taches.includes(t)) Devine.apprendre(S.appris, t, ks); choisi_.clear(); } };
  if (!S.appris) { S.appris = {}; for (const t of [...S.taches].sort((a, b) => a.le - b.le)) { const ks = ['tps', 'nrj', 'ou'].filter(k => t[k] || t.non && t.non[k]); if (ks.length) Devine.apprendre(S.appris, t, ks); } }
  const garder = () => { devinees.clear(); S.vu = Date.now(); confier(); if (!$('liste').querySelector('.ouverte')) etudier(); /* tant que la tâche est ouverte, on peut changer d'avis */ bientot(); try { localStorage.setItem(CLE, JSON.stringify(S)); } catch (e) {} retenir(); };
  // dans Safari sur iPhone, ce qui est gardé peut être effacé après sept jours sans visite ; sur l'écran d'accueil, non
  const IPHONE = /iP(hone|ad|od)/.test(navigator.userAgent) && !navigator.standalone;
  const jour = t => Quand.iso(Quand.auj(new Date(t)));

  // Ce qui a quitté la liste se garde trente jours : fait (k 'f') ou supprimé (k 's'), une ligne par tâche. Tout reste dans ce téléphone.
  const copie = t => JSON.parse(JSON.stringify(t));
  function noter_(t, k, le = Date.now()) { if (t.tuto) return; const x = copie(t), l = (S.parties ??= []).filter(p => !(p.t.le === t.le && p.k === k) && le - p.le < 30 * JOUR); l.push({ k, le, t: x }); S.parties = l.slice(-200); }
  // une chose cochée reste barrée jusqu'à la fin de la journée, puis s'en va
  // tout en minuscules, sauf les noms propres. Corrigé à la main ensuite, un mot garde ce qu'on lui a donné.
  const menue = t => { t.mot = Mots.bas(t.mot); if (t.sous) t.sous.forEach(x => { x.m = Mots.bas(x.m); }); };
  // le temps qui passe n'est pas une action : la flèche ne revient pas sur hier
  function passer() { const a = dernier && etat().c; passer_(); const e = etat(); if (dernier && e.c !== a) { pile = []; avenir = []; } dernier = e; fleche(); }
  function passer_() {
    Quand.regler({ matin: String(S.matin).padStart(2, '0') + ':00' });
    const j = jour(Date.now());
    if ((S.lieu || S.tps || S.nrj) && S.vu && jour(S.vu) !== j) { eteindre(); } // un nouveau jour commence sur la liste entière
    const n = new Date(), cochees = S.taches.filter(t => t.fait && !t.tuto).map(copie); if (S.parties) S.parties = S.parties.filter(p => +n - p.le < 30 * JOUR);
    S.taches.forEach(t => Quand.renouveler(t, n)); // ce qui revient revient, avant de ranger le reste
    // ce qui sonnait de soi-même avant que la cloche ne se taise continue de sonner
    if (!S.vus.silence) { S.vus.silence = 1; for (const t of S.taches) if (!t.fait && t.rappel === undefined && !t.al && Quand.auto(t, n) && (t.r || +Quand.auto(t, n) > +n)) t.rappel = true; }
    if (!S.vus.bas) { S.vus.bas = 1; S.taches.forEach(menue); }
    // les rappels d'avant gardent leur heure, écrite noir sur blanc
    if (!S.vus.dites) { S.vus.dites = 1; for (const t of S.taches) if (Quand.attend({ ...t, fait: null }) && !t.al) { const d = Quand.ancien({ ...t, fait: null }, n); if (d) t.al = { j: Quand.iso(d), h: DATEH(d).slice(11) }; } }
    // un évènement passé n'est plus à faire : il s'efface le lendemain ; s'il revient, on passe au prochain. Dit important, il reste.
    S.taches = S.taches.filter(t => {
      if (t.fait || !t.q || t.q.j >= j || !Quand.evenement(t)) return true; if (!t.r) return false;
      for (let k = 0; k < 400 && !t.fait && t.q.j < j; k++) { t.fait = +new Date(t.q.j + 'T12:00'); Quand.renouveler(t, n); } return !t.fait;
    });
    // un jour choisi puis passé : la chose revient sans date, sans reproche. Une limite, une heure précise, un rappel ou l'important restent en haut.
    for (const t of S.taches) if (!t.fait && t.q && !t.r && t.q.j < j && !t.q.avant && (!t.q.dici || Quand.vague(t)) && !(t.q.h && !t.q.dit) && !t.rappel && !t.al && !t.imp && !supposer(t).imp) { t.eu = t.q.j; t.q = null; delete t.rang; delete t.fixe; }
    // une sous-tâche dont le jour est passé revient parmi les autres, sans date ; un rendez-vous passé est passé
    for (const t of S.taches) if (!t.fait && t.sous) for (const x of t.sous) if (!x.f && x.q && x.q.j < j) { const v = comme_(x, t); if (Quand.evenement(v)) { if (t.sous.some(y => y !== x && !y.f)) { x.f = Date.now(); continue; } } else if (x.q.avant || x.q.dici && !Quand.vague(v) || x.q.h && !x.q.dit || x.rappel || x.al || x.imp) continue; delete x.q; }
    S.taches = S.taches.filter(t => !t.fait || jour(t.fait) === j);
    for (const c of cochees) if (!S.taches.some(t => t.le === c.le && t.fait)) noter_(c, 'f', c.fait);
    garder();
  }

  const CLOCHE = c => '<svg class="' + c + '" viewBox="0 0 19 18" aria-hidden="true"><path d="M4.4 12.6c1.1-1.2 1.5-2.6 1.5-4.9a3.6 3.6 0 0 1 7.2 0c0 2.3.4 3.7 1.5 4.9z"/><path d="M8 15.2a1.6 1.6 0 0 0 3 0"/><path class="barre" d="M3 2.5l13 13"/></svg>';
  const FORT = '<svg viewBox="0 0 19 18" aria-hidden="true"><path d="M9.5 2.8v8.4M9.5 14.6v.1"/><path class="barre" d="M3 2.5l13 13"/></svg>';
  const BOUCLE = '<svg viewBox="0 0 19 18" aria-hidden="true"><path d="M3.6 8.4a5.9 5.9 0 0 1 10.6-3M15.4 9.6a5.9 5.9 0 0 1-10.6 3"/><path d="M14.6 2.4v3.2h-3.2M4.4 15.6v-3.2h3.2"/><path class="barre" d="M3 2.5l13 13"/></svg>';
  const VA = '<svg class="geste va" viewBox="0 0 20 20" aria-hidden="true"><path d="M3.8 10.6l4.2 4.2 8.2-9.4"/></svg>', JETTE = '<svg class="geste jette" viewBox="0 0 20 20" aria-hidden="true"><path d="M3.6 5.4h12.8M7.8 5.2V3.4h4.4v1.8M5.2 5.6l.8 11h8l.8-11M8.4 8.6v5M11.6 8.6v5"/></svg>';
  const POUBELLE = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3.6 5.4h12.8M7.8 5.2V3.4h4.4v1.8M5.2 5.6l.8 11h8l.8-11M8.4 8.6v5M11.6 8.6v5"/></svg>';
  const HORLOGE = '<svg viewBox="0 0 19 18" aria-hidden="true"><circle cx="9.5" cy="9" r="6.6"/><path d="M9.5 5.2V9l2.6 1.7"/></svg>';
  const ECLAIR = '<svg viewBox="0 0 19 18" aria-hidden="true"><path d="M10.6 2.2L4.9 10h4.2l-.9 5.8L14 8H9.8z"/></svg>';
  const PART = '<svg viewBox="0 0 19 18" aria-hidden="true"><path d="M9.5 11V2.4M6.3 5.4l3.2-3.2 3.2 3.2M5.2 8.2H4v7.4h11V8.2h-1.2"/></svg>';
  const CALENDRIER = '<svg class="cal" viewBox="0 0 19 18" aria-hidden="true"><rect x="3" y="3.6" width="13" height="11.8" rx="2.4"/><path d="M3 7.4h13M6.6 2v3M12.4 2v3"/></svg>';
  // ce qui reste de la liste, à la suite du titre : quatre au plus, puis le compte
  const restes = t => { const l = (t.sous || []).filter(x => !x.d && (t.fait || !x.f)).map(x => x.m); return l.length > 4 ? l.slice(0, 3).join(', ') + ' et ' + (l.length - 3) + ' autres' : l.join(', '); };
  // la même flèche pour ajouter une sous-tâche et pour dire qu'il y en a
  const FLECHE = '<svg viewBox="0 0 25 25" aria-hidden="true"><path d="M4 2v9.5a5 5 0 0 0 5 5h13M16.5 11l5.5 5.5-5.5 5.5"/></svg>';
  const reste = t => { const a = dates || cherche ? RIEN : aLeurJour(t); return (t.sous || []).filter(x => !x.d && (t.fait || !x.f) && !a.has(x)).length; }; // d : sous une sous-tâche, qui est la première sans d au-dessus
  // montrées : toutes avec le bouton du bas, ou une seule en touchant sa flèche ; et, en cherchant, celles où est le mot
  const montrees = t => !!t.sous && !t.fait && (cherche && mot.value.trim() ? t.sous.some(x => trouve({ mot: x.m }, mot.value.trim())) : !!t.dep || !!seulesIci(t));
  const nommer = t => (t.mot + ' ' + restes(t)).trim();
  const TOUR = [null, 'maison', 'travail', 'dehors'], suivant = l => TOUR[(TOUR.indexOf(l || null) + 1) % 4], REPERE = '<svg viewBox="0 0 19 18" aria-hidden="true"><path d="M9.5 16.2c3-3.1 4.9-5.7 4.9-8.2a4.9 4.9 0 0 0-9.8 0c0 2.5 1.9 5.1 4.9 8.2z"/><path d="M9.5 6.6a1.5 1.5 0 1 0 .01 0z"/></svg>';
  const supposer = t => t.tuto ? t.tuto === 'ouvrir' && ouverte && ouverte.t === t && !t.tps && !(t.non && t.non.tps) ? { tps: 1 } : {} : Devine.supposer(t, S.appris);
  const miennes_ = () => S.taches.filter(t => !t.tuto), vues_ = () => tri ? S.taches.filter(t => t.tuto === 'ex') : S.taches, leGroupe = (t, now) => t.tuto ? 0 : Quand.groupe(t, now);
  // un temps ou une énergie choisis en haut : on veut voir ce genre de choses-là. Les autres crans se cachent, et ce qui n'a pas été précisé reste, plus bas.
  const classeDe = m => !m ? 0 : m <= 15 ? 1 : m <= 60 ? 2 : 3; // court : jusqu'à un quart d'heure. Moyen : jusqu'à une heure. Long : au-delà
  const tient = t => t.tps <= S.tps; // avoir du temps, ou de l'énergie, c'est pouvoir aussi le plus court et le plus facile
  const trop_ = t => { if (!(S.lieu || S.tps || S.nrj) || t.tuto && t.tuto !== 'ex') return null; const g = supposer(t), ou = t.ou || g.ou, d = t.tps ? t : g, e = t.nrj || g.nrj; return S.lieu && ou && ou !== S.lieu ? 'lieu' : S.tps && d.tps && !tient(d) ? 'temps' : S.nrj && e > S.nrj ? 'energie' : S.tps && !d.tps && S.tps < 3 ? 'temps?' : S.nrj && S.nrj < 3 && !e ? 'energie?' : null; }; // au plus haut, tout est possible, même l'inconnu
  // ---------- une sous-tâche est une tâche ----------
  // { m, f, d } et, si on l'a dit : q, al, rappel, depuis (son jour, son rappel), tps, min, ou, nrj, imp. « appeler le traiteur vendredi » : le jour quitte le nom, comme pour une tâche.
  let quandDit = null; // une phrase dite hier à l'écran verrouillé se lit au jour où elle a été dite
  function pasDe(m, now = quandDit || new Date()) {
    const x = { m: Mots.bas(m.replace(/'/g, '’')), f: 0 }; let lu; try { lu = Quand.lire(m, now); } catch (e) { return x; } if (!lu || !lu.mot || lu.r || lu.sous) return x;
    const verbe = !!Quand.verbe(lu.mot); if (!lu.q && !lu.al && !lu.rappel && !lu.imp && !(verbe && (lu.tps || lu.ou || lu.nrj))) return x;
    x.m = Mots.bas(lu.mot.replace(/'/g, '’')); x.depuis = +now; for (const k of ['q', 'al', 'rappel', 'tps', 'min', 'ou', 'nrj', 'imp']) if (lu[k]) x[k] = lu[k]; return x;
  }
  const lePas = (x, t) => t.le + '/' + x.m, comme_ = (x, t) => ({ mot: x.m, dit: x.m, le: lePas(x, t), fait: x.f || null, r: null, q: x.q || null, al: x.al, rappel: x.rappel, depuis: x.depuis || t.depuis, tps: x.tps, min: x.min, ou: x.ou, nrj: x.nrj, imp: x.imp });
  // celles qui ont un jour se rangent à leur jour, chacune dans son groupe, sous le nom de leur tâche écrit en gris. Les autres restent dans leur tâche.
  const RIEN = new Set(), groupePas = (x, t, now) => Quand.groupe(comme_(x, t), now);
  function aLeurJour(t, now = new Date()) { if (t.fait || t.tuto || !t.sous || !t.sous.some(x => x.q && !x.f)) return RIEN; const g = Quand.groupe(t, now), l = new Set(); for (const x of t.sous) if (!x.f && x.q) { const k = groupePas(x, t, now); if (k !== 3 && k !== g) l.add(x); } return l; }
  // tout ce qui lui reste est rangé à son jour : la tâche n'a plus de ligne à elle
  function videe(t) { const a = aLeurJour(t); if (!a.size || t.q) return false; const s = t.sous; return s.every((x, i) => { if (x.f) return Date.now() - x.f > 800; if (a.has(x)) return true; if (x.d) return false; let k = i + 1, n = 0; for (; k < s.length && s[k].d; k++) { if (!s[k].f) { if (!a.has(s[k])) return false; n++; } } return !!n; }); }
  const isolee = (t, pas, cle) => ({ ...comme_(pas[0], t), le: t.le + cle, ombre: t, pas });
  const tot = (x, y) => ((x.q.du || x.q.j) + (x.q.h || '99')).localeCompare((y.q.du || y.q.j) + (y.q.h || '99'));
  function isolees(now) { // dans la liste : une ligne par groupe
    const l = []; for (const t of vues_()) { const a = aLeurJour(t, now); if (!a.size) continue; const G = {}; for (const x of t.sous) if (a.has(x) && pasIci(t, x)) (G[groupePas(x, t, now)] ??= []).push(x); for (const k in G) l.push(isolee(t, G[k].sort(tot), k / 10)); } return l;
  }
  function isoleesJours() { // dans le calendrier : une ligne par jour
    const l = []; for (const t of S.taches) if (!t.fait && !t.tuto && t.sous) { const G = {}; for (const x of t.sous) if (!x.f && x.q && !x.q.des) (G[(x.q.du || '') + x.q.j] ??= []).push(x); Object.values(G).forEach((p, k) => l.push(isolee(t, p.sort(tot), .5 + k / 100))); } return l;
  }
  // Une sous-tâche compte toute seule : elle a son temps, son lieu, son énergie, ceux de sa tâche si elle n'en dit rien. Une grande tâche ne se cache pas tant qu'une de ses étapes est possible : on ne montre que celles-là.
  // Des objets (« passeport », « lait ») ne se font pas un par un : la valise ou les courses restent entières.
  const devineX = m => { let g = devinees.get(m); if (!g) devinees.set(m, g = Devine.supposer({ mot: m }, S.appris)); return g; }, devinees = new Map();
  const dites_x = x => { const g = devineX(x.m); return { tps: x.tps || g.tps, ou: x.ou || g.ou, nrj: x.nrj || g.nrj }; }, etapesDe = t => { if (t.fait || t.tuto || !t.sous) return []; const a = aLeurJour(t); return t.sous.filter(x => !x.f && !a.has(x) && (x.tps || x.ou || x.nrj || Quand.verbe(x.m))); };
  // cette sous-tâche est-elle possible avec ce qu'on a choisi en bas ?
  function pasIci(t, x) {
    if (!(S.lieu || S.tps || S.nrj)) return true; const p = supposer(t), g = dites_x(x), ou = g.ou || t.ou || p.ou, d = t.tps ? t : p, e = t.nrj || p.nrj, temps = !S.tps || !x.tps && (S.tps > 2 && !d.tps || d.tps && tient(d)), force = !S.nrj || !x.nrj && (S.nrj > 2 && !e || e && e <= S.nrj);
    return !(S.lieu && ou && ou !== S.lieu || !temps && !(g.tps && g.tps <= S.tps) || !force && !(g.nrj && g.nrj <= S.nrj));
  }
  function seules(t) {
    if (!(S.lieu || S.tps || S.nrj)) return null; const l = etapesDe(t); if (!l.length) return null;
    const oui = [], non = []; for (const x of l) (pasIci(t, x) ? oui : non).push(x);
    if (!oui.length || !non.length && !trop_(t)) return null;
    const s = t.sous, voir = new Set(oui); for (const x of oui) { let k = s.indexOf(x); if (x.d) { while (k > 0 && s[k].d) k--; voir.add(s[k]); } }
    return { oui, voir };
  }
  const trop = t => { if (t.ombre) return null; const x = trop_(t); return x && seules(t) ? null : x; };
  // toucher la flèche montre aussi les autres, le temps de ce tri
  const toutVoir = new Set(), cleTri = t => [t.le, S.lieu, S.tps, S.nrj].join(), seulesIci = t => { // ou bien : celles qui sont du même groupe que leur tâche se voient sans déplier
    if (dates || cherche) return null; const p = seules(t); if (p || t.dep || t.fait || t.tuto || !t.q || !t.sous) return p; const a = aLeurJour(t), l = t.sous.filter(x => x.q && !x.f && !a.has(x)); if (!l.length) return null;
    const voir = new Set(l); for (const x of l) if (x.d) { let k = t.sous.indexOf(x); while (k > 0 && t.sous[k].d) k--; voir.add(t.sous[k]); } return { oui: l, voir, jour: true }; };
  const aMontrer = t => { const p = toutVoir.has(cleTri(t)) ? null : seulesIci(t), a = dates || cherche ? RIEN : aLeurJour(t); return t.sous.filter(x => !a.has(x)).filter(x => !x.f && (!p || p.voir.has(x)) || x.f && Date.now() - x.f < 800); };
  // Un gris est faux ? On le touche, il s'en va. S'il est juste, il n'y a rien à faire. Les touchers suivants passent d'une valeur à l'autre, sans celle qu'on vient de refuser, jusqu'à revenir à rien.
  const NIET = { tps: 'durée enlevée', ou: 'lieu enlevé', nrj: 'énergie enlevée', imp: 'pas important' };
  // ce qui est supposé : un toucher l'enlève. Ensuite, chaque toucher passe au cran suivant, sans en sauter aucun, puis à rien
  const apres_ = (k, dit, suppose) => k === 'imp' ? !(dit || suppose) : !dit && suppose ? k === 'ou' ? null : 0 : k === 'ou' ? suivant(dit) : ((dit || 0) + 1) % 4;
  const ici = t => !trop(t), accord = t => { if (!(S.lieu || S.tps || S.nrj)) return 0; const g = supposer(t), p = seules(t); if (p) return Math.max(...p.oui.map(x => { const h = dites_x(x); return (S.lieu && (h.ou || t.ou || g.ou) === S.lieu ? 10 : 0) + (S.tps ? h.tps || 0 : 0) + (S.nrj ? h.nrj || 0 : 0); })); return (S.lieu && (t.ou || g.ou) === S.lieu ? 10 : 0) + (S.tps ? t.tps || g.tps || 0 : 0) + (S.nrj ? t.nrj || g.nrj || 0 : 0); }; // le lieu connu d'abord, puis ce qui ressemble le plus à ce qu'on a demandé : les longues avant les courtes, les fatigantes avant les faciles
  // ce qu'on a dit peut cacher ; ce que l'appli suppose aussi, tant qu'on ne l'a pas refusé. Refusé une fois, elle ne le suppose plus.
  // « absolument » vaut pour cette fois ; un « ! » posé au doigt vaut pour la prochaine
  const refuser = (t, o, dit) => { if (t.tuto) { guider('en blanc, c’est réglé', 'en sombre, rien encore'); return; } if (!dit && t !== encours) { su('gris'); if (ouverte) guider(); } for (const k of ['tps', 'ou', 'nrj', 'imp']) if (k in o) { if (!o[k]) (t.non ??= {})[k] = 1; if (t !== encours && !(k === 'imp' && dit)) choisi_.set(t, (choisi_.get(t) || new Set()).add(k)); } };
  const partie = t => t.fait && !depart && Date.now() - t.fait > 800; // faite : elle se raye, puis s'en va
  const prochain = (t, now) => { // celle d'aujourd'hui est passée et la tâche revient : la fois d'après
    const x = { ...t }; for (let k = 0; k < (t.r ? 3 : 1); k++) { const d = Quand.rappel(x, now); if (d && +d > +now) return d; if (!t.r || !d && !x.al || !x.q || x.fait) return null; if (!d && !(Quand.rappel({ ...x, depuis: 0 }, now))) return null; x.fait = Math.max(+new Date(x.q.j + 'T12:00'), +now); Quand.renouveler(x, new Date(x.fait + JOUR)); } return null; };
  // toujours le jour et l'heure : « demain 9 h », « jeudi 18 h »
  const rappelCourt = (r, n) => Quand.direRappel(r, n).replace(/^rappel (?:à )?/, Quand.iso(r) === Quand.iso(n) ? 'aujourd’hui ' : '');
  // à côté de la date, le rappel ne répète pas ce qu'elle dit : le même jour, l'heure suffit ; au même moment, « à l'heure »
  const rappelIci = (r, t, n) => { if (t.r && !t.r.hj && t.q && (!t.al || t.r.jours === 1 || t.al.j >= t.q.j)) { const h = DATEH(r).slice(11); return t.q.h === h && !t.q.dit ? 'à l’heure' : direH(h); } const q = t.q, j = Quand.iso(r), h = DATEH(r).slice(11), v = q && new Date(q.j + 'T12:00'); if (!q || q.du) return rappelCourt(r, n); v.setDate(v.getDate() - 1); return j === q.j ? q.h === h && !q.dit ? 'à l’heure' : direH(h) : j === Quand.iso(v) ? 'la veille ' + direH(h) : rappelCourt(r, n); };
  const DATEH = d => Quand.iso(d) + 'T' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  // amener une tâche sous les yeux en ne faisant défiler que la liste. scrollIntoView, sur iPhone, emporte toute la page.
  function amener(x, doux) {
    const L = $('liste'), a = L.getBoundingClientRect(), b = x.getBoundingClientRect(), bas = b.bottom - a.bottom + 10, haut = b.top - a.top - 6;
    const d = haut < 0 || b.height > a.height - 16 ? haut : bas > 0 ? Math.min(bas, haut) : 0; if (Math.abs(d) > 1) L.scrollBy({ top: d, behavior: doux ? 'smooth' : 'auto' });
  }
  let tri = null; // la leçon du tri, quand elle est en cours
  let ouverte = null; // { t, li, fini } : une seule à la fois
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function ligne(t, now, neuve, saut, grise) { // grise : la même tâche, en gris, pour ses seules sous-tâches rangées ici
    const li = document.createElement('li'), b = document.createElement('button'), d = document.createElement('div'), s = document.createElement('span'), z = document.createElement('div'), i = document.createElement('i'), cl = document.createElement('div'), sg = document.createElement('div'), son = document.createElement('button'), bo = document.createElement('button'), im = document.createElement('button'), ou = document.createElement('button'), tp = document.createElement('button'), nr = document.createElement('button'), dv = document.createElement('span'), po = document.createElement('button'), rg = document.createElement('div'), jl = document.createElement('div'), re = document.createElement('button'), so = document.createElement('div'), ev = document.createElement('button'), cb = document.createElement('button'), ct = document.createElement('button');
    b.type = 'button'; b.className = 'rond'; b.setAttribute('role', 'checkbox'); b.setAttribute('aria-label', nommer(t));
    b.innerHTML = '<svg viewBox="0 0 25 25" aria-hidden="true"><circle cx="12.5" cy="12.5" r="11.5"/><path d="M7.5 13l3.6 3.6 6.6-7.6"/></svg>';
    d.className = 'mots'; z.className = 'quand'; s.tabIndex = 0; s.setAttribute('role', 'button'); s.textContent = t.mot;
    sg.className = 'signes'; sg.append(son); son.type = 'button'; son.className = 'son'; son.innerHTML = CLOCHE(''); z.innerHTML = CALENDRIER; z.append(i); z.insertAdjacentHTML('beforeend', BOUCLE.replace('<svg', '<svg class="rev"').replace(/<path class="barre".*?>/, '')); const rv = z.lastChild; cb.type = bo.type = im.type = 'button'; im.className = 'cloche fort'; cl.className = 'cloche rap'; cb.innerHTML = CLOCHE(''); ct.type = 'button'; ct.className = 'quand_'; cl.append(cb, ct); /* la cloche coupe ; le mot ouvre les roues */ bo.className = 'cloche boucle'; jl.className = 'jourligne'; dv.className = 'dv'; jl.append(z, cl, dv, bo); rg.className = 'reglages'; rg.append(tp, ou, nr, im); ev.type = 'button'; ev.className = 'jeter partager'; ev.innerHTML = PART; ev.setAttribute('aria-label', 'envoyer'); /* le même ordre qu'au-dessus de la bulle, puis l'important. Ce qu'on fait de la tâche, l'envoyer ou la jeter, est en haut à droite */ d.append(s, re, so, jl, rg); /* la date, et juste dessous quand ça sonne */ re.type = 'button'; re.className = 'reste'; so.className = 'sous'; jl.after(so); // fermée, les sous-tâches passent sous la date ; ouverte, juste sous le titre
   
    ou.type = 'button'; ou.className = 'cloche ou'; // un seul mot, comme en haut, et le même geste : le toucher passe au suivant
    tp.type = nr.type = 'button'; tp.className = nr.className = 'cloche';
    po.type = 'button'; po.className = 'jeter'; po.innerHTML = POUBELLE; po.setAttribute('aria-label', 'supprimer'); po.onclick = e => { e.stopPropagation(); supprimer(t); };
    // en triant : pourquoi elle est là, ou pourquoi elle est cachée. Blanc si c'est dit, gris si c'est supposé
    const avecSigne = (x, k, m) => { x.innerHTML = { tps: HORLOGE, ou: REPERE, nrj: ECLAIR }[k] || ''; x.append(m); return x; }, signesTri = (t, g) => { { const p = seulesIci(t); if (grise || p && !p.jour) return []; } /* ses étapes sont là pour elles-mêmes : la durée de l'ensemble n'y dit rien */ return [S.tps && (t.tps || g.tps) && [Quand.direTemps(t) || Quand.direTemps(g), 'tps'], S.lieu && (t.ou || g.ou) && [t.ou || g.ou, 'ou'], S.nrj && (t.nrj || g.nrj) && [Quand.MOT_N[t.nrj || g.nrj], 'nrj']].filter(Boolean); };
    li.append(b, d, sg, ev, po); li.dataset.le = grise ? grise.le : t.le; li.tache = t; const depliee = () => !!grise || montrees(t), etalees = () => grise ? grise.pas.filter(x => (t.sous || []).includes(x) && (!x.f || Date.now() - x.f < 800)) : aMontrer(t);
    const la = () => ouverte && ouverte.t === t;
    const date = () => {
      const n = new Date(), r = prochain(t, n), o = la();
      i.textContent = t.q ? (o ? Quand.direJour(t, n) : dates && !t.fait ? Quand.direDedans(t) : Quand.direTout(t, n)) : 'date'; { const v = !o && !!t.r && !!t.q && !t.r.fois && !t.fait && !(t.r.fin && t.r.fin < Quand.iso(Quand.auj(n))); rv.style.display = v ? '' : 'none'; z.hidden = !o && (!t.q || !i.textContent && !v); i.hidden = !i.textContent; if (v) z.setAttribute('title', Quand.direRegle(t.r, t.q.dit)); else z.removeAttribute('title'); } z.classList.toggle('pose', !!t.q); if (o) { z.tabIndex = 0; z.setAttribute('role', 'button'); z.setAttribute('aria-label', (t.q ? i.textContent + ', changer' : 'donner une date')); } else for (const a of ['tabindex', 'role', 'aria-label']) z.removeAttribute(a);
      const k = reste(t); re.innerHTML = k ? FLECHE : ''; if (k) { re.append(k); re.setAttribute('aria-label', k + (k > 1 ? ' sous-tâches' : ' sous-tâche')); re.setAttribute('aria-expanded', seulesIci(t) && !seulesIci(t).jour ? toutVoir.has(cleTri(t)) : montrees(t)); } li.classList.toggle('dep', depliee());
      // une heure précise : la cloche est là, silencieuse. On la touche pour qu'elle sonne, sans ouvrir la tâche
      const muette = !r && t.q && t.q.h && !t.q.dit && !t.q.avant && new Date(t.q.j + 'T' + t.q.h) > n, attend = Quand.attend(t), voirSon = !t.fait && (r || muette || attend);
      sg.hidden = !voirSon;
       son.style.visibility = voirSon ? '' : 'hidden';
      son.setAttribute('aria-pressed', !!r); son.setAttribute('aria-label', r ? 'couper le rappel' : attend ? 'choisir l’heure du rappel' : 'me le rappeler'); son.classList.toggle('attend', attend);
      const g = t.fait ? {} : supposer(t), bout = (dit, k, c) => { const x = document.createElement('button'); x.type = 'button'; x.onclick = e => { e.stopPropagation(); if (t.fait) return; choisirIci(k); }; avecSigne(x, k, dit); if (c) { x.className = c; x.setAttribute('aria-label', 'important'); } return x; };
      // dans la liste, on ne lit que ce qui l'a fait monter
      dv.replaceChildren(...(t.tuto === 'ex' ? [[Quand.direTemps(t), 'tps'], [t.ou, 'ou'], [Quand.MOT_N[t.nrj], 'nrj']].map(([x, k]) => avecSigne(document.createElement('span'), k, x)) : t.fait ? [] : dates ? [(t.imp || g.imp) && bout('!', 'imp', 'fort'), t.min && bout(Quand.direTemps(t), 'tps')].filter(Boolean) : [(t.imp || g.imp) && bout('!', 'imp', 'fort'), ...signesTri(t, g).map(([x, k]) => { const y = bout(x, k); if (t[k] || g[k]) y.classList.add('dit_'); return y; })].filter(Boolean)));
      im.innerHTML = FORT; im.append('important'); im.setAttribute('aria-label', t.imp || g.imp ? 'important' : 'pas important');
      tp.innerHTML = HORLOGE; tp.append(Quand.direTemps(t) || Quand.direTemps(g) || 'durée'); tp.setAttribute('aria-pressed', !!(t.tps || g.tps)); tp.setAttribute('aria-label', 'temps : ' + (Quand.direTemps(t) || Quand.direTemps(g) || 'non précisé'));
      nr.innerHTML = ECLAIR; nr.append(Quand.MOT_N[t.nrj || g.nrj || 0] || 'énergie'); nr.setAttribute('aria-pressed', !!(t.nrj || g.nrj)); nr.setAttribute('aria-label', 'énergie : ' + (Quand.MOT_N[t.nrj || g.nrj || 0] || 'non précisée'));
      im.setAttribute('aria-pressed', !!(t.imp || g.imp));
      ou.innerHTML = REPERE; ou.append(t.ou || g.ou || 'lieu'); ou.setAttribute('aria-pressed', !!(t.ou || g.ou)); ou.setAttribute('aria-label', 'où ça se fait : ' + (t.ou || g.ou || 'partout'));
      const regle = t.r || t.rAvant; bo.hidden = !regle;
      if (regle) { bo.innerHTML = BOUCLE; bo.append(t.r ? Quand.direRegle(t.r, t.q && t.q.dit) : 'une seule fois'); bo.setAttribute('aria-pressed', !!t.r); }
      ct.textContent = r ? rappelIci(r, t, n) : attend ? 'rappel : quand ?' : 'rappel'; cl.classList.toggle('oui', !!r); cl.classList.toggle('attend', !r && attend); cb.setAttribute('aria-label', r ? 'couper le rappel' : 'choisir le jour et l’heure du rappel'); cb.setAttribute('aria-pressed', !!r); ct.setAttribute('aria-label', r ? Quand.direRappel(r, n) + ', changer' : 'choisir le jour et l’heure du rappel'); if (grise && !la()) { re.innerHTML = ''; z.hidden = sg.hidden = true; dv.replaceChildren(); } };
    date();
    const g = dates ? 2 : Quand.groupe(grise || t, now);
    const voir = () => { li.className = (!dates && !cherche && !t.fait && trop(t) ? 'cachee ' : '') + (t.fait ? 'fait' : g === 1 ? 'proche' : g === 4 ? 'loin' : '') + (neuve ? ' neuve' : '') + (saut ? ' saut' : '') + (depliee() ? ' dep' : '') + (grise ? ' enpart isolee' : !t.fait && (seulesIci(t) || { jour: true }).jour !== true ? ' enpart' : ''); b.setAttribute('aria-checked', !!t.fait); date(); };
    li.insertAdjacentHTML('beforeend', VA + JETTE); glisser(li, { libre: () => t.tuto !== 'ex' && (!grise || la()) && (!ouverte || la()) && !tenue && (!choisies || choisies.has(t.le)), avec: () => choisies ? [...$('liste').children].filter(x => choisies.has(+x.dataset.le)) : [li], faire: () => choisies ? $('faites_').click() : b.onclick(), jeter: () => choisies ? $('jeter_').click() : supprimer(t) }); li.ouvrir = ouvrir; if (!grise) tenir(li, t); li.faire = () => b.onclick();
    b.onclick = () => {
      if (t.tuto === 'ex') return; if (ouverte) fermer();
      if (t.fait) { t.fait = null; } else { t.fait = Date.now(); }
      li.isConnected ? voir() : montrer(); garder(); if (t.fait) partir(t, li); else if (jetee && jetee.t === t) oublier();
    };
    function ouvrir() {
      if (t.fait || la()) return;
      if (ouverte) { const o = ouverte; ouverte = null; o.fini(); } // l'autre se referme sur place, la liste se rangera après
      const avant = calme ? null : places(), h0 = li.offsetHeight;
      if (jetee) oublier(); ouverte = { t, li, fini, poser: () => { ecrit(); s.textContent = t.mot; ajouter(); date(); }, relire: () => { s.textContent = t.mot; date(); etapes(); } }; garder();
      li.classList.add('ouverte'); li.classList.remove('neuve'); $('liste').classList.add('eteint'); jl.before(so); date(); etapes();
      if (avant) { const L = $('liste'), z = L.scrollTop; for (const x of L.children) if (x !== li) { const y = avant[x.dataset.le] - vraie(x); if (Math.abs(y) > .5) x.animate([{ transform: 'translateY(' + y + 'px)' }, { transform: 'none' }], VITE); } li.animate([{ clipPath: 'inset(0 0 ' + Math.max(0, li.offsetHeight - h0) + 'px 0 round 22px)' }, { clipPath: 'inset(0 0 0 0 round 22px)' }], VITE); }
      amener(li, !calme); // ouverte en bas, elle remonte pour se voir entière
      if (t.tuto) { ev.style.display = 'none'; guider('l’appli a mis court toute seule', 'touche pour changer'); } else { if (Object.keys(supposer(t)).length) conseiller('gris'); if (dejaSu('gris') && (t.sous || []).length > 1) conseiller('etapes'); }
    }
    function fini() { ajouter(); clearTimeout(revient); sousQui = apresQui = null; jl.after(so); so.replaceChildren(...(depliee() ? etalees().filter(x => !x.f).map(etape) : [])); champ = null; ecrit(); if (t.cran) { delete t.cran; garder(); } if (t.main) { delete t.main; garder(); } s.textContent = t.mot; b.setAttribute('aria-label', nommer(t)); li.classList.remove('ouverte'); date(); }

    // ---------- les sous-tâches ----------
    let champ = null, sousQui = null, apresQui = null, revient; // la ligne « ↳ sous-tâche », là dès que la tâche est ouverte. On touche une sous-tâche : elle vient se mettre dessous (sousQui). Entrée depuis une sous-tâche : elle vient juste après, au même rang (apresQui)
    const finDe = (l, x) => { let k = l.indexOf(x) + 1; while (k < l.length && l[k].d) k++; return k; }, mere = x => { const l = t.sous || []; let k = l.indexOf(x); while (k > 0 && l[k].d) k--; return l[k]; };
    const droit = () => { if (t.sous && t.sous[0] && t.sous[0].d) delete t.sous[0].d; }, rangees = () => [...so.children].filter(y => y.x);
    // la ligne va sous la sous-tâche qu'on touche, puis redescend dès qu'on n'y est plus
    function poserLigne(x, a = null) {
      if (!champ) return; const n = champ.parentNode, la_ = y => y && (t.sous || []).includes(y) ? y : null; x = la_(x); a = x ? null : la_(a); if (sousQui === x && apresQui === a && n.isConnected) return; sousQui = x; apresQui = a; n.classList.toggle('bas_', !!x || !!a && !!a.d);
      const q = x || a, apres = q && rangees().find(y => y.x === (q.d ? q : t.sous[finDe(t.sous, q) - 1])); if (apres) apres.after(n); else so.append(n); if (!calme) n.animate([{ opacity: 0 }, { opacity: 1 }], VITE);
    }
    const quitter = () => { clearTimeout(revient); revient = setTimeout(() => { const a = document.activeElement; if (!la() || !champ || !sousQui && !apresQui || a === champ || a && a.isContentEditable || champ.value.trim() || !$('cadran').hidden) return; poserLigne(null); if (!(a && a.closest && a.closest('.sonjour'))) toucher_(null); }, 320); };
    const suivante_ = x => { toucher_(null); poserLigne(null, x); champ.focus({ preventScroll: true }); amener(champ.parentNode); }; // une ligne vide juste après, au même rang ; à vide, Entrée remonte d'un rang, puis ferme
    const garderEtapes = () => { if (t.sous && !t.sous.length) delete t.sous; garder(); date(); };
    function etapes(viser) {
      if (!la()) return; const l = t.sous || [];
      const plus = document.createElement('div'); plus.className = 'etape neuf'; plus.innerHTML = '<button type="button" class="coche" tabindex="-1" aria-hidden="true">' + FLECHE + '</button>';
      const avant = champ ? champ.value : ''; champ = document.createElement('input'); champ.type = 'text'; champ.placeholder = 'sous-tâche'; champ.value = avant; champ.enterKeyHint = 'next'; champ.autocapitalize = 'none'; champ.setAttribute('aria-label', 'ajouter une sous-tâche'); plus.append(champ);
      plus.firstChild.onclick = () => champ.focus();
      // une liste collée : une ligne, une sous-tâche
      champ.onpaste = e => { const l = e.clipboardData.getData('text/plain').split(/\n+/).map(y => y.replace(/^[\s•\-–*☐☑✓\[\]]+/, '').trim()).filter(Boolean); if (l.length < 2) return; e.preventDefault(); ajouter(); glisserDans(l.map(m => pasDe(m))); garderEtapes(); etapes(true); };
      champ.onblur = quitter; champ.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); if (champ.value.trim()) { ajouter(); etapes(true); } else if (sousQui || apresQui && apresQui.d) suivante_(sousQui || mere(apresQui)); else fermer(); } else if (e.key === 'Escape') { champ.value = ''; fermer(); } };
      droit(); so.replaceChildren(...l.map(etape), plus); { const x = sousQui, a = apresQui; sousQui = apresQui = null; if (x || a) poserLigne(x, a); } if (viser) { champ.focus({ preventScroll: true }); amener(champ.parentNode); }
    }
    // « œufs, lait et beurre » tapé d'un coup fait trois lignes
    const glisserDans = l => {
      const a = apresQui && (t.sous || []).includes(apresQui) ? apresQui : null; if (a) { const n = l.map(m => a.d ? { ...m, d: 1 } : m); if (a.d) mere(a).f = 0; t.sous.splice(a.d ? t.sous.indexOf(a) + 1 : finDe(t.sous, a), 0, ...n); apresQui = n[n.length - 1] || a; return; }
      const s = t.sous || [], q = sousQui && s.includes(sousQui) ? sousQui : null, n = l.map(m => q ? { ...m, d: 1 } : m); if (q) q.f = 0; t.sous = q ? [...s.slice(0, finDe(s, q)), ...n, ...s.slice(finDe(s, q))] : [...s, ...n]; };
    function ajouter() {
      const v = champ && champ.value.trim(); if (!v) return; champ.value = '';
      { const l = Quand.morceaux(v).map(m => pasDe(m)); glisserDans(l); if (l.some(x => prochain(comme_(x, t), new Date()))) { frisson(); autoriser(); } } garderEtapes();
    }
    function etape(x) {
      const r = document.createElement('div'), c = document.createElement('button'), p = document.createElement('span'); r.x = x; r.className = 'etape' + (grise || ((seulesIci(t) || {}).oui || []).includes(x) ? ' oui' : '') + (x.f ? ' f' : '') + (x.d ? ' bas_' : '') + (touchee === x && la() ? ' touchee' : ''); c.type = 'button'; c.className = 'coche'; c.innerHTML = b.innerHTML; c.setAttribute('role', 'checkbox'); c.setAttribute('aria-checked', !!x.f); c.setAttribute('aria-label', x.m);
      p.className = 'dit'; p.textContent = x.m; p.tabIndex = 0; p.setAttribute('role', 'button'); r.append(c, p); r.insertAdjacentHTML('beforeend', VA + JETTE); r.append(sonJour(x));
      const faire = () => {
        // cocher une sous-tâche coche ce qu'elle contient ; cocher tout ce qu'elle contient la coche
        x.f = x.f ? 0 : Date.now(); const l = t.sous; if (!x.d) for (let k = l.indexOf(x) + 1; k < l.length && l[k].d; k++) l[k].f = x.f; else { const m = mere(x), k = l.indexOf(m); m.f = l.slice(k + 1, finDe(l, m)).every(y => y.f) ? x.f : 0; }
        for (const y of rangees()) { y.classList.toggle('f', !!y.x.f); y.querySelector('.coche').setAttribute('aria-checked', !!y.x.f); } garderEtapes();
        if (!la() && x.f && !t.sous.every(y => y.f)) { agi('fait'); ranger(); }
        // la dernière est faite : la tâche aussi
        if (x.f && t.sous.every(y => y.f)) setTimeout(() => { if (t.fait || !t.sous || !t.sous.every(y => y.f)) return; ajouter(); if (!t.sous.every(y => y.f)) return etapes(); if (t.r && t.r.but) { t.q = Quand.vue(t).q; t.r = null; } if (la()) fermer(); const m = [...$('liste').children].find(y => y.dataset.le == t.le); if (m) m.faire(); else { t.fait = Date.now(); garder(); } }, 700);
      };
      const jeter = () => { const k = t.sous.indexOf(x); if (k < 0) return; const n = x.d ? 1 : finDe(t.sous, x) - k, partis = t.sous.splice(k, n); if (sousQui === x) sousQui = null; if (partis.includes(apresQui)) apresQui = null; if (!t.sous.length) delete t.sous; garder(); date(); la() ? etapes(!!champ && document.activeElement === champ) : rangees().forEach(y => { if (partis.includes(y.x)) y.remove(); }); agi('supprimé'); };
      c.onclick = faire; glisser(r, { libre: () => !p.hasAttribute('contenteditable') && (la() || !ouverte) && !portee, faire, jeter }); porter(r, x, () => la() && !p.hasAttribute('contenteditable'));
      p.onclick = e => { if (!la()) { if (e) e.stopPropagation(); ouverte ? fermer() : ouvrir(); return; } if (p.hasAttribute('contenteditable')) return; if (champ && champ.value.trim()) { ajouter(); etapes(); const y = rangees().find(y => y.x === x); if (y) y.querySelector('.dit').onclick(); return; } ecrit(); s.textContent = t.mot; poserLigne(mere(x)); toucher_(x); p.setAttribute('contenteditable', 'true'); p.enterKeyHint = 'next'; p.autocapitalize = 'none'; p.focus(); const g = document.createRange(), y = getSelection(); g.selectNodeContents(p); g.collapse(false); y.removeAllRanges(); y.addRange(g); };
      p.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); if (!p.hasAttribute('contenteditable')) p.onclick(); else if (p.textContent.trim()) suivante_(x); else { p.blur(); poserLigne(null); } } };
      p.onpaste = s.onpaste; p.onblur = () => { if (!p.hasAttribute('contenteditable')) return; p.removeAttribute('contenteditable'); quitter(); const m = p.textContent.trim().replace(/\s+/g, ' '); if (!m) jeter(); else if (m !== x.m) { const y = pasDe(m), avant = x.q; p.textContent = x.m = y.q || y.al || y.rappel || y.tps || y.ou || y.nrj || y.imp ? y.m : m; for (const k of ['q', 'al', 'rappel', 'tps', 'min', 'ou', 'nrj', 'imp', 'depuis']) if (k in y) x[k] = y[k]; if (y.q && !y.al && x.al) { const w = comme_(x, t); Quand.decaler(w, avant); x.al = w.al; } if (y.q || y.al || y.rappel || y.imp) { const v = r.querySelector('.sonjour'); if (v) v.replaceWith(sonJour(x)); if (prochain(comme_(x, t), new Date())) { frisson(); autoriser(); } } garderEtapes(); } };
      return r;
    }
    // Sous une sous-tâche, son jour et son rappel à elle. Rien n'est écrit tant qu'elle n'en a pas ; ouverte et touchée, les deux se proposent.
    let touchee = null; const toucher_ = x => { touchee = x; for (const y of rangees()) y.classList.toggle('touchee', !!x && y.x === x); };
    function sonJour(x) {
      const j = document.createElement('div'), a = document.createElement('button'), c = document.createElement('button'), n = new Date(), v = comme_(x, t), q = prochain(v, n), at = Quand.attend(v), o_ = la(), muette = !q && x.q && x.q.h && !x.q.dit && !x.q.avant && new Date(x.q.j + 'T' + x.q.h) > n; a.type = c.type = 'button'; j.className = 'sonjour';
      a.className = 'pj' + (x.q ? ' mis' : ''); c.className = 'pr' + (q ? ' mis' : at ? ' attend' : ''); a.innerHTML = CALENDRIER; a.append(x.q ? dates && !o_ ? Quand.direDedans(v) : Quand.direTout(v, n) : 'date'); c.innerHTML = CLOCHE(''); if (o_) c.append(q ? rappelIci(q, v, n) : at ? 'quand ?' : 'rappel');
      a.hidden = !o_ && (!x.q || !a.textContent); c.hidden = !o_ && !(q || muette || at); if (x.imp) { const i = document.createElement('span'); i.className = 'pi'; i.textContent = '!'; j.append(i); } j.append(a, c); j.classList.toggle('plein', !!(x.q || q || at || x.imp)); if (x.f) j.classList.remove('plein');
      a.setAttribute('aria-label', x.q ? a.textContent + ', changer' : 'donner un jour à cette sous-tâche'); c.setAttribute('aria-label', q ? Quand.direRappel(q, n) : 'me rappeler cette sous-tâche'); c.setAttribute('aria-pressed', !!q);
      const fini = dit => { if (la()) { ecrit(); etapes(); toucher_(x); } else { vue = ''; montrer(); } garder(); if (dit) agi(dit); }, propre = () => { if (champ && champ.value.trim()) ajouter(); const e = document.activeElement; if (e && e.isContentEditable) e.blur(); };
      const heure = () => { propre(); const m = new Date(), w = comme_(x, t), d = DATEH(depart_(w, m)); reglerQuand({ li, rappel: true, j: d.slice(0, 10), h: d.slice(11), sans: prochain(w, m) && 'sans rappel', fini: (j, h) => { if (!j) { delete x.al; x.rappel = false; return fini('sans rappel'); } x.al = { j, h }; x.rappel = true; x.depuis = Date.now(); frisson(); fini('rappel ' + rappelCourt(new Date(j + 'T' + h), new Date())); autoriser(); } }); };
      a.onclick = e => { e.stopPropagation(); if (!o_ && ouverte) return fermer(); propre(); const w = x.q; reglerQuand({ li, j: w && (w.du || w.j), h: w && !w.dit ? w.h : '', dit: w && w.dit, sans: w && 'sans date', fini: (j, h) => { const y = comme_(x, t); poserJour(y, j, h); if (y.q) x.q = y.q; else delete x.q; if (y.al) x.al = y.al; else delete x.al; if (!y.q && x.rappel && !x.al) delete x.rappel; x.depuis = y.depuis; fini(x.q ? Quand.direJour(comme_(x, t), new Date()) : 'sans date'); } }); };
      c.onclick = e => { e.stopPropagation(); if (!o_ && ouverte) return fermer(); if (o_ && q) return heure(); if (q) { delete x.al; x.rappel = false; return fini('sans rappel'); } const avant = [x.rappel, x.depuis]; x.rappel = true; x.depuis = Date.now(); if (!prochain(comme_(x, t), new Date())) { [x.rappel, x.depuis] = avant; return heure(); } frisson(); fini('rappel'); autoriser(); };
      return j;
    }
    // Maintenir une sous-tâche la soulève : en haut ou en bas, elle change de place ; à droite, elle passe sous celle du dessus ; à gauche, elle en sort. Ce qu'elle contient la suit.
    let portee = null;
    function porter(r, x, libre) {
      let attente, x0, y0;
      const debut = p => { clearTimeout(attente); if (!libre() || !(t.sous || []).length) return; x0 = p.clientX; y0 = p.clientY; attente = setTimeout(() => {
        if (!r.isConnected || !libre() || portee) return; if (champ && champ.value.trim()) ajouter(), etapes(); poserLigne(null); const R = rangees(), l = t.sous, i = l.indexOf(x), n = x.d ? 1 : finDe(l, x) - i; if (!r.isConnected || i < 0) return;
        const bloc = R.slice(i, i + n), autres = R.filter(y => !bloc.includes(y)), H = bloc.reduce((a, y) => a + y.offsetHeight, 0); let c = R[0].offsetTop; const haut = autres.map(y => { const a = c; c += y.offsetHeight; return a; });
        portee = { r, bloc, autres, haut, H, vrai: autres.map(y => y.offsetTop), h0: r.offsetTop, n0: i, v: i, d0: x.d ? 1 : 0, d: x.d ? 1 : 0, sy: $('liste').scrollTop, bas: c, g0: x.d ? mere(x) : null }; bloc.forEach((y, k) => { y.classList.add('portee'); y.classList.toggle('p1', !k); y.classList.toggle('pz', k === n - 1); y.style.setProperty('--k', k ? '26px' : '0px'); }); so.classList.add('porte'); frisson(); range();
      }, 320); };
      const suit = p => {
        if (!portee) { if (Math.hypot(p.clientX - x0, p.clientY - y0) > 9) clearTimeout(attente); return; } if (portee.r !== r) return; const T = portee, L = $('liste'), b = L.getBoundingClientRect();
        if (p.clientY < b.top + 40) L.scrollTop -= 7; else if (p.clientY > b.bottom - 70) L.scrollTop += 7;
        const C = li.getBoundingClientRect(), hors = !t.tuto && (p.clientY < Math.max(C.top, b.top) - 4 || p.clientY > Math.min(C.bottom, b.bottom) + 4);
        if (hors !== !!T.dehors) { T.dehors = hors; li.classList.toggle('sort', hors); frisson(); clearTimeout(souffle); $('lu').classList.remove('souffle'); dire('', hors ? 'une tâche à part' : ''); T.v = -1;
          if (hors) { const f = T.flotte = document.createElement('div'); f.className = 'flotte'; f.innerHTML = r.querySelector('.coche').innerHTML; const m = document.createElement('span'); m.textContent = x.m + (T.bloc.length > 1 ? '  ↳ ' + (T.bloc.length - 1) : ''); f.append(m); $('appli').append(f); } else if (T.flotte) { T.flotte.remove(); T.flotte = null; } T.bloc.forEach(y => { y.style.opacity = hors ? 0 : ''; }); }
        if (hors) { T.flotte.style.top = p.clientY - $('appli').getBoundingClientRect().top + 'px'; T.autres.forEach((y, k) => { y.style.transform = 'translateY(' + (T.haut[k] - T.vrai[k]) + 'px)'; }); return; }
        const dx = p.clientX - x0, premier = T.haut.length ? T.haut[0] : 0, dy = Math.max(premier - T.h0 - 10, Math.min(T.bas - T.h0 + 10, p.clientY - y0 + L.scrollTop - T.sy)), h = T.h0 + dy, A = T.autres;
        let v = A.filter((y, k) => T.haut[k] + y.offsetHeight / 2 < h).length, d = T.d0 ? dx < -20 ? 0 : 1 : dx > 20 ? 1 : 0; if (!v) d = 0;
        if (!d && A[v] && A[v].x.d) { let a = v; while (a && A[a].x.d) a--; let z = v; while (z < A.length && A[z].x.d) z++; const fin = z < A.length ? T.haut[z] : T.bas; v = T.g0 === A[a].x || h > (T.haut[a] + fin) / 2 ? z : a; } // on ne coupe pas une sous-tâche de ce qu'elle contient
        T.bloc.forEach((y, k) => { y.style.transform = 'translateY(' + dy + 'px)'; const g = (k ? 0 : (d - T.d0) * 26) + 'px'; y.style.left = g; y.style.setProperty('--g', g); y.style.setProperty('--k', k && !d ? '26px' : '0px'); });
        if (v !== T.v || d !== T.d || !T.pose) { if (T.pose) S.vibre && navigator.vibrate ? navigator.vibrate(6) : 0; T.pose = 1; T.v = v; T.d = d; A.forEach((y, k) => { y.style.transform = 'translateY(' + (T.haut[k] + (k >= v ? T.H : 0) - T.vrai[k]) + 'px)'; }); }
      };
      const lacher = e => {
        clearTimeout(attente); if (!portee || portee.r !== r) return; const T = portee; portee = null; li.classList.remove('sort'); if (T.flotte) T.flotte.remove(); T.bloc.forEach(y => { y.style.opacity = ''; }); if (e.cancelable && e.type === 'touchend') e.preventDefault(); sourd = Date.now() + 350;
        const la_ = r.getBoundingClientRect(), change = T.v !== T.n0 || T.d !== T.d0; so.classList.remove('porte'); T.autres.concat(T.bloc).forEach(y => { y.style.transform = y.style.left = ''; y.classList.remove('portee'); });
        if (T.dehors) { dire('', ''); if (e.type !== 'touchcancel') return void sortir(t, x); return etapes(); }
        if (change) { const l = T.autres.map(y => y.x), b = T.bloc.map(y => y.x); b.forEach((y, k) => { if (k || T.d) y.d = 1; else delete y.d; }); l.splice(T.v, 0, ...b); t.sous = l; for (const m of l) if (!m.d) { const c = l.slice(l.indexOf(m) + 1, finDe(l, m)); if (c.length) m.f = c.every(y => y.f) ? m.f || Date.now() : 0; } su('etapes'); garderEtapes(); etapes(); }
        const y = rangees().find(y => y.x === x); if (y && !calme) { const z = y.getBoundingClientRect(), k = rangees().indexOf(y); rangees().slice(k, k + T.bloc.length).forEach(q => q.animate([{ transform: 'translate(' + (q === y ? la_.left - z.left : 0) + 'px,' + (la_.top - z.top) + 'px)' }, { transform: 'none' }], VITE)); }
      };
      r.addEventListener('touchstart', e => { if (e.touches.length > 1) return clearTimeout(attente); debut(e.touches[0]); }, { passive: true });
      r.addEventListener('touchmove', e => { if (portee && e.cancelable) e.preventDefault(); suit(e.touches[0]); }, { passive: false });
      r.addEventListener('touchend', lacher, { passive: false }); r.addEventListener('touchcancel', lacher); r.addEventListener('contextmenu', e => { if (portee) e.preventDefault(); });
      r.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || e.button) return; debut(e); const va = z => suit(z), fin = z => { removeEventListener('pointermove', va); removeEventListener('pointerup', fin); const etait = !!portee; lacher(z); if (etait) { const muet = c => { c.stopPropagation(); c.preventDefault(); }; addEventListener('click', muet, true); setTimeout(() => removeEventListener('click', muet, true), 60); } }; addEventListener('pointermove', va); addEventListener('pointerup', fin); });
    }
    re.onclick = e => { if (ouverte) return; e.stopPropagation(); const p_ = seulesIci(t); if (p_ && !p_.jour) { const k = cleTri(t); toutVoir.has(k) ? toutVoir.delete(k) : toutVoir.add(k); vue = ''; montrer(); return; } t.dep = !t.dep; if (!t.dep) delete t.dep; garder(); vue = ''; montrer(); };

    rg.addEventListener('click', () => { if (la()) { ecrit(); s.textContent = t.mot; range(); } }, true); cb.addEventListener('click', () => { if (la()) { ecrit(); s.textContent = t.mot; range(); } }, true);

    ev.onclick = async e => { e.stopPropagation(); ecrit(); s.textContent = t.mot; ajouter(); const x = await Dehors.envoyer(t, new Date()); garder(); if (x) annoncer({ envoyé: 'envoyé', copié: 'copié, à coller dans un message', refusé: 'ce téléphone ne laisse pas copier' }[x]); };
    // la cloche : couper le rappel, ou en demander un
    const choisirHeure = () => { if (!la()) ouvrir(); ecrit(); s.textContent = t.mot; const n_ = new Date(), d_ = DATEH(depart_(t, n_)); reglerQuand({ li, rappel: true, j: d_.slice(0, 10), h: d_.slice(11), sans: prochain(t, n_) && 'sans rappel', fini: (j, h) => { if (!j) return couper(); t.al = { j, h }; t.rappel = true; t.depuis = Date.now(); delete t.fixe; frisson(); garder(); date(); agi('rappel ' + (t.r ? direH(h) : rappelCourt(new Date(j + 'T' + h), new Date()))); autoriser(); } }); };
    li.choisirHeure = choisirHeure; cl.onclick = e => e.stopPropagation(); ct.onclick = choisirHeure;
    const couper = () => { delete t.al; delete t.fixe; t.rappel = false; garder(); date(); };
    cb.onclick = () => prochain(t, new Date()) ? couper() : choisirHeure();
    // dans la liste : couper, ou sonner à l'heure dite. Sans heure dite, on la choisit
    son.onclick = e => {
      e.stopPropagation(); const n = new Date(); if (prochain(t, n)) return couper(); const avant = [t.rappel, t.depuis];
      t.rappel = true; t.depuis = +n; if (!prochain(t, n)) { [t.rappel, t.depuis] = avant; return choisirHeure(); } frisson(); autoriser(); garder(); date();
    };
    // « chaque lundi » : un toucher, et c'est une seule fois
    bo.onclick = e => { e.stopPropagation(); if (t.r) { t.rAvant = t.r; t.q = Quand.vue(t).q; t.r = null; } else { const b_ = t.rAvant.but, v = b_ && t.q ? Quand.versLe(t.q, t.rAvant, new Date()) : { q: t.q, r: t.rAvant }; if (!v.r) return annoncer('la date est trop proche'); t.q = v.q; t.r = v.r; delete t.rAvant; } garder(); date(); };
    // temps et énergie : rien, puis un cran à chaque toucher, puis rien
    const touche_ = k => { const v = t[k] || supposer(t)[k]; t[k] = k === 'imp' ? !v : k === 'ou' ? suivant(v) : ((v || 0) + 1) % 4; }; // une fois dans la liste, ce que l'appli a deviné vaut comme dit : on passe à la valeur suivante, puis à rien
    tp.onclick = e => { e.stopPropagation(); touche_('tps'); refuser(t, { tps: t.tps }); delete t.min; t.cran = 1; garder(); date(); };
    nr.onclick = e => { e.stopPropagation(); touche_('nrj'); refuser(t, { nrj: t.nrj }); t.cran = 1; garder(); date(); };
    ou.onclick = e => { e.stopPropagation(); touche_('ou'); refuser(t, { ou: t.ou }); t.main = 1; garder(); date(); };
    im.onclick = e => { e.stopPropagation(); touche_('imp'); refuser(t, { imp: t.imp }); delete t.rang; garder(); date(); };
    // toucher le texte le corrige
    const corriger = () => {
      if (t.tuto && (la() || t.tuto !== 'ouvrir')) return la() ? 0 : t.fait ? 0 : lecon(t, li);
      if (!la()) return ouvrir(); if (s.hasAttribute('contenteditable')) return;
      s.setAttribute('contenteditable', 'true'); s.autocapitalize = 'none'; s.setAttribute('role', 'textbox'); s.focus();
      const r = document.createRange(), y = getSelection(); r.selectNodeContents(s); r.collapse(false); y.removeAllRanges(); y.addRange(r);
    };
    d.onclick = e => { if (!(la() && z.contains(e.target)) && !rg.contains(e.target) && !bo.contains(e.target) && !so.contains(e.target) && !re.contains(e.target) && so.isConnected) corriger(); };
    s.onkeydown = e => {
      const ecrire = s.hasAttribute('contenteditable');
      if (e.key === 'Enter') { e.preventDefault(); ecrire ? fermer() : corriger(); }
      else if (e.key === 'Delete' && !ecrire) supprimer(t);
      else if (e.key === 'Escape' && ecrire) { s.textContent = t.mot; fermer(); }
    };
    s.onpaste = e => { e.preventDefault(); document.execCommand('insertText', false, e.clipboardData.getData('text/plain').replace(/\s+/g, ' ')); };
    function ecrit() {
      if (!s.hasAttribute('contenteditable')) return; s.blur(); s.removeAttribute('contenteditable'); s.setAttribute('role', 'button');
      const m = s.textContent.trim().replace(/\s+/g, ' '); if (!m || m === t.mot) return;
      const co = Quand.couper(m, new Date()), lu = co.length === 1 && co[0].sous ? co[0] : Quand.lire(m, new Date()); t.mot = lu.mot; if (lu.sous) t.sous = [...(t.sous || []), ...lu.sous.map(m => pasDe(m))];
      const avant = t.q; if (lu.q) { if (t.r && t.r.but && !lu.r) Object.assign(t, Quand.changer(t, lu.heureSeule ? { ...lu.q, j: t.r.but.j } : lu.q)); else { t.q = lu.heureSeule && t.q && !lu.r ? { ...lu.q, j: t.q.j } : lu.q; if (lu.r) { t.r = lu.r; delete t.rAvant; } } } // « 10 h » ajouté à « lundi » reste lundi
      if (lu.tps) { t.tps = lu.tps; t.min = lu.min; } if (lu.nrj) t.nrj = lu.nrj; if ('ou' in lu) t.ou = lu.ou; if ('imp' in lu) t.imp = lu.imp; if ('rappel' in lu) t.rappel = lu.rappel; if (lu.al) t.al = lu.al; else if (lu.q) Quand.decaler(t, avant); if (lu.q || 'rappel' in lu) { t.depuis = Date.now(); delete t.fixe; }
      refuser(t, lu, true); garder(); // un jour écrit en corrigeant compte aussi
    }

    // toucher la date, dans la note ou dans la liste : le jour, et l'heure si on veut
    z.onclick = e => { if (t.fait || !la() && ouverte) return; e.stopPropagation(); if (la()) { ecrit(); s.textContent = t.mot; } const q = Quand.vue(t).q; reglerQuand({ li, j: q && (q.du || q.j), h: q && !q.dit ? q.h : '', dit: q && q.dit, sans: q && 'sans date', fini: (j, h) => { poserJour(t, j, h); garder(); date(); if (!la()) { vue = ''; montrer(t); agi(t.q ? Quand.direJour(t, new Date()) : 'sans date'); } } }); };
    // toucher ce qui est écrit sous une tâche : les choix s'écrivent à la même place. Toucher ailleurs, et tout redevient comme avant.
    function choisirIci(k) {
      const g = supposer(t), l = k === 'imp' ? [['garder important', true], ['enlever', false]] : k === 'tps' ? [1, 2, 3].map(x => [Quand.MOT_T[x], x]) : k === 'nrj' ? [1, 2, 3].map(x => [Quand.MOT_N[x], x]) : ['maison', 'travail', 'dehors'].map(x => [x, x]), a = k === 'tps' && t.min ? null : t[k] || g[k];
      proposer(l.map(([dit, v]) => [dit, () => { t[k] = v; if (k === 'tps') delete t.min; if (k === 'imp' && !v) delete t.rang; refuser(t, { [k]: v }); frisson(); garder(); vue = ''; montrer(t); agi(k === 'imp' ? v ? 'important' : 'pas important' : dit); }, v === a]));
    }
    // des mots à toucher à la place de ce qui est écrit : [mot, ce qu'il fait, choisi]. Toucher ailleurs : sinon.
    function proposer(l, sinon) {
      li.classList.add('ici'); dv.replaceChildren(...l.map(([dit, fait, mis]) => { const x = document.createElement(fait ? 'button' : 'span'); x.textContent = dit; x.classList.toggle('mis', !!mis); if (fait) { x.type = 'button'; x.onclick = e => { e.stopPropagation(); fin(); fait(); }; } return x; }));
      const hors = e => { if (!dv.contains(e.target)) { fin(); sinon ? sinon() : date(); if ($('liste').contains(e.target)) { e.stopPropagation(); e.preventDefault(); } } }, fin = () => { li.classList.remove('ici'); document.removeEventListener('click', hors, true); };
      setTimeout(() => document.addEventListener('click', hors, true), 60);
    }
    li.proposer = proposer;
    z.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); z.click(); } };
    if (depliee()) so.replaceChildren(...etalees().map(etape));
    voir(); return li;
  }
  // ---------- glisser ----------
  // À droite : fait. À gauche : supprimé. Toujours avec quelques secondes pour revenir en arrière.
  function glisser(li, { libre, faire, jeter, avec = () => [li] }) {
    let x0, y0, dx = 0, etat = 0, t0, cran = 0; let L = [li]; // les autres choisies suivent
    const poser = x => {
      for (const y of L) { const [va, jette] = y.querySelectorAll(':scope > .geste'); y.style.setProperty('--x', x + 'px'); va.style.opacity = Math.min(1, Math.max(0, x - 14) / 40); jette.style.opacity = Math.min(1, Math.max(0, -x - 14) / 40); }
    };
    const seuil = () => Math.min(110, li.offsetWidth * .28);
    // Le doigt est suivi par les évènements tactiles, comme pour déplacer. Sur iPhone, une page qui peut défiler reprend le doigt aux autres dès qu'il bouge, et le geste s'arrêtait là.
    const debut = (e, p) => { etat = 0; if (e.target.closest('.etape:not(.neuf)') && !li.classList.contains('etape')) return; if (!libre()) return; x0 = p.clientX; y0 = p.clientY; dx = 0; etat = 1; cran = 0; t0 = e.timeStamp; L = avec(); L.forEach(y => y.classList.remove('rend')); };
    // rend vrai quand le geste est à nous : la page ne doit plus défiler
    const suit = p => {
      if (!etat) return false; if (!libre()) { if (etat === 2) { poser(0); L.forEach(y => y.classList.remove('sur')); } etat = 0; return false; } dx = p.clientX - x0;
      if (etat === 1) { const dy = Math.abs(p.clientY - y0); if (Math.max(Math.abs(dx), dy) < 7) return false; if (dy > Math.abs(dx)) { etat = 0; return false; } etat = 2; x0 += dx > 0 ? 7 : -7; dx = p.clientX - x0; }
      const s = seuil(), y = Math.abs(dx) > s ? Math.sign(dx) * (s + (Math.abs(dx) - s) * .45) : dx; poser(y); // passé le seuil, ça résiste un peu
      const c = Math.abs(dx) < s ? 0 : 1; if (c > cran) frisson(); cran = c; L.forEach(y => y.classList.toggle('sur', !!c)); return true;
    };
    const lacher = e => {
      if (etat !== 2) { etat = 0; return; } etat = 0; if (e.cancelable && e.type === 'touchend') e.preventDefault();
      const vite = Math.abs(dx) > 40 && Math.abs(dx) / (e.timeStamp - t0) > .5, oui = Math.abs(dx) >= seuil() || vite && e.type !== 'touchcancel';
      const taire = c => { c.stopPropagation(); c.preventDefault(); }; li.addEventListener('click', taire, true); setTimeout(() => li.removeEventListener('click', taire, true), 60); // le geste n'est pas un toucher
      L.forEach(y => y.classList.add('rend'));
      if (oui && dx < 0) { poser(-li.offsetWidth); L.forEach(y => { y.querySelectorAll(':scope > .geste')[1].style.opacity = 0; }); setTimeout(() => { jeter(); su('gauche'); }, calme ? 0 : 230); return; }
      poser(0); L.forEach(y => y.classList.remove('sur')); if (oui) { S.vus.gestes = 1; faire(); } if (oui) su('droite');
    };
    li.addEventListener('touchstart', e => { if (e.touches.length === 1) debut(e, e.touches[0]); else etat = 0; }, { passive: true });
    li.addEventListener('touchmove', e => { if (suit(e.touches[0]) && e.cancelable) e.preventDefault(); }, { passive: false });
    li.addEventListener('touchend', lacher, { passive: false }); li.addEventListener('touchcancel', lacher);
    li.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || e.button) return; debut(e, e); const va = x => suit(x), fin = x => { removeEventListener('pointermove', va); removeEventListener('pointerup', fin); lacher(x); }; addEventListener('pointermove', va); addEventListener('pointerup', fin); });
  }

  // ---------- déplacer ----------
  // Garder le doigt posé soulève la tâche ; elle se range où on la lâche, parmi celles du même moment. Entre les moments, ce sont les dates qui décident.
  let tenue = null;
  const cleRang = (t, now) => trop(t) ? 'x' : leGroupe(t, now) + '.' + accord(t);
  // les quatre moments de la liste, écrits au-dessus de chaque groupe. On touche le titre, il se replie ; on retouche, il se déplie.
  const GROUPES = ['pour commencer', 'maintenant', 'bientôt', 'sans date', 'pas encore'], joursPlies = new Set();
  const plie = k => k[0] === 'j' ? joursPlies.has(k) : !!(S.plis && S.plis[k]);
  function plierGroupe(k, oui = !plie(k)) { if (k[0] === 'j') joursPlies[oui ? 'add' : 'delete'](k); else { S.plis = { ...S.plis, [k]: oui ? 1 : 0 }; garder(); } }
  function ranger_(l, now) {
    const G = []; l.forEach(t => { const k = cleRang(t, now), d = G[G.length - 1]; if (d && d.k === k) d.l.push(t); else G.push({ k, l: [t] }); });
    return G.flatMap(({ l }) => { const p = l.filter(t => t.rang != null).sort((a, b) => a.rang - b.rang); if (!p.length) return l; // celles qu'on n'a pas placées gardent leur voisine du dessus
      l.forEach((t, i) => { if (t.rang != null) return; p.splice(i ? p.indexOf(l[i - 1]) + 1 : 0, 0, t); }); return p; });
  }
  // Le doigt est suivi par les évènements tactiles : sur iPhone, les autres s'interrompent dès que la page croit qu'on défile.
  let sourd = 0; // le toucher qui finit un appui long n'est pas un toucher
  // dans le calendrier : par heure, puis comme on les a rangées à la main ce jour-là
  function dansLeJour(l, now) {
    const G = []; l.forEach(t => { const x = Quand.rangee(Quand.vue(t).q, now), k = x.k + x.nom, d = G[G.length - 1]; if (d && d.k === k) d.l.push(t); else G.push({ k, l: [t] }); });
    return G.flatMap(({ l }) => { const p = l.filter(t => t.rj != null).sort((a, b) => a.rj - b.rj); if (!p.length) return l; l.forEach((t, i) => { if (t.rj != null) return; p.splice(i ? p.indexOf(l[i - 1]) + 1 : 0, 0, t); }); return p; });
  }
  // Entre deux tâches, celle qu'on tient change de place. Posée sur une autre, le temps d'un instant, elle entre dedans.
  const BORD = 11;
  function porterDans(T, dy) {
    const { li, i, autour } = T, D = T.haut[i] + dy + T.h / 2, n = autour.length; li.style.transform = 'translateY(' + dy + 'px)'; T.loin = Math.max(T.haut[0] - T.haut[i] - dy, T.haut[i] + dy - T.haut[n - 1], 0);
    const decal = (k, v) => k < i && k >= v ? T.h : k > i && k <= v ? -T.h : 0, rang = j => j < i ? j : j + 1; let v = T.vers; // j : sa place parmi les autres ; k : sa place de départ
    for (;;) {
      const a = v > 0 ? rang(v - 1) : -1, b = v < n - 1 ? rang(v) : -1;
      if (a >= 0 && D < T.haut[a] + decal(a, v) + BORD) v--; else if (b >= 0 && D > T.bas[b] + decal(b, v) - BORD) v++; else break;
    }
    if (v !== T.vers) { T.vers = v; autour.forEach((x, k) => { if (x !== li) { const e = decal(k, v); x.style.transform = e ? 'translateY(' + e + 'px)' : ''; } }); }
    const sur = T.tous.find(o => { const e = o.k >= 0 ? decal(o.k, v) : 0, m = T.dans === o.x ? 4 : BORD; return D > o.haut + e + m && D < o.bas + e - m; }), c = sur && sur.x.tache !== T.t && !sur.x.tache.fait && !sur.x.tache.tuto && !T.t.tuto ? sur.x : null;
    if (c === T.cand) return; clearTimeout(T.att); T.cand = c; quitterDans(T);
    if (c) T.att = setTimeout(() => { if (tenue !== T) return; if (T.t.r) return dire('', 'ce qui revient reste à part'); T.dans = c; c.classList.add('accueille'); li.classList.add('dedans'); frisson(); clearTimeout(souffle); $('lu').classList.remove('souffle'); dire(c.tache.mot, 'dedans'); }, 260);
  }
  function quitterDans(T) { if (T.dans) { T.dans.classList.remove('accueille'); T.li.classList.remove('dedans'); T.dans = null; } dire('', ''); if (mot.value.trim()) pret(); }
  // une tâche devient la sous-tâche d'une autre, avec son jour, son rappel et ce qu'elle contient ; et l'inverse
  const CHAMPS = ['q', 'al', 'rappel', 'depuis', 'sonne', 'encore', 'tps', 'min', 'ou', 'nrj', 'imp'];
  function entrer(t, dans) {
    const x = { m: t.mot, f: 0 }; for (const k of CHAMPS) if (t[k]) x[k] = t[k]; dans.sous = [...(dans.sous || []), x, ...(t.sous || []).map(y => ({ ...y, d: 1 }))]; dans.vif = Date.now();
    S.taches = S.taches.filter(y => y !== t); if (choisies) { choisies.delete(t.le); if (!choisies.size) delaisser(); } if (derniere === t) derniere = null; garder(); vue = ''; montrer(); agi('dans ' + dans.mot);
  }
  function sortir(t, x) {
    const s = t.sous, i = s.indexOf(x); let n = 1; if (!x.d) while (i + n < s.length && s[i + n].d) n++; const [, ...l] = s.splice(i, n); if (!s.length) delete t.sous; else if (s[0].d) delete s[0].d;
    const y = { mot: x.m, dit: x.m, q: null, r: null, le: Date.now(), fait: null }; for (const k of CHAMPS) if (x[k]) y[k] = x[k]; y.depuis ??= y.le; if (l.length) y.sous = l.map(({ d, ...z }) => z);
    S.taches.splice(S.taches.indexOf(t) + 1, 0, y); fermer(); garder(); vue = ''; montrer(y); agi('une tâche à part'); return y;
  }
  function tenir(li, t) {
    let attente, x0, y0;
    const debut = (e, p) => {
      clearTimeout(attente); if (ouverte || cherche || t.fait || t.tuto === 'ex' || e.target.closest('.son') && !choisies) return; x0 = p.clientX; y0 = p.clientY;
      attente = setTimeout(() => {
        if (!li.isConnected || ouverte || tenue) return; const now = new Date(), k = cleRang(t, now), autour = dates ? [...$('liste').children].filter(x => !x.classList.contains('part')) : [...$('liste').children].filter(x => { const y = S.taches.find(z => z.le == x.dataset.le); return y && !y.fait && cleRang(y, now) === k; });
        frisson(); tenue = { li, t, autour, y0, i: autour.indexOf(li), vers: autour.indexOf(li), h: li.offsetHeight, haut: autour.map(x => x.offsetTop), bas: autour.map(x => x.offsetTop + x.offsetHeight), sy: $('liste').scrollTop, bouge: false, loin: 0, tous: dates ? [] : [...$('liste').children].filter(x => x !== li && x.tache && x.offsetHeight).map(x => ({ x, haut: x.offsetTop, bas: x.offsetTop + x.offsetHeight, k: autour.indexOf(x) })), cand: null, dans: null, neuve: !(choisies && choisies.has(t.le)) };
        if (tenue.neuve) choisir(t);
      }, 350);
    };
    const suit = p => {
      if (!tenue) { if (Math.hypot(p.clientX - x0, p.clientY - y0) > 10) clearTimeout(attente); return; } if (tenue.li !== li) return; const T = tenue, L = $('liste'), b = L.getBoundingClientRect();
      if (!T.bouge && Math.abs(p.clientY - T.y0) < 8) return; if (!T.bouge) { T.bouge = true; if (T.neuve && choisies) { choisies.delete(t.le); choisies.size ? (derniere = lesChoisies()[0], marquer(), pret()) : delaisser(); } li.classList.add('tenue'); $('liste').classList.add('bouge'); }
      if (p.clientY < b.top + 50) L.scrollTop -= 8; else if (p.clientY > b.bottom - 50) L.scrollTop += 8;
      if (!dates) return porterDans(T, p.clientY - T.y0 + L.scrollTop - T.sy);
      let dy = p.clientY - T.y0 + L.scrollTop - T.sy; const min = T.haut[dates ? 1 : 0] - T.haut[T.i], max = T.bas[T.bas.length - 1] - T.bas[T.i]; T.loin = dy < min ? min - dy : dy > max ? dy - max : 0; dy = dy < min ? min + (dy - min) * .2 : dy > max ? max + (dy - max) * .2 : dy;
      li.style.transform = 'translateY(' + dy + 'px)'; const h = T.haut[T.i] + dy, bas = h + T.h; let v = T.i;
      T.autour.forEach((x, k) => { const c = (T.haut[k] + T.bas[k]) / 2; if (k < T.i && h < c) v = Math.min(v, dates ? Math.max(1, k) : k); if (k > T.i && bas > c) v = Math.max(v, k); });
      if (v !== T.vers) { T.vers = v; T.autour.forEach((x, k) => { if (x !== li) x.style.transform = k < T.i && k >= v ? 'translateY(' + T.h + 'px)' : k > T.i && k <= v ? 'translateY(' + -T.h + 'px)' : ''; }); }
    };
    const lacher = e => {
      clearTimeout(attente); if (!tenue || tenue.li !== li) return; const T = tenue; tenue = null; clearTimeout(T.att); const dans = T.dans && e.type !== 'touchcancel' && T.dans.tache; if (T.cand) quitterDans(T); sourd = Date.now() + 350; if (e.cancelable && e.type === 'touchend') e.preventDefault();
      if (!T.bouge) return; lachee = { ou: places(), le: t.le }; // elle se pose de là où elle est, elle ne refait pas le chemin
      li.classList.remove('tenue'); $('liste').classList.remove('bouge'); T.autour.forEach(x => { x.style.transform = ''; }); S.vus.tenir = 1;
      if (dans) { su('deplacer'); return entrer(t, dans); }
      if (T.vers !== T.i && dates) { const l = T.autour.slice(); l.splice(T.vers, 0, l.splice(T.i, 1)[0]); su('deplacer'); return auJourDe(t, l); }
      if (T.vers !== T.i) { const l = T.autour.map(x => S.taches.find(z => z.le == x.dataset.le)); l.splice(T.vers, 0, l.splice(T.i, 1)[0]); l.forEach((x, k) => { x.rang = k; }); garder(); }
      else if (T.loin > 30 && !dates && !t.tuto) annoncer('sa date décide de sa place');
      vue = ''; montrer(); su('deplacer');
    };
    li.addEventListener('touchstart', e => { if (e.touches.length > 1) return clearTimeout(attente); debut(e, e.touches[0]); }, { passive: true });
    li.addEventListener('touchmove', e => { if (tenue && e.cancelable) e.preventDefault(); suit(e.touches[0]); }, { passive: false });
    li.addEventListener('touchend', e => lacher(e), { passive: false }); li.addEventListener('touchcancel', lacher);
    li.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || e.button) return; debut(e, e); const va = x => suit(x), fin = x => { removeEventListener('pointermove', va); removeEventListener('pointerup', fin); lacher(x); }; addEventListener('pointermove', va); addEventListener('pointerup', fin); });
    li.addEventListener('contextmenu', e => { if (tenue || pose) e.preventDefault(); });
  }
  // dans le calendrier, la tâche posée sous un autre jour change de jour. L'heure dite reste.
  function auJourDe(t, l) {
    const n = new Date(), i = l.findIndex(x => x.dataset.le == t.le), k = l.slice(0, i).findLastIndex(x => x.dataset.j), titre = l[k], fin = l.findIndex((x, y) => y > k && x.dataset.j), groupe = l.slice(k + 1, fin < 0 ? l.length : fin).map(x => S.taches.find(z => z.le == x.dataset.le)).filter(Boolean), q_ = Quand.vue(t).q, change = titre.dataset.j !== (q_.du || q_.j) || !!titre.dataset.du !== !!t.q.du;
    const avant = { q: t.q, r: t.r, al: t.al, rj: t.rj, rang: t.rang, sans: t.sans }, poser = () => { groupe.forEach((x, y) => { x.rj = y; }); garder(); if (change) agi(Quand.direJour(t, n)); };
    if (change) { const v = titre.dataset.du && groupe.find(x => x !== t && x.q.du); if (v) { const a = t.q; t.q = { ...v.q }; Quand.decaler(t, a); t.depuis = +n; delete t.fixe; } else poserJour(t, titre.dataset.j); }
    if (!change || !t.imp) { poser(); vue = ''; montrer(); return; }
    // importante : on demande avant de changer son jour
    const rangs = groupe.map(x => x.rj); groupe.forEach((x, y) => { x.rj = y; }); vue = ''; montrer(); const li = [...$('liste').children].find(x => x.dataset.le == t.le), non = () => { groupe.forEach((x, y) => { if (rangs[y] == null) delete x.rj; else x.rj = rangs[y]; }); for (const k in avant) if (avant[k] == null && k !== 'q') delete t[k]; else t[k] = avant[k]; garder(); vue = ''; montrer(); };
    li.proposer([['changer pour ' + Quand.direJour({ q: { j: t.q.du || t.q.j, h: null } }, n) + ' ?'], ['oui', () => { poser(); vue = ''; montrer(); }, true], ['non', non]], non);
  }
  // ---------- en choisir plusieurs ----------
  // Un appui long : elle est choisie, on touche les autres. En haut, fait ou supprimé ; en bas, les signes et la phrase valent pour toutes.
  let choisies = null, dAvant = null; // les identifiants, et la tâche que la bulle corrigeait avant
  const lesChoisies = () => choisies ? S.taches.filter(t => choisies.has(t.le) && !t.fait) : [];
  const combien = n => n + (n > 1 ? ' choisies' : ' choisie');
  const communes = () => { const l = lesChoisies(), o = {}; for (const k of ['tps', 'min', 'nrj', 'ou', 'imp', 'q']) { const v = x => k === 'q' ? x.q ? x.q.du || x.q.j : '' : x[k] || ''; if (l.length && v(l[0]) && l.every(x => v(x) === v(l[0]))) o[k] = l[0][k]; } return o; };
  function marquer() { for (const x of $('liste').children) x.classList.toggle('choisie', !!choisies && choisies.has(+x.dataset.le)); $('appli').classList.toggle('plusieurs', !!choisies); }
  function choisir(t) {
    if (!choisies) { taire(); if (jetee) oublier(); choisies = new Set(); dAvant = derniere && derniere.le; }
    choisies.has(t.le) ? choisies.delete(t.le) : choisies.add(t.le); if (!choisies.size) return delaisser(); derniere = lesChoisies()[0] || null; marquer(); pret(); if (choisies.size > 1) su('choisir');
  }
  function delaisser() { if (!choisies) return; choisies = null; derniere = S.taches.find(t => t.le === dAvant) || null; marquer(); pret(); }
  function surToutes(quoi, f, fin) {
    const l = lesChoisies(); if (!l.length) return delaisser(); l.forEach(f); if (fin) delaisser(); garder(); vue = ''; montrer(); if (!fin) { derniere = lesChoisies()[0]; pret(); }
    agi((l.length > 1 ? l.length + ' ' : '') + quoi(l.length > 1));
  }
  $('liste').addEventListener('click', e => { if (Date.now() < sourd) { sourd = 0; e.stopPropagation(); e.preventDefault(); return; } if (!choisies) return; e.stopPropagation(); e.preventDefault(); const li = e.target.closest('#liste>li'), t = li && S.taches.find(x => x.le == li.dataset.le); if (t && !t.fait) choisir(t); }, true);
  $('faites_').onclick = e => { e.stopPropagation(); surToutes(p => p ? 'faites' : 'fait', t => { t.fait = Date.now() - 1000; }, true); };
  $('jeter_').onclick = e => { e.stopPropagation(); surToutes(p => p ? 'supprimées' : 'supprimé', t => { noter_(t, 's'); S.taches = S.taches.filter(x => x !== t); }, true); };
  // ---------- le jour et l'heure d'un rappel ----------
  // Comme l'alarme du téléphone : deux roues, et la date au-dessus, déjà sur le jour où la chose se fait. Rien n'est posé avant le ✓.
  let roule = null; // { fini, touche }
  function depart_(t, n) {
    const auj = Quand.iso(n), r = prochain(t, n), flou = t.al && t.al.flou, q = t.q, jour = flou ? t.al.j : q ? q.du || q.j : auj; if (r) return r;
    const a = q && q.h && !q.dit ? q.h : q && q.dit ? DATEH(Quand.ancien({ ...t, al: null, rappel: true, depuis: 0, fait: null }, n) || n).slice(11) : '09:00', d = new Date((jour > auj ? jour : auj) + 'T' + a);
    return +d > +n && (jour !== auj || q && q.h) ? d : +d > +n && flou ? d : new Date(Math.ceil((+n + 6e5) / 36e5) * 36e5); // aujourd'hui : la prochaine heure ronde
  }
  // Un seul écran pour tout ce qui a un jour ou une heure : le rappel, la date d'une tâche, celle qu'on écrit, celles qu'on a choisies.
  const roues = { cjour: [], cheure: [], cmin: [] }, pas = id => id === 'cjour' ? 172 : 40, ou_ = id => { const x = $(id); return Math.max(0, Math.min(roues[id].length - 1, Math.round((id === 'cjour' ? x.scrollLeft : x.scrollTop) / pas(id)))); };
  const p2 = x => String(x).padStart(2, '0'), direH = h => +h.slice(0, 2) + ' h' + (h.slice(3) === '00' ? '' : ' ' + h.slice(3)), midi_ = j => new Date(j + 'T12:00');
  const leJour = () => roues.cjour[ou_('cjour')], lHeure = () => roule.vue === 'roues' ? roues.cheure[ou_('cheure')] + ':' + roues.cmin[ou_('cmin')] : roule.h;
  const amene = (id, k, doux) => $(id).scrollTo({ [id === 'cjour' ? 'left' : 'top']: k * pas(id), behavior: doux && !calme ? 'smooth' : 'instant' });
  function tourner(id) { // le chiffre du milieu est net, les autres s'éloignent
    if (!roule || id !== 'cjour' && roule.vue !== 'roues') return; const x = $(id), p = (id === 'cjour' ? x.scrollLeft : x.scrollTop) / pas(id), k = ou_(id); for (let i = Math.max(0, k - 4); i <= Math.min(x.children.length - 1, k + 4); i++) { const e = i - p, a = Math.abs(e); x.children[i].style.opacity = Math.max(.12, 1 - a * .55); if (id !== 'cjour' && !calme) x.children[i].style.transform = 'rotateX(' + -e * 20 + 'deg) scale(' + (1 - Math.min(.3, a * .08)) + ')'; }
    if (x.dataset.k != k) { x.dataset.k = k; x.setAttribute('aria-valuetext', x.children[k].textContent); if (roule.touche && S.vibre) try { navigator.vibrate ? navigator.vibrate(6) : $('frisson').click(); } catch (_) {} if (id === 'cjour' && roule.vue === 'mois') mois(leJour()); }
    if (roule.o.rappel) { clearTimeout(plusTard); plusTard = setTimeout(passee, 260); }
  }
  // un rappel ne sonne pas hier : l'heure est déjà passée aujourd'hui, la date glisse à demain. L'heure remonte, elle revient.
  let plusTard; const heurePassee = () => +new Date(leJour() + 'T' + lHeure()) <= Date.now();
  function passee() { if (!roule || !roule.o.rappel) return; const k = ou_('cjour'); if (k === 0 && heurePassee()) { roule.glisse = true; amene('cjour', 1, true); } else if (k === 1 && roule.glisse && +new Date(roues.cjour[0] + 'T' + lHeure()) > Date.now()) { roule.glisse = false; amene('cjour', 0, true); } else if (k > 1) roule.glisse = false; }
  const cran_ = (id, noms) => { $(id).replaceChildren(...roues[id].map((v, i) => { const e = document.createElement('i'); e.textContent = noms ? noms(v, i) : v; e.onclick = () => { roule.touche = true; amene(id, i, true); }; return e; })); $(id).dataset.k = -1; };
  function jours_(fin) { // du jour même à deux mois après celui qu'on regarde
    const n = new Date(), j = []; for (const x = new Date(n.getFullYear(), n.getMonth(), n.getDate(), 12); +x < Math.max(+midi_(fin), +n) + 60 * JOUR; x.setDate(x.getDate() + 1)) j.push(Quand.iso(x)); roues.cjour = j;
    cran_('cjour', x => Quand.direDate(x, new Date()));
  }
  function allerAu(j, doux) { if (!roues.cjour.includes(j)) { jours_(j); doux = false; } amene('cjour', Math.max(0, roues.cjour.indexOf(j)), doux); tourner('cjour'); }
  function mois(j, m) { // j : le jour choisi ; m : le mois qu'on regarde
    const x = midi_((m || j).slice(0, 8) + '01'), auj = Quand.iso(new Date()), M = x.getMonth(), t = document.querySelector('.mois>div'), l = []; roule.mois = Quand.iso(x);
    t.children[1].textContent = x.toLocaleDateString('fr-FR', { month: 'long', ...(x.getFullYear() !== new Date().getFullYear() && { year: 'numeric' }) }); t.children[0].disabled = roule.mois <= auj;
    for (let k = (x.getDay() + 6) % 7; k > 0; k--) l.push(document.createElement('span'));
    for (; x.getMonth() === M; x.setDate(x.getDate() + 1)) { const b = document.createElement('button'), y = Quand.iso(x); b.type = 'button'; b.textContent = x.getDate(); b.disabled = y < auj; b.className = y === j ? 'oui' : y === auj ? 'auj' : ''; b.setAttribute('aria-label', Quand.direDate(y, new Date())); b.setAttribute('aria-pressed', y === j); b.onclick = () => { roule.touche = true; allerAu(y); mois(y); }; l.push(b); }
    $('cmois').replaceChildren(...l);
  }
  const autreMois = s => { const x = midi_(roule.mois); x.setMonth(x.getMonth() + s); if (Quand.iso(x).slice(0, 7) >= Quand.iso(new Date()).slice(0, 7)) mois(leJour(), Quand.iso(x)); };
  function voir_(vue) {
    const R = roule, o = R.o; if (R.vue === 'roues') R.h = lHeure(); R.vue = vue; document.querySelector('.roues').hidden = vue !== 'roues'; document.querySelector('.mois').hidden = vue === 'roues';
    if (vue === 'mois') mois(leJour()); else {
      const n = new Date(), h = R.h || (leJour() === Quand.iso(n) && n.getHours() < 23 ? p2(n.getHours() + 1) + ':00' : '09:00'), mn = [...Array(12)].map((_, i) => p2(i * 5)), m = h.slice(3); if (!mn.includes(m)) { mn.push(m); mn.sort(); }
      const tours = l => [].concat(...Array(9).fill(l)); roues.cheure = tours([...Array(24)].map((_, i) => p2(i))); roues.cmin = tours(mn); cran_('cheure'); cran_('cmin'); amene('cheure', 4 * 24 + +h.slice(0, 2)); amene('cmin', 4 * mn.length + mn.indexOf(m)); R.h = h; tourner('cheure'); tourner('cmin');
    }
    const v = $('vers_'), x = $('oter_'); v.innerHTML = vue === 'roues' ? CALENDRIER : HORLOGE; v.append(vue === 'roues' ? 'mois' : R.h ? direH(R.h) : R.dit || 'heure'); v.classList.toggle('mis', vue === 'mois' && !!(R.h || R.dit));
    x.textContent = vue === 'roues' && !o.rappel ? 'sans heure' : o.sans || ''; x.hidden = !x.textContent;
  }
  // o : { li, j, h, dit, rappel, sans, fini(jour, heure), retour } ; l'heure n'est rendue que si on y a touché
  function reglerQuand(o) {
    const auj = Quand.iso(new Date()), j = o.j && o.j > auj ? o.j : auj; range(); roule = { o, h: o.h || '', dit: o.dit, touche: false, vue: '' }; $('cadran').hidden = $('voile').hidden = false; $('appli').classList.add('regle'); $('appli').classList.toggle('phrase', !!encours && !o.li);
    jours_(j); allerAu(j); voir_(o.rappel ? 'roues' : 'mois'); tourner('cjour'); if (o.li) setTimeout(() => amener(o.li, true), 40);
  }
  function plier(oui, rien) { if (!roule) return; const R = roule, o = R.o, j = rien ? null : o.rappel && heurePassee() ? roues.cjour[1] : leJour(), h = rien ? undefined : lHeure(); clearTimeout(plusTard); roule = null; $('cadran').hidden = $('voile').hidden = true; $('appli').classList.remove('regle'); if (!calme) for (const x of ['bulle', 'dessus']) $(x).animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { ...VITE, duration: 240 }); if (rien || oui) o.fini(j, o.rappel || h !== (o.h || '') || R.sansH ? h : undefined); if (o.retour) o.retour(); }
  // la date d'une tâche. Même jour, autre heure : « avant vendredi » reste « avant vendredi »
  function poserJour(t, j, h) {
    if (t.r && t.r.but) { const v = { ...t, q: t.r.but, r: null, al: null }; poserJour(v, j, h); const a = t.q; Object.assign(t, Quand.changer(t, v.q)); Quand.decaler(t, a); delete t.rang; delete t.rj; t.depuis = Date.now(); delete t.fixe; return; }
    const avant = t.q; delete t.rang; delete t.rj; t.q = avant && j === avant.j && !avant.du ? { ...avant } : Quand.auJour(j, avant); if (t.q && h !== undefined) { delete t.q.dit; if (h) t.q.h = h; else t.q.h = null; }
    Quand.decaler(t, avant); if (!t.q) t.sans = 1; t.depuis = Date.now(); delete t.fixe;
  }
  for (const id in roues) { const x = $(id); x.addEventListener('scroll', () => tourner(id), { passive: true }); for (const e of ['touchstart', 'wheel', 'mousedown']) x.addEventListener(e, () => { if (roule) roule.touche = true; }, { passive: true }); x.onkeydown = e => { const s = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 }[e.key]; if (s) { e.preventDefault(); roule.touche = true; amene(id, ou_(id) + s, true); } else if (e.key === 'Enter') plier(true); }; }
  $('cadran').addEventListener('keydown', e => { if (e.key === 'Escape') plier(false); }); $('cadran').addEventListener('click', e => e.stopPropagation());
  $('avec_').onclick = () => plier(true); $('sans_').onclick = () => plier(false);
  $('vers_').onclick = () => { roule.touche = true; voir_(roule.vue === 'roues' ? 'mois' : 'roues'); };
  $('oter_').onclick = () => { if (roule.vue === 'roues' && !roule.o.rappel) { roule.touche = true; voir_('mois'); roule.h = ''; roule.dit = ''; roule.sansH = true; voir_('mois'); } else plier(false, true); };
  { const m = document.querySelector('.mois'), f = m.querySelectorAll('div button'); f[0].onclick = () => autreMois(-1); f[1].onclick = () => autreMois(1); let x0; m.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true }); m.addEventListener('touchend', e => { const d = e.changedTouches[0].clientX - x0; if (Math.abs(d) > 45) { e.preventDefault(); autreMois(d < 0 ? 1 : -1); } }); }
  // toucher à côté : ce qu'on a tourné est gardé, sinon rien
  $('voile').onclick = e => { e.stopPropagation(); plier(roule && roule.touche); };
  // rayée une seconde, puis elle s'efface et les autres remontent
  function partir(t, li) {
    if (!t.tuto) agi('fait');
    if (t.r && t.r.but) { const d = Quand.direTout(t, new Date()); if (/^revient/.test(d)) conseiller('revient', 'elle ' + d); }
    setTimeout(() => { if (t.fait && li.isConnected) li.classList.add('part'); }, calme ? 800 : 620);
    ranger();
  }
  // la liste ne se resserre jamais sous le doigt : elle attend une seconde après le dernier toucher
  let depart, pose = false;
  function ranger() { clearTimeout(depart); depart = setTimeout(() => { if (pose) return ranger(); depart = 0; if (ouverte) return; vue = ''; montrer(); }, 900); }
  $('liste').addEventListener('pointerdown', () => { pose = true; if (depart) ranger(); }, true);
  for (const e of ['pointerup', 'pointercancel']) addEventListener(e, () => { pose = false; }, true);
  // ce qui vient d'arriver, et le mot qui le défait
  function revenirSur(quoi, t, retour, mot_) { jetee = { t, retour }; clearTimeout(oubli); const a = $('annuler'); a.dataset.quoi = quoi; a.textContent = mot_; a.hidden = !!mot.value.trim(); oubli = setTimeout(oublier, 6000); }
  let jetee = null, oubli;
  // ---------- revenir en arrière ----------
  // Une seule flèche, dans la bulle, sous les ronds. Tout ce qui change la liste se défait, une chose après l'autre, quel que soit l'endroit où on l'a fait.
  const PASSAGER = new Set(['sonne', 'cran', 'main', 'vif', 'depuis', 'encore', 'eu', 'fixe', 'dit']), etat = () => ({ c: JSON.stringify(miennes_(), (k, v) => PASSAGER.has(k) ? undefined : v), j: JSON.stringify(S.taches), a: JSON.stringify(S.appris) });
  let pile = [], avenir = [], dernier = null, vive; // avenir : ce qu'on a défait, tant qu'on n'a rien fait d'autre
  function retenir() {
    if (!dernier) return; const e = etat(), n = Date.now(); if (e.c !== dernier.c) { avenir = []; const p = pile[pile.length - 1]; if (p && !p.quoi && n - p.quand < 400) p.quand = n; else { pile.push({ j: dernier.j, a: dernier.a, quand: n }); if (pile.length > 50) pile.shift(); } eclairer(); }
    dernier = e; fleche();
  }
  // plus rien à défaire mais quelque chose à refaire : la flèche reste, plus sombre
  const lecon4 = () => S.taches.some(t => t.tuto === 'fleche' && !t.fait) || !!revenue();
  const fleche = () => { suivre(); const b = $('retour'), ecrit = !!mot.value, arriere = ecrit || ecrits.length || !cherche && (pile.length || lecon4()); b.hidden = !arriere && !(ecritsApres.length || !cherche && avenir.length); b.classList.toggle('vide', !arriere); b.classList.toggle('ecrit', ecrit); };
  // Ce qu'on écrit se défait aussi, par petits bouts : une salve de mots, un signe touché. Si le texte a changé tout seul (envoyé, recherche), on repart de zéro.
  let ecrits = [], ecritsApres = [], brut = '', salve = 0, rendue = '';
  const page_ = () => ({ v: brut, choix: { ...choix }, dites: { ...dites }, quand: Date.now(), descendue, plusRien, laisse });
  function suivre() { if (mot.value === brut) return; brut = mot.value; ecrits = []; ecritsApres = []; salve = 0; }
  function pas_() { if (descente) guetter(); ecrits.push(page_()); if (ecrits.length > 40) ecrits.shift(); ecritsApres = []; }
  function frapper() { const n = Date.now(); if (!mot.value.trim()) { ecrits = []; ecritsApres = []; salve = 0; brut = mot.value; return; } /* tout effacé à la main : la flèche retourne à la liste */ if (n - salve > 1500 || !ecrits.length) pas_(); else ecrits[ecrits.length - 1].quand = n; salve = n; brut = mot.value; rendue = ''; }
  function remettre(de, vers, dit) {
    const x = de.pop() || { v: '', choix: {}, dites: {}, saute: {} }; vers.push(page_()); brut = mot.value = x.v; if (!cherche) S.brouillon = x.v; salve = 0; rendue = ''; descendue = x.descendue || null; plusRien = !!x.plusRien; laisse = !!x.laisse || !!x.descente || laisse; clearTimeout(descente);
    if (ecoute && ecoute.reprendre) ecoute.reprendre(); pret(); if (mot.value.trim()) { choix = x.choix; dites = x.dites; pret(); } garder(); if (cherche) montrer(); frisson(); clearTimeout(souffle); if (!mot.value.trim()) annoncer(dit, 1600); fleche();
  }

  function eclairer() { $('retour').classList.add('vif'); clearTimeout(vive); vive = setTimeout(() => $('retour').classList.remove('vif'), 5000); } // blanche juste après, grise ensuite
  function agi(quoi, phrase) { const p = pile[pile.length - 1]; if (p && Date.now() - p.quand < 900) { p.quoi = quoi; p.phrase = phrase; } $('retour').setAttribute('aria-label', 'annuler : ' + quoi); annoncer(quoi, 2600); }
  function aller(p, vers, dit) {
    const la = ouverte && ouverte.t.le; if (ouverte) fermer(); if (jetee) oublier(); if (!p()) return; const x = p(true); vers.push({ ...x, j: dernier.j, a: dernier.a, quand: Date.now() });
    const avant_ = miennes_(); S.taches = [...S.taches.filter(t => t.tuto), ...JSON.parse(x.j).filter(t => !t.tuto)]; S.appris = JSON.parse(x.a); choisi_.clear(); { const la_ = new Set(S.taches.map(t => t.le)); if (S.parties) S.parties = S.parties.filter(p => p.k !== 's' || !la_.has(p.t.le)); if (vers === pile && /supprim/.test(x.quoi || '')) for (const t of avant_) if (!la_.has(t.le)) noter_(t, 's'); if (vers === avenir && x.quoi === 'remise') for (const t of avant_) if (!la_.has(t.le)) noter_(t, remises_.get(t.le) || 's'); } dernier = etat(); derniere = null; if (choisies) { choisies = new Set([...choisies].filter(x => S.taches.some(t => t.le === x && !t.fait))); if (!choisies.size) delaisser(); else derniere = lesChoisies()[0]; }
    if (vers === avenir) { if (rendue && mot.value === rendue) mot.value = S.brouillon = ''; if (x.phrase && !mot.value.trim() && Date.now() - x.quand < 2e4) mot.value = S.brouillon = rendue = x.phrase; } else if (x.phrase && mot.value.trim() === x.phrase) mot.value = S.brouillon = '';
    garder(); vue = ''; montrer(); pret(); clearTimeout(vive); $('retour').classList.remove('vif'); fleche(); frisson(); annoncer(dit + (x.quoi ? ' : ' + x.quoi : ''), 2200);
    if (la) { const li = [...$('liste').children].find(x => x.dataset.le == la); if (li && li.ouvrir) li.ouvrir(); }
  }
  const bout_ = l => l.length ? l[l.length - 1].quand : 0;
  function revenir() {
    suivre(); decompter(false); if (cherche) return mot.value || ecrits.length ? remettre(ecrits, ecritsApres, 'effacé') : 0;
    if (ecrits.length && bout_(ecrits) >= bout_(pile) || mot.value && !pile.length) return remettre(ecrits, ecritsApres, 'effacé');
    if (lecon4() && bout_(pile) < (partie_ ? partie_.quand - 900 : 1)) return ramener();
    if (!pile.length) return; const l = lecon4(); su('fleche'); aller(oter => oter ? pile.pop() : pile.length, avenir, 'annulé'); if (l) dureeGuide('revenir en arrière', 'maintenir, revenir en avant', 'retour');
  }
  const devant = () => ecritsApres.length || !cherche && (avenir.length || revenue());
  function refaire() { suivre(); if (ecritsApres.length && (cherche || bout_(ecritsApres) >= bout_(avenir))) return remettre(ecritsApres, ecrits, ''); if (!cherche && revenue() && !avenir.length) return repartir(); aller(oter => oter ? avenir.pop() : avenir.length, pile, 'refait'); }
  // le tutoriel : la dernière ligne partie revient pour de vrai, et repart quand on maintient la flèche
  let partie_ = null; const revenue = () => S.taches.find(t => t.tuto === 'revenue' && !t.fait);
  function ramener() {
    if (!partie_) return dureeGuide('rien à défaire encore', 'fais d’abord un geste de la liste'); if (revenue()) return dureeGuide('maintiens la flèche', 'revenir en avant', 'retour');
    const t = { ...partie_.t, tuto: 'revenue', fait: null, mot: 'me revoilà. maintiens la flèche : je repars' }; partie_ = null; S.taches = [t, ...S.taches.filter(x => x.le !== t.le)]; su('fleche'); garder(); vue = ''; montrer(t); fleche(); frisson(); dureeGuide('revenir en arrière', 'maintenir, revenir en avant', 'retour');
  }
  function repartir() { const t = revenue(); assez(); t.fait = Date.now(); garder(); vue = ''; montrer(); ranger(); fleche(); frisson(); annoncer('refait', 1600); if (S.taches.every(x => !x.tuto || x.fait)) finir_(); }
  // toucher : en arrière. Maintenir : en avant. Le doigt resté posé, elle se retourne et continue, une chose à la fois.
  { const b = $('retour'); let tient, fait = 0;
    const lache = () => { clearTimeout(tient); setTimeout(() => b.classList.remove('avant'), 200); }, encore = () => { if (!devant()) { if (!fait || Date.now() - fait > 2000) annoncer('rien à refaire', 1600); fait = Date.now(); return; } fait = Date.now(); b.classList.add('avant'); refaire(); tient = setTimeout(encore, 800); };
    b.onmousedown = e => e.preventDefault(); b.onpointerdown = e => { if (e.button) return; clearTimeout(tient); tient = setTimeout(encore, 450); }; for (const e of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(e, lache);
    b.oncontextmenu = e => e.preventDefault(); b.onclick = e => { e.stopPropagation(); if (Date.now() - fait < 700) return; if (b.classList.contains('vide')) { if (devant()) annoncer('maintenir, revenir en avant'); } else revenir(); }; }
  function supprimer(t) {
    if (!S.taches.includes(t)) return; if (ouverte && ouverte.t === t) fermer();
    const place = S.taches.indexOf(t); noter_(t, 's'); S.taches = S.taches.filter(x => x !== t); if (derniere === t) derniere = null; S.vus.gestes = 1; garder(); vue = ''; montrer();
    if (t.tuto) { if (t.tuto !== 'fleche' && t.tuto !== 'revenue') partie_ = { t, quand: Date.now() }; fleche(); return; } agi('supprimé'); conseiller('fleche');
  }
  function oublier() { clearTimeout(oubli); jetee = null; $('annuler').hidden = true; }
  $('annuler').onmousedown = e => e.preventDefault(); // le clavier reste, et le mot ne bouge pas sous le doigt
  $('annuler').onclick = e => { e.stopPropagation(); if (!jetee) return; const { t, retour } = jetee; oublier(); retour(); garder(); vue = ''; montrer(t); };
  function fermer() { if (!ouverte) return; const o = ouverte; ouverte = null; o.fini(); if (choisi_.size) { etudier(); garder(); } guider(); if (derniere && derniere.tuto) derniere = null; if (o.t.tuto) setTimeout(() => su('ouvrir'), 60); else su('ouvrir'); $('liste').classList.remove('eteint'); vue = ''; if (S.taches.includes(o.t) && !o.t.fait) placer(o.t, true); else montrer(); if (!calme) { const x = [...$('liste').children].find(y => y.dataset.le == o.t.le); if (x) x.animate([{ background: '#161616' }, { background: '#16161600' }], VITE); } }
  // Toucher ou faire défiler la liste, c'est qu'on n'écrit plus : le clavier se ferme, ce qui est écrit reste dans la bulle.
  const range = () => { const x = document.activeElement; if (x && x !== document.body && /^(?:text|)$/.test(x.type || '')) x.blur(); };
  { let y0 = null; const dehors = e => document.activeElement === mot && !e.target.closest('#bulle, #annuler, #lu button' + (encours ? ', #dessus' : ''));
    document.addEventListener('touchstart', e => { y0 = dehors(e) ? e.touches[0].clientY : null; }, { capture: true, passive: true });
    document.addEventListener('touchmove', e => { if (y0 !== null && Math.abs(e.touches[0].clientY - y0) > 12) { y0 = null; range(); } }, { capture: true, passive: true });
    document.addEventListener('touchend', () => { if (y0 !== null) { y0 = null; range(); } }, { capture: true, passive: true }); }
  // La barre d'Apple au-dessus du clavier ne s'enlève pas depuis une page. Ses flèches sautaient d'un champ à l'autre, jusque dans les dates : sans autre champ où aller, elles s'éteignent.
  if (matchMedia('(pointer: coarse)').matches) {
    const champs = v => { for (const x of document.querySelectorAll('input, textarea')) if (x !== document.activeElement) x.tabIndex = v; };
    document.addEventListener('focusin', e => { if (/^text/.test(e.target.type || '') || e.target.isContentEditable) champs(-1); });
    document.addEventListener('focusout', () => champs(0));
  }
  // une note est ouverte : toucher n'importe où ailleurs la referme, et c'est tout. Ce qu'il y a sous le doigt ne réagit pas ; faire défiler reste possible.
  { const ailleurs = e => ouverte && !(e.target.closest && e.target.closest('#annuler, #alerte, #voile, #cadran, #frisson, #bulle' + (encours ? ', #moment' : ''))) && e.target.isConnected && !ouverte.li.contains(e.target), poser = () => { if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur(); fermer(); };
    let doigt = null;
    document.addEventListener('touchstart', e => { doigt = e.touches.length === 1 && ailleurs(e) ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null; }, { capture: true, passive: true });
    document.addEventListener('touchmove', e => { const p = e.touches[0]; if (doigt && Math.hypot(p.clientX - doigt.x, p.clientY - doigt.y) > 10) doigt = null; }, { capture: true, passive: true });
    document.addEventListener('touchcancel', () => { doigt = null; }, true);
    document.addEventListener('touchend', e => { if (!doigt) return; doigt = null; e.preventDefault(); e.stopPropagation(); poser(); }, { capture: true, passive: false });
    let hors = false; document.addEventListener('mousedown', e => { hors = !!ailleurs(e); if (hors) e.preventDefault(); }, true);
    document.addEventListener('click', e => { if (!ailleurs(e) || e.detail && !hors) return; e.preventDefault(); e.stopPropagation(); poser(); }, true); }
  function vide(combien) { if (cherche) { $('rien').hidden = true; $('liste').hidden = false; return; } const reste = S.taches.some(t => !t.fait); $('rien').hidden = !!combien || !reste; $('liste').hidden = !combien && reste; $('rien').textContent = 'rien à faire ici et maintenant'; }
  function poser(id, mot, nom, devine) { const x = $(id); if (!x.firstChild) x.innerHTML = { date: CALENDRIER, lieu: REPERE, temps: HORLOGE, energie: ECLAIR, fort: FORT, sonner: CLOCHE('') }[id] + '<span></span>'; x.lastChild.textContent = mot; x.classList.toggle('choisi', !!mot); x.classList.toggle('devine', !!mot && !!devine); x.setAttribute('aria-label', nom + ' : ' + (mot || 'non précisé') + (mot && devine ? ', supposé' : '')); }
  let encours = null, dites = {}, disait = {}; // les trois valeurs de la tâche qu'on écrit ; rien si la bulle est vide
  // en écrivant, tout à droite : la cloche. Blanche, ça sonnera. Un toucher la met à l'heure dite, ou demande l'heure ; un autre l'enlève.
  let aVenir_ = null;
  function cloche_(quand, t) { aVenir_ = encours && t ? { t, quand } : null; poser('sonner', '', 'le rappel'); $('sonner').classList.toggle('la', !!encours); $('sonner').classList.toggle('choisi', !!quand); $('sonner').setAttribute('aria-label', quand ? Quand.direRappel(quand, new Date()) + ', enlever' : 'ajouter un rappel'); }
  function sonnerBas() {
    if (!aVenir_) return; const { t, quand } = aVenir_, n = new Date(), mis = (rappel, al) => { pas_(); salve = 0; dites.rappel = disait.rappel; choix.rappel = rappel; choix.al = al; garderSigne("rappel", "al"); if (rappel) frisson(); pret(); };
    if (quand) return mis(false, null); if (prochain({ ...t, al: null, rappel: true, depuis: +n, fait: null }, n)) return mis(true, null);
    const d = DATEH(depart_({ ...t, al: null }, n)); reglerQuand({ rappel: true, j: d.slice(0, 10), h: d.slice(11), fini: (j, h) => { if (j) mis(true, { j, h }); }, retour: () => mot.focus() });
  }
  function moment() {
    // en écrivant, ce qu'on sait de la tâche ; bulle vide, sous quel angle on regarde la liste
    const tous = !encours && choisies ? communes() : null, x = encours || tous || S, t = !!(encours || tous), g = encours ? supposer(x) : {}; poser('lieu', (t ? x.ou || g.ou : x.lieu) || '', t ? 'où ça se fait' : 'où tu es', 'ou' in g);
    poser('temps', Quand.direTemps(x) || Quand.direTemps(g), t ? 'le temps que ça prend' : 'le temps que tu as', 'tps' in g);
    poser('energie', Quand.MOT_N[x.nrj || g.nrj || 0], t ? 'l’énergie que ça demande' : 'l’énergie que tu as', 'nrj' in g);
    poser('date', '', t ? 'le jour' : 'les jours prévus'); $('date').classList.toggle('choisi', t && !!x.q); $('date').setAttribute('aria-label', t ? x.q ? 'le jour : ' + Quand.direJour(x, new Date()) : 'choisir un jour' : dates ? 'revenir à la liste' : 'les jours prévus');
    poser('fort', t && (x.imp || g.imp) ? 'important' : '', 'important', 'imp' in g); $('fort').classList.toggle('non', !!encours); cloche_(null);
    // en attente, s'il y a de quoi filtrer ; en veille sinon
    const pret_ = { temps: false, lieu: false, energie: false }; if (!t) for (const y of vues_()) { if (y.fait) continue; const h = supposer(y); pret_.temps ||= !!(y.tps || h.tps); pret_.lieu ||= !!(y.ou || h.ou); pret_.energie ||= !!(y.nrj || h.nrj); for (const x of etapesDe(y)) { const k = dites_x(x); pret_.temps ||= !!k.tps; pret_.lieu ||= !!k.ou; pret_.energie ||= !!k.nrj; } }
    for (const k in pret_) $(k).classList.toggle('pret', pret_[k]);
    // filtrée : en haut ce qui manque, en bas le signe allumé dit pourquoi. La croix remet tout.
    const f = !dates && !cherche && (S.tps || S.lieu || S.nrj), n = f ? filtrees().length : 0; $('averti').hidden = !n; if (choisies) $('compte_').firstChild.textContent = combien(choisies.size); if (!n) depli = false; const dn = $('deplier'); dn.firstChild.textContent = n + (n > 1 ? ' tâches cachées' : ' tâche cachée'); dn.setAttribute('aria-expanded', depli);
  }
  // cachées par le filtre : on touche la ligne, elles se déplient juste dessous, en gris ; on retouche, elles se replient. La croix enlève le filtre.
  // celles dont on ne sait pas la durée ou l'énergie viennent en premier : un toucher suffit pour le dire
  let depli = false, replie = false, repli_; const filtrees = () => vues_().filter(t => !t.fait && trop(t) && !videe(t)), rangCache = l => l.map((t, i) => [/\?$/.test(trop(t)) ? 1 : 0, i, t]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => x[2]);
  // noter pendant qu'on trie : le tri reste. Si la tâche n'y correspond pas, les cachées s'ouvrent, on la voit s'y ranger, puis elles se referment.
  function placer(t, calme_) {
    clearTimeout(repli_); if (dates || cherche || depli || !trop(t)) return montrer(calme_ ? undefined : t);
    depli = true; vue = ''; montrer(t); const li = [...$('liste').children].find(x => x.dataset.le == t.le); if (li) li.classList.add('rangee');
    const plier_ = () => { if (!depli) return; if (ouverte || encours || tenue || choisies || pose || !$('cadran').hidden || document.querySelector('#liste .ici')) { repli_ = setTimeout(plier_, 1500); return; } depli = false; vue = ''; montrer(); $('liste').scrollTop = 0; }; repli_ = setTimeout(plier_, 2600);
  }
  document.addEventListener('touchstart', e => { if (e.target.closest && e.target.closest('#liste')) clearTimeout(repli_); }, { passive: true, capture: true }); // on y touche : elles restent ouvertes
  $('deplier').onclick = e => { e.stopPropagation(); if (ouverte) fermer(); clearTimeout(repli_); depli = !depli; replie = !depli; vue = ''; montrer(); $('liste').scrollTop = 0; };
  $('compte_').onclick = e => { e.stopPropagation(); delaisser(); };
  $('enlever').onclick = e => { e.stopPropagation(); clearTimeout(souffle); dire('', ''); $('lu').classList.remove('souffle'); eteindre(); garder(); vue = ''; montrer(); $('liste').scrollTop = 0; if (tri) trie('croix'); };
  let vue = '';
  // Chercher : la bulle devient la recherche. Elle regarde partout, aussi dans les listes, les autres lieux et ce qui a été fait aujourd'hui.
  let cherche = false, garde = '';
  const plat = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe').replace(/[’`´]/g, "'").toLowerCase();
  const trouve = (t, q) => { const s = plat(t.mot + ' ' + (t.sous || []).map(x => x.m).join(' ') + ' ' + (t.ou || '') + ' ' + (t.q ? Quand.direLong(t, new Date()) + ' ' + Quand.direTout(t, new Date()) : '')); return plat(q).split(/\s+/).every(m => s.includes(m)); };
  function chercher(oui) {
    if (oui === cherche) return; fermer(); dates = false; if (oui) { taire(); garde = mot.value; } cherche = oui; mot.value = oui ? '' : garde; mot.placeholder = oui ? 'chercher' : nomVu; mot.enterKeyHint = oui ? 'search' : 'done'; $('loupe').classList.toggle('choisi', oui); $('loupe').setAttribute('aria-label', oui ? 'arrêter de chercher' : 'chercher'); $('appli').classList.toggle('cherche', oui);
    if (oui) { mot.focus(); } else mot.blur(); pret(); vue = ''; montrer();
  }
  $('loupe').onclick = e => { e.stopPropagation(); if (ouverte) return fermer(); chercher(!cherche); };
  $('loupe').onmousedown = e => { if (cherche) e.preventDefault(); };
  // les listes : groupées sur une ligne, ou dépliées, chaque chose avec son rond. Le signe n'est là que s'il y a une liste.
  // Les dates : rien que les jours où quelque chose est prévu, dans l'ordre. Tous les lieux, toutes les énergies : c'est pour voir venir, pas pour faire maintenant.
  let dates = false;
  const datees = () => [...S.taches, ...isoleesJours()].filter(t => t.q && !partie(t) && !(t.q.des && t.q.du <= Quand.iso(Quand.auj(new Date()))));
  function voirDates(oui) {
    if (oui === dates) return; su('dates'); fermer(); if (oui && cherche) chercher(false); dates = oui; mot.blur(); if (oui) { eteindre(); garder(); } vue = ''; montrer(); $('liste').scrollTop = 0;
  }
  $('dates').onclick = e => { e.stopPropagation(); if (ouverte) return fermer(); voirDates(!dates); };
  function signes() {
    if (dates && !datees().length) dates = false; $('loupe').hidden = !cherche && !miennes_().length; $('appli').classList.toggle('dates', dates);
    $('dates').hidden = !dates && !datees().length; $('dates').classList.toggle('choisi', dates); $('dates').setAttribute('aria-label', dates ? 'revenir à la liste' : 'les jours prévus');
  }
  // Tout bouge à la même vitesse, et part de l'endroit où l'œil l'a laissé : là où le doigt a lâché la tâche, ou au milieu d'un mouvement interrompu.
  const VITE = { duration: 340, easing: 'cubic-bezier(.32,.72,.2,1)' };
  const places = () => { const L = $('liste'), z = L.getBoundingClientRect().top - L.scrollTop, o = {}; for (const x of L.children) o[x.dataset.le] = x.getBoundingClientRect().top - z; return o; };
  const vraie = x => x.offsetTop - (x.offsetParent === $('liste') ? 0 : $('liste').offsetTop); // sa place, sans le mouvement en cours
  function rejoindre_(ou, posee, la) {
    if (calme) return; for (const x of $('liste').children) {
      const y = ou[x.dataset.le] - vraie(x), sienne = x.dataset.le == posee; if (isNaN(y)) { if (x !== la) x.animate([{ opacity: 0 }, { opacity: 1 }], VITE); continue; }
      if (sienne) { x.style.zIndex = 2; const m = x.animate([{ transform: 'translateY(' + y + 'px)', background: '#161616', scale: '1.02' }, { transform: 'none', background: '#16161600', scale: '1' }], { ...VITE, duration: 260 }); m.onfinish = m.oncancel = () => { x.style.zIndex = ''; }; }
      else if (Math.abs(y) > .5) x.animate([{ transform: 'translateY(' + y + 'px)' }, { transform: 'none' }], VITE);
    }
  }
  let lachee = null; // { ou, le } : ce que le doigt vient de poser
  function montrer(neuve) {
    const possible = !dates && !cherche && (S.tps || S.lieu || S.nrj) ? vues_().some(t => ici(t) && !partie(t) && !videe(t)) || isolees(new Date()).length > 0 : true; if (possible) replie = false; else if (!depli && !replie && filtrees().length) depli = true; // rien de possible : les cachées s'ouvrent d'elles-mêmes
    signes(); moment(); const now = new Date(), q = cherche && mot.value.trim(), l = dates ? dansLeJour(Quand.trier(datees(), now).map(t => [Quand.rangee(Quand.vue(t).q, now), t]).sort(([x, a], [y, b]) => (x.k + (a.q.du ? x.nom : '')).localeCompare(y.k + (b.q.du ? y.nom : '')) || (a.q.h || '99').localeCompare(b.q.h || '99') ).map(x => x[1]), now) : q ? Quand.trier(miennes_().filter(t => trouve(t, q)), now).sort((a, b) => !!a.fait - !!b.fait) : ranger_(Quand.trier([...vues_().filter(t => ici(t) && !partie(t) && !videe(t)), ...isolees(now)], now).map((t, i) => [leGroupe(t, now), accord(t), i, t]).sort((a, b) => a[0] - b[0] || b[1] - a[1] || a[2] - b[2]).map(x => x[3]), now); if (depli && !dates && !cherche) l.unshift(...rangCache(Quand.trier(filtrees(), now))); const g = l.map(t => dates ? (x => x.k + x.nom)(Quand.rangee(Quand.vue(t).q, now)) : q ? !!t.fait : trop(t) ? 'x' : leGroupe(t, now)); if (tenue) return;
    const cle = i => dates ? 'j' + g[i] : 'g' + g[i], titre = i => (dates || !q && !cherche && g[i] !== 'x') && (!i || g[i] !== g[i - 1]); if (neuve) { const i = l.indexOf(neuve); if (i >= 0 && !cherche && plie(cle(i))) plierGroupe(cle(i), false); }
    const signe = x => [x.m, !!x.f, x.q ? Quand.direTout(comme_(x, x), now) : 0, +prochain(comme_(x, x), now)], v = JSON.stringify(l.map((t, i) => t.ombre ? [t.le, t.mot, t.ombre.mot, g[i], t.pas.map(signe), dates, !cherche && plie(cle(i))] : [t.le, t.rang, t.fait, g[i], Quand.direTout(t, now), t.r ? 1 : 0, +prochain(t, now), !!t.imp, t.tps, t.ou, t.nrj, t.non, restes(t), montrees(t), t.sous && montrees(t) ? aMontrer(t).map(signe) : 0, dates, !cherche && plie(cle(i))]).concat(S.taches.length ? [] : [''], q || ''));
    if (v === vue || ouverte) return; vue = v;
    const pose_ = lachee, ou = pose_ ? pose_.ou : places(); lachee = null;
    let la; $('liste').replaceChildren(...l.flatMap((t, i) => {
      const k = cle(i), ferme = !cherche && g[i] !== 'x' && plie(k), out = []; if (titre(i)) {
        const y = document.createElement('li'), b = document.createElement('button'), n = document.createElement('em'); y.className = 'jourtitre'; y.dataset.le = k; if (dates) { y.dataset.j = t.q.du || t.q.j; if (t.q.du) y.dataset.du = 1; }
        b.type = 'button'; b.textContent = dates ? Quand.rangee(Quand.vue(t).q, now).nom : tri ? 'exemples' : GROUPES[g[i]]; n.textContent = ferme ? g.filter(x => x === g[i]).length : ''; b.append(n); b.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 4l4 4 4-4"/></svg>'); b.setAttribute('aria-expanded', !ferme);
        b.onclick = e => { e.stopPropagation(); plierGroupe(k); vue = ''; montrer(); su('plier'); }; y.append(b); if (k === 'g0') { const p = document.createElement('button'); p.type = 'button'; p.className = 'passer'; p.textContent = 'passer'; p.onclick = e => { e.stopPropagation(); fermer(); assez(); if (tri) { tri = null; eteindre(); } S.taches = miennes_(); garder(); vue = ''; montrer(); }; y.append(p); } out.push(y); }
      if (ferme) return out; const x = ligne(t.ombre || t, now, t === neuve, !dates && i && g[i] !== g[i - 1] && !titre(i), t.ombre && t); if (t === neuve) la = x; out.push(x); return out; })); vide(l.length);
    // chaque tâche glisse de son ancienne place à la nouvelle : on voit où elle part
    rejoindre_(ou, pose_ && pose_.le, la);
    if (la) amener(la); if (choisies) marquer();
  }
  const retrier = () => { clearTimeout(repli_); depli = replie = false; }, eteindre = () => { S.lieu = null; S.tps = S.nrj = 0; retrier(); };
  const monte = x => { if (!calme) x.animate([{ opacity: 0, transform: 'translateY(5px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'ease-out' }); };

  // Rien n'est demandé. Ce qui est compris s'allume au-dessus de la bulle, et on envoie quand on veut.
  const mot = $('mot');
  let derniere = null, ecoute = null, choix = {};
  // Ce que l'appli a compris quitte la bulle quand on s'arrête d'écrire : il ne reste que la tâche. Ce qui est descendu vaut comme désigné au doigt (choix). La phrase entière est gardée : « à 10 h » descendu, puis « 30 », c'est 10 h 30.
  let descendue = null, plusRien = false, laisse = false, attache = false, entendu = ''; // { v: la phrase entière, vis: ce qui reste dans la bulle, base: ce qui était désigné au doigt avant, choix: avec ce qui est descendu }
  // « ajoute du lait aux courses », ou « et du beurre » juste après une liste : la tâche visée, et quoi y mettre
  function viser(v) { const a = Quand.ajout(v); if (!a) return null; const t = ouverte && !a.a ? ouverte.t : a.a ? Quand.trouver(a.a, S.taches) : derniere && !derniere.fait && derniere.sous && S.taches.includes(derniere) ? derniere : null; if (t || !a.a) return t && { t, quoi: a.quoi };
    const lu = Quand.lire(a.a, new Date()), y = lu.mot && !lu.r && lu.mot !== a.a && Quand.trouver(lu.mot, S.taches); if (!y) return null; const p = { depuis: Date.now() }; for (const k of ['q', 'al', 'rappel', 'tps', 'min', 'ou', 'nrj', 'imp']) if (lu[k]) p[k] = lu[k]; return { t: y, quoi: a.quoi, lu: p }; }
  // ce qu'on va y mettre, tel que compris : « appeler le traiteur, vendredi 10 h »
  const direPas = (l, lu) => l.map(m => { const x = { ...pasDe(m), ...lu }, v = comme_(x, { le: 0 }), n = new Date(); return x.m + (x.q ? ', ' + Quand.direTout(v, n) : '') + (prochain(v, n) ? ', ça sonnera' : ''); }).join(', ');
  // « lait », puis « eau », puis « pain » : des mots nus, l'un après l'autre. Ils se rejoignent dans une seule liste, et un mot les sépare.
  // « 60 ans de papa : louer une sono » : la tâche existe déjà, ça s'y ajoute. Un mot les sépare si ce n'était pas voulu.
  const dansCelle = v => { if (ouverte || S.taches.some(t => t.tuto && !t.fait)) return null; const x = Quand.dansTache(v, S.taches, new Date()); return x && { ...x, nomme: true }; };
  function rejoint(v) {
    if (ouverte) return null;
    const now = new Date(), c = Quand.courses(v, now); if (!c) return null;
    let t = Quand.panier(S.taches), recente = derniere && S.taches.includes(derniere) && !derniere.fait && now - derniere.le < 9e5 ? derniere : null, seule = false;
    if (t) { if (c.ambigu && !(recente === t || t.vif && now - t.vif < 9e5) || c.lu.q && (!t.q || t.q.j !== c.lu.q.j) || c.lu.ou && t.ou && t.ou !== c.lu.ou) return null; }
    else { if (!c.seul || !recente || recente.sous || recente.q || recente.r) return null; const d = Quand.courses(recente.mot, now); if (!d || !d.seul || d.ambigu && c.ambigu) return null; t = recente; seule = true; }
    const la = [...(t.sous || []), ...(seule ? [{ m: t.mot, f: 0 }] : [])], quoi = c.items.filter(x => !la.some(y => !y.f && Quand.meme(y.m, x)));
    return { t, quoi, seule, nu: true, c };
  }
  // plusieurs tâches d'un coup : on n'annonce que ce qu'elles ont toutes
  const commun = l => { const o = {}; for (const k of ['ou', 'tps', 'min', 'nrj', 'imp']) if (l.every(x => x[k] && x[k] === l[0][k])) o[k] = l[0][k]; if (l.every(x => x.q && x.q.j === (l[0].q || {}).j && x.q.h === l[0].q.h)) o.q = l[0].q; return o; };
  // ce qui complète la tâche d'avant. « rappel jeudi 18 h » : le moment où ça sonne, sans toucher à sa date
  const repond = (v, qui, now) => { if (Quand.attend(qui)) { const al = Quand.exact(v, qui.al ? { j: qui.al.j } : qui.q, now); if (al && !al.flou) return { al, rappel: true }; } if (ouverte && ouverte.t === qui) { const p = Quand.preciser(v, qui, now); if (p) return p; } const r = Quand.reponse(v, now, qui) || (/\s/.test(v) ? Quand.preciser(v, qui, now) : null); if (!r || !r.alarme) return r; const al = Quand.exact(r.alarme, qui.q, now); return al && { al, rappel: true }; };
  const heureDe = (al, r) => al && r ? direH(al.h) : al && rappelCourt(new Date(al.j + 'T' + al.h), new Date());
  // la phrase à comprendre : ce qui est dans la bulle, et ce qui en est descendu si la suite s'y rattache
  const seule_ = x => { const l = Quand.couper(x, new Date()); return l.length === 1 && !l[0].sous ? l[0] : null; }, pareil = (a, b) => (a || '').toLowerCase() === (b || '').toLowerCase();
  function entendre() {
    const v = mot.value.trim(), D = descendue; attache = false; if (!v) { descendue = null; plusRien = laisse = false; return v; } if (!D) return v;
    const avec = x => { attache = true; choix = { ...D.base }; dites = { ...D.dites }; return x; }, sans = x => { choix = { ...D.choix }; dites = {}; return x; };
    if (v.startsWith(D.v)) return avec(v); if (v.startsWith(D.vis + ' ' + D.v)) return avec(v.slice(D.vis.length + 1)); // une dictée a remis la phrase entière
    const suite = v.slice(D.vis.length); if (!v.startsWith(D.vis) || suite && !/^\s/.test(suite)) { descendue = null; return sans(v); } if (!suite) return sans(v);
    const tout = D.v + suite, a = seule_(tout), b = seule_(v); // « 30 » complète « à 10 h » ; « demain » remplace « vendredi »
    return a && a.mot && a.mot.toLowerCase().startsWith(D.vis.toLowerCase()) && (!b || a.mot.length < (b.mot || '').length || a.mot.length === (b.mot || '').length && !(b.q && !b.heureSeule && !b.r && !('rappel' in b) && D.choix.q)) ? avec(tout) : sans(v);
  }
  // un signe touché après : à garder dans les deux lectures
  function garderSigne(...l) { if (!descendue) return; const D = descendue; descendue = { ...D, base: { ...D.base }, choix: { ...D.choix }, dites: { ...D.dites } }; for (const k of l) { for (const o of [descendue.base, descendue.choix]) if (k in choix) o[k] = choix[k]; else delete o[k]; descendue.dites[k] = attache ? disait[k] : descendue.disait[k]; } }
  const PENDU = /(?:^|[\s'’])(?:de|du|des|la|le|les|l|d|un|une|a|à|au|aux|et|ou|pour|avec|chez|dans|sur|avant|après|vers|en|mon|ma|mes|que|qui|puis|ensuite|sans|entre|euh|tous|toutes|chaque|jusqu)['’]?$|[,:;]$/i;
  const DESCEND = [{ transform: 'translateY(-30px)', opacity: 0 }, { transform: 'none', opacity: 1 }], DESCEND_ = { duration: 420, easing: 'cubic-bezier(.32,.72,.2,1)' };
  let descente, dictee = false, heure_ = null;
  const guetter = () => { clearTimeout(descente); descente = 0; if (!cherche && mot.value.trim() && !laisse) descente = setTimeout(() => { descente = 0; descendre(); }, ecoute ? 3000 : dictee ? 2500 : 1000); };
  function descendre() {
    if (cherche || montre || laisse || choisies || ouverte || !$('cadran').hidden || document.activeElement !== mot && !ecoute || !mot.value.trim() || mot.selectionEnd !== mot.value.length && !ecoute) return;
    pret(); const v = entendu; if (PENDU.test(v) || !encours || dejaFait(v)) return; const lu = seule_(v), vis = lu && lu.mot; if (!vis || pareil(vis, mot.value.trim())) return;
    const dit = ['ou', 'tps', 'min', 'nrj', 'imp', 'rappel'].filter(k => k in lu); if (!dit.length && !lu.q && !lu.sans && !lu.al) return;
    // seule, elle doit se relire pareil : sinon on n'y touche pas
    const re = seule_(vis); if (!re || !pareil(re.mot, vis) || re.q || 'rappel' in re) return; if (!plusRien && (derniere && repond(v, derniere, new Date()) || viser(v) || rejoint(v) || dansCelle(v))) return;
    const pris = Object.fromEntries(dit.map(k => [k, lu[k]])); if (lu.q || lu.sans) { pris.q = lu.q ? heure_ && !lu.q.h ? { ...lu.q, h: heure_ } : lu.q : null; pris.r = lu.r || null; } if (lu.al) { pris.al = lu.al; pris.rappel ??= true; }
    pas_(); ecrits[ecrits.length - 1].descente = 1; const apres = { ...pris, ...choix }; if ('q' in choix && !('r' in choix)) Object.assign(apres, Quand.changer({ q: pris.q, r: pris.r }, choix.q));
    descendue = { v, vis, base: { ...choix }, dites: { ...dites }, disait: { ...disait }, choix: apres }; plusRien = true; salve = 0; const avant = [...$('moment').children].filter(x => x.classList.contains('choisi') && !x.classList.contains('devine'));
    mot.value = brut = vis + ' '; try { mot.setSelectionRange(brut.length, brut.length); } catch (_) {} if (ecoute && ecoute.reprendre) ecoute.reprendre(); clearTimeout(souffle); $('lu').classList.remove('souffle'); pret(); garder(); if (!(S.vus.dits ||= {}).descend && $('lu').querySelector('button')) { S.vus.dits.descend = 1; garder(); dureeGuide('ce que je comprends descend', 'touche-le pour l’enlever', '', 5000); }
    if (!calme) { for (const x of $('lu').querySelectorAll('button')) x.animate(DESCEND, DESCEND_); for (const x of $('moment').children) if (x.classList.contains('choisi') && !x.classList.contains('devine') && !avant.includes(x) && x.lastChild) monte(x.lastChild); }
  }
  // « j'ai fait la vaisselle » : on coche au lieu de noter. Rien dans la liste ne correspond : la phrase reste dans la bulle ; renvoyée telle quelle, elle se note.
  let refusee = '';
  const dejaFait = v => plusRien || choisies || v === refusee || S.taches.some(t => t.tuto && !t.fait) ? null : ordresDe(v) || Quand.fini(v, S.taches.filter(t => !t.fait && !t.tuto));
  // « enlève le lait des courses et ajoute du beurre » : on change la liste au lieu de noter
  const ordresDe = v => { const o = Quand.ordres(v, S.taches.filter(t => !t.fait && !t.tuto), ouverte && !ouverte.t.tuto ? ouverte.t : null); return o && !o.vague ? o : null; };
  const direFaites = l => l.map(({ t, x }) => x ? x.m : t.mot).join(', '), toutFait = (n, noms) => n > 2 ? n + ' de faites' : 'fait : ' + noms;
  // « − lait, + beurre » ; une seule liste : son nom d'abord
  function direOrdres(o) {
    const cles = { oter: '− ', mettre: '+ ', noter: '+ ', changer: '', fait: '✓ ' }, l = o.ordres.map(y => cles[y.op] + (y.quoi ? direPas(y.quoi) : y.op === 'changer' ? y.x.m + ' → ' + y.m : y.x ? y.x.m : y.t.mot)), T = new Set(o.ordres.filter(y => y.x || y.op === 'mettre').map(y => y.t)); if (o.dans) T.add(o.dans);
    const nom = T.size === 1 ? [...T][0].mot : '', n = f => o.ordres.filter(f).reduce((k, y) => k + (y.quoi ? y.quoi.length : 1), 0), s = k => k > 1 ? 's' : ''; if (o.manque.length) l.push('pas trouvé : ' + o.manque.join(', ')); if (o.entre) l.push('laquelle ? ' + o.entre.join(', '));
    // une seule ligne sous la bulle : trop long, on compte
    let dit = l.join('  '); if (o.ordres.length && dit.length + Math.min(nom.length, 18) > 36) { const a = n(y => y.op === 'oter'), b = n(y => y.quoi), c = n(y => y.op === 'changer'), d = n(y => y.op === 'fait'), e = o.manque.length + (o.entre ? 1 : 0); dit = [d && d + ' fait' + s(d), a && a + ' enlevé' + s(a), b && b + ' ajouté' + s(b), c && c + ' remplacé' + s(c), e && e + ' pas trouvé' + s(e)].filter(Boolean).join(', '); }
    return [nom, dit];
  }
  function obeir(o, m, quand = new Date()) { // rend les tâches nouvelles
    const neuves = [], touchees = new Set();
    for (const y of o.ordres) { const { t, x } = y; if (t) touchees.add(t);
      if (y.op === 'fait') cocherDites([{ t, x }], +quand);
      else if (y.op === 'changer') { const n = pasDe(y.m, quand); for (const k in n) if (k !== 'f') x[k] = n[k]; }
      else if (y.op === 'oter' && x) { const k = t.sous.indexOf(x); let n = 1; if (!x.d) while (t.sous[k + n] && t.sous[k + n].d) n++; if (k >= 0) t.sous.splice(k, n); }
      else if (y.op === 'oter') { noter_(t, 's'); S.taches = S.taches.filter(z => z !== t); touchees.delete(t); if (derniere === t) derniere = null; }
      else if (y.op === 'mettre') for (const q of y.quoi) { const n = pasDe(q, quand), z = (t.sous || []).find(z => Quand.meme(z.m, n.m)); if (z) z.f = 0; else (t.sous ??= []).push(n); }
      else neuves.push(creer({ mot: y.quoi.length > 1 ? 'acheter' : y.quoi[0], q: null, ...(y.quoi.length > 1 && { sous: y.quoi }) }, m, {}, null, neuves.length)); }
    for (const t of touchees) { t.vif = Date.now(); if (t.sous && !t.sous.length) delete t.sous; else if (t.sous && t.sous[0].d) delete t.sous[0].d; }
    return neuves;
  }
  function cocherDites(l, le = Date.now()) {
    for (const { t, x } of l) {
      if (x) { const s = t.sous; let k = s.indexOf(x); x.f = le; if (!x.d) for (k++; k < s.length && s[k].d; k++) s[k].f = le; else { let m = k; while (m > 0 && s[m].d) m--; let f = m + 1; while (f < s.length && s[f].d) f++; if (s.slice(m + 1, f).every(y => y.f)) s[m].f = le; } if (!s.every(y => y.f)) continue; if (t.r && t.r.but) { t.q = Quand.vue(t).q; t.r = null; } }
      t.fait = le;
    }
  }
  function pret() {
    fleche();
    if (cherche) { const q = mot.value.trim(), n = q ? miennes_().filter(t => trouve(t, q)).length : 0; $('gris').classList.remove('vu'); encours = null; $('dessus').classList.remove('ecrit'); $('ok').classList.remove('vu'); $('micro').classList.remove('cache'); dire('', q ? n ? n + (n > 1 ? ' trouvées' : ' trouvée') : 'rien trouvé' : ''); return; }
    const now = new Date(), v = entendu = entendre(), fin = v ? dejaFait(v) : null, r_ = v && !fin && derniere && !plusRien ? repond(v, derniere, now) : null, plein = v && !fin && !r_ && !plusRien ? viser(v) || rejoint(v) || dansCelle(v) : null, lus = v && !fin && !r_ && !plein ? Quand.couper(v, now) : [], lu_ = lus.length === 1 ? lus[0] : lus.length ? commun(lus) : v && !fin && !plein ? Quand.lire(v, now) : {}; let lu = lu_, r = r_;
    $('dessus').classList.toggle('ecrit', !!v || !!choisies); $('ok').classList.toggle('vu', !!v); $('micro').classList.toggle('cache', !!v); // dès le premier mot dicté, on peut envoyer sans attendre
    $('gris').classList.remove('vu'); if (!v) { choix = {}; disait = {}; }
    // le dernier qui parle a raison : un signe touché, puis « une heure » dit ensuite, c'est une heure
    heure_ = null; const vaut = (o, k) => k === 'rappel' ? 'rappel' in o ? o.al ? o.al.j + o.al.h : o.rappel ? 'oui' : 'non' : undefined : k === 'q' ? o.q && o.q.j + (o.q.h || '') : k === 'tps' ? o.min || o.tps : o[k];
    if (v) { const o = r || lu; for (const k of ['ou', 'tps', 'nrj', 'imp', 'q', 'rappel']) if (k in choix && vaut(o, k) && vaut(o, k) !== dites[k]) { if (k === 'q' && choix.q && choix.q.h && !choix.q.dit && !choix.r && o.q && !o.q.h && !o.q.du && !(r || lu).r) { heure_ = choix.q.h; if (!r) lu = { ...lu, q: { ...o.q, h: heure_ } }; } /* « vendredi à 14 h », puis « plutôt samedi » : samedi à 14 h */ if (k === 'q' && choix.al && choix.q && o.q) { const t = { al: { ...choix.al }, q: o.q }; Quand.decaler(t, choix.q); choix.al = t.al; } delete choix[k]; if (k === 'tps') delete choix.min; if (k === 'rappel') delete choix.al; if (k === 'q') delete choix.r; } disait = {}; for (const k of ['ou', 'tps', 'nrj', 'imp', 'q', 'rappel']) disait[k] = vaut(o, k); }
    if ('q' in choix) { if (r) r = { ...r, q: choix.q, r: null }; else lu = { ...lu, ...('r' in choix ? { q: choix.q, r: choix.r } : Quand.changer(lu, choix.q, now)), sans: 0 }; }
    if ('rappel' in choix) { const { rappel, al } = choix; if (r) r = { ...r, rappel, al }; else lu = { ...lu, rappel, al }; }
    encours = v ? { mot: fin || plein || lus.length > 1 ? '' : r ? derniere.mot : lu.mot, sous: r ? derniere.sous : lu.sous, ...(r ? { ou: derniere.ou, tps: derniere.tps, min: (r.tps ? r : derniere).min, nrj: derniere.nrj, imp: derniere.imp } : {}), ...Object.fromEntries(['ou', 'tps', 'min', 'nrj', 'imp'].filter(k => k in (r || lu)).map(k => [k, (r || lu)[k]])), ...choix, q: r ? 'q' in r ? r.q : derniere.q : lu.q, ...(!r && lu.r && lu.r.but && { but: lu.r.but }) } : null;
    if (encours) { encours.non = { ...(r && derniere.non) }; refuser(encours, r || lu); refuser(encours, choix); } moment();
    const futur = r ? { ...derniere, ...('q' in r ? { q: rejoindre(r, derniere), r: regle(r, derniere) } : {}), ...('rappel' in r ? { rappel: r.rappel } : {}), ...('al' in r ? { al: r.al } : {}), ...('imp' in r ? { imp: r.imp } : {}), ...('ou' in r ? { ou: r.ou } : {}), depuis: +now, fixe: 0 } : { mot: lu.mot || '', q: lu.q, r: lu.r, rappel: lu.rappel, al: lu.al, imp: lu.imp }, x = v ? prochain(futur, now) : null, plus = !!x; if (encours) cloche_(plein || fin ? null : x, plein || fin ? null : futur);
    if (fin && fin.ordres) dire(...direOrdres(fin)); else if (fin) dire(...(fin.faites ? [direFaites(fin.faites), 'fait'] : fin.entre ? ['laquelle ?', fin.entre.join(', ')] : [fin.rien, 'pas dans ta liste']));
    else if (r) dire(choisies ? combien(choisies.size) : derniere.mot, [...('q' in r ? [r.q ? Quand.direPreuve(futur, now) : 'sans date'] : []), ...('imp' in r ? [r.imp ? 'important' : 'pas important'] : []), ...('rappel' in r && !x ? [Quand.attend(futur) ? 'rappel : à quelle heure ?' : r.al ? 'ce moment est déjà passé' : 'sans rappel'] : [])].join(', '), plus, plus && heureDe(r.al, futur.r));
    else if (plein) dire(plein.seule ? 'courses' : plein.t.mot, plein.seule ? plein.t.mot + ', ' + plein.quoi.join(', ') : plein.quoi.length ? '+ ' + direPas(plein.quoi, plein.lu) : 'déjà dedans');
    else {
      const b = [], oter = (l, f) => () => { pas_(); salve = 0; for (const k of l) dites[k] = disait[k]; f(); garderSigne(...l); pret(); frisson(); };
      if (lus.length > 1 || lu.sous) b.push([lus.length > 1 ? lus.length + ' tâches' : lu.sous.length > 1 ? lu.sous.length + ' sous-tâches' : 'courses']);
      if (encours && encours.imp) b.push(['important', FORT, oter(['imp'], () => { choix.imp = false; }), 'pas important']);
      if (lu.q) b.push([Quand.direPreuve(futur, now), '', oter(['q', 'r', ...(lu.rappel && !lu.al ? ['rappel', 'al'] : [])], () => { choix.q = null; choix.r = null; if (lu.rappel && !lu.al) { choix.rappel = false; choix.al = null; } }), 'sans date']); else if (lu.sans) b.push(['sans date']);
      if (plus) b.push([lu.al ? heureDe(lu.al, futur.r) : '', CLOCHE(''), sonnerBas, 'sans rappel']); else if (Quand.attend(futur)) b.push(['rappel : à quelle heure ?', '', sonnerBas, 'choisir l’heure']); else if (lu.al) b.push(['rappel déjà passé']);
      direBas(b);
    }
    if (plusRien) { S.brouillon = entendu; S.reste = { ...choix }; } else delete S.reste;
  }
  // la cloche dit que ça sonnera ; avec le jour et l'heure s'ils ont été choisis à part
  // toucher ce qui est écrit sous la bulle l'enlève
  function direBas(b) {
    const l = $('lu'); l.classList.toggle('vu', !!b.length); l.classList.add('bas'); if (!b.length) { dire('', ''); return; } l.firstChild.hidden = true;
    l.children[1].replaceChildren(...b.map(([m, signe, fait, nom]) => { const x = document.createElement(fait ? 'button' : 'i'); if (signe) x.innerHTML = signe; if (m) { const y = document.createElement('i'); y.textContent = m; x.append(y); } if (fait) { x.type = 'button'; x.setAttribute('aria-label', (m || 'rappel') + ' : ' + nom); x.onclick = e => { e.stopPropagation(); fait(); }; } return x; }));
  }
  $('lu').onmousedown = e => e.preventDefault(); // le clavier reste
  function dire(qui, dit, cloche, quand) {
    $('lu').classList.remove('bas'); const l = $('lu'), oui = !!qui || !!dit || !!cloche; l.classList.toggle('vu', oui); if (!oui) return;
    l.firstChild.textContent = qui; l.firstChild.hidden = !qui; l.children[1].textContent = dit;
    if (cloche) { const c = document.createElement('em'); c.innerHTML = CLOCHE(''); if (!dit && !qui) c.style.marginLeft = 0; l.children[1].append(dit ? ' ' : '', c); if (quand) l.children[1].append(' ' + quand); }
  }
  const visee = (r, t) => !r.r && t.r && t.r.but && r.q ? Quand.changer(t, r.heureSeule ? { ...r.q, j: t.r.but.j } : r.q) : null; // elle revient jusqu'à une date : c'est cette date qu'on change
  const regle = (r, t) => { const v = visee(r, t); return v ? v.r : r.r || (r.heureSeule ? t.r : null); }; // « non, vendredi » : ce vendredi-là, une seule fois
  const rejoindre = (r, t) => visee(r, t) ? visee(r, t).q : r.heureSeule && !r.r && t.q ? { ...r.q, j: t.q.j } : r.q;

  // Le micro. Dans l'appli Claude sur iPhone, une page n'a pas droit au micro : celui du clavier est le seul, on ouvre donc le clavier.
  const Reco = window.SpeechRecognition || window.webkitSpeechRecognition, invite = () => { if (/iP(hone|ad|od)|Android/.test(navigator.userAgent)) mot.placeholder = 'touche le micro du clavier'; mot.focus(); setTimeout(() => { mot.placeholder = nomVu; }, 5000); };
  // l'appli Claude et d'autres applis montrent des pages sans micro : on le reconnaît à l'absence de « Version/ ». Posée sur l'écran d'accueil, l'appli tente sa chance : selon l'iPhone, ça marche ou non, et on retient la réponse pour cette version-là.
  const PHONE = /iP(hone|ad|od)/.test(navigator.userAgent), IOS = (/OS (\d+_\d+)/.exec(navigator.userAgent) || [])[1] || '1', posee = !!navigator.standalone || matchMedia('(display-mode: standalone)').matches, ailleurs = !Reco || PHONE && !/Version\//.test(navigator.userAgent) && !navigator.standalone;
  // Sur l'écran d'accueil d'un iPhone, le système oublie l'autorisation dès que l'appli se ferme, et la redemande. Là, c'est donc le micro du clavier, qui ne demande rien, sauf si la personne choisit l'autre dans les paramètres.
  const auClavier = PHONE && !!navigator.standalone && !!Reco; if (auClavier) delete S.sourd;
  let muet = ailleurs || PHONE && S.sourd === IOS || auClavier && S.voix !== 'appli', nomVu = 'écris ou parle', bloque = false;
  try { navigator.permissions.query({ name: 'microphone' }).then(p => { const v = () => { bloque = p.state === 'denied'; if (p.state === 'granted' && S.micro === 'non') S.micro = 'oui'; if (!$('mesure').hidden) reglages(); }; v(); p.onchange = v; }, () => {}); } catch (e) {}
  const etatVoix = () => auClavier ? S.voix === 'appli' ? 'de l’appli' : 'du clavier' : ailleurs || PHONE && S.sourd === IOS ? 'pas ici' : S.micro === 'oui' && !bloque ? 'oui' : S.micro === 'non' || bloque ? 'refusé' : 'non';
  // où le redonner, quand le téléphone ne pose plus la question
  const COMMENT = () => PHONE ? posee ? ['ferme l’appli et rouvre-la', 'le téléphone te redemandera'] : ['à gauche de l’adresse : réglages du site', 'puis micro : autoriser'] : /Android/.test(navigator.userAgent) ? posee ? ['maintiens l’icône de l’appli : infos', 'puis autorisations : micro'] : ['touche le signe à gauche de l’adresse', 'puis autorisations : micro'] : ['clique à gauche de l’adresse', 'puis micro : autoriser'];
  const accepte = () => { if (S.micro !== 'oui' || S.sourd) { S.micro = 'oui'; delete S.sourd; garder(); } bloque = false; };
  const sansVoix = () => { muet = true; if (auClavier) { delete S.voix; garder(); } else if (PHONE) { S.sourd = IOS; garder(); } };
  /** Une écoute. Le téléphone demande l'autorisation la première fois, et la redemande tant qu'il le permet. fin(r) : 'fini', 'refusé' (la personne vient de dire non), 'bloqué' (il n'a rien demandé), 'sourd' (pas de voix ici), 'lent' (rien n'est venu), 'laissé' (on a retouché le micro tout de suite). */
  let gardee_ = null;
  function ecouter(regler, debut, fin) {
    let r, parti = false, clos = false, mal = ''; const t0 = Date.now(); try { r = PHONE && gardee_ || new Reco(); } catch (_) { fin('sourd'); return null; } if (PHONE) { gardee_ = r; r.voulu = false; r.onresult = r.onspeechstart = null; } // une écoute neuve ferait reposer la question à l'iPhone : on garde la même
    r.lang = 'fr-FR'; r.interimResults = true; r.continuous = !/Android/.test(navigator.userAgent); if (regler) regler(r);
    const va = () => { if (!parti && !clos) { parti = true; accepte(); debut(r); } }, finir = x => { if (clos) return; clos = true; clearTimeout(patience); fin(x); };
    r.onstart = () => { if (!PHONE) va(); else setTimeout(() => { if (!mal) va(); }, 250); }; r.onaudiostart = va; // sur iPhone, il peut dire « parti » juste avant de refuser
    r.onerror = x => { mal = x.error; if (x.error === 'not-allowed') { S.micro = 'non'; garder(); } };
    r.onend = () => finir(mal === 'not-allowed' ? Date.now() - t0 > 700 ? 'refusé' : 'bloqué' : mal === 'service-not-allowed' || mal === 'language-not-supported' || !parti && !r.voulu ? 'sourd' : 'fini');
    // la question du téléphone peut rester affichée longtemps : on attend la réponse. Sans question, quatre secondes suffisent
    const patience = setTimeout(() => { if (parti || clos) return; try { r.abort(); } catch (_) {} finir('lent'); }, S.micro === 'oui' && !PHONE ? 4000 : 20000);
    r.assez = () => { r.voulu = true; try { r.stop(); } catch (_) {} if (!parti) { try { r.abort(); } catch (_) {} finir(Date.now() - t0 > 3000 ? 'lent' : 'laissé'); } };
    r.oublier = () => { clos = true; clearTimeout(patience); };
    try { r.start(); } catch (_) { finir('sourd'); return null; } return r;
  }
  $('micro').onclick = e => {
    e.stopPropagation(); if (ecoute) { ecoute.assez(); return; } if (cherche) fermer(); concerner(); if (muet) return invite();
    let avant = mot.value.trim(), dits = 0, jetes = 0;
    mot.placeholder = 'un instant'; $('micro').classList.add('ecoute');
    const x_ = ecouter(r => {
      r.onspeechstart = () => decompter(false);
      r.reprendre = () => { avant = mot.value.trim(); jetes = dits; }; // la flèche pendant qu'on parle : on oublie ces mots-là, et on écoute la suite
      r.onresult = x => { r.onaudiostart(); const l = Array.from(x.results).map(y => y[0].transcript).join(' ').trim().split(/\s+/); dits = l.length; if (dits <= jetes && jetes) return; mot.value = (avant + ' ' + l.slice(jetes).join(' ')).trim(); mot.oninput(); if (r.continuous) decompter(true); }; // chaque mot remet le compte à zéro
    }, () => { mot.placeholder = 'parle'; }, quoi => {
      ecoute = null; $('micro').classList.remove('ecoute'); mot.placeholder = nomVu; pret(); if (quoi === 'fini') return decompter(true); // le temps de relire, puis ça part
      if (quoi === 'laissé') return; if (quoi === 'lent') { muet = true; return invite(); } if (quoi === 'sourd') { sansVoix(); return invite(); } if (quoi === 'refusé') return dureeGuide('sans micro, écris simplement', 'touche encore le micro : il redemande'); dureeGuide(...COMMENT());
    });
    ecoute = x_;
  };
  // dans les paramètres : demander, ou redemander, sans rien noter
  function essayerVoix() {
    const dire_ = x => { aide_ = x; reglages(); }, sans = () => dire_('ici, l’appli ne peut pas écouter elle-même.' + ' le micro du clavier marche, lui.'); if (ailleurs) return sans();
    if (auClavier) { if (S.voix === 'appli') delete S.voix; else S.voix = 'appli'; muet = S.voix !== 'appli'; garder(); return dire_(muet ? 'le micro de la bulle ouvre le clavier, et tu touches le micro du clavier. l’iphone ne demande jamais rien.' : 'l’appli écoute elle-même, mais l’iphone redemande l’autorisation à chaque ouverture : il ne la retient pas pour une appli de l’écran d’accueil.'); }
    if (etatVoix() === 'oui') return dire_('le micro est autorisé. pour le retirer : ' + COMMENT().join(', ').replace('autoriser', 'refuser').replace(/^ferme.*/, 'dans les réglages du téléphone') + '.');
    muet = false; delete S.sourd; $('voix').lastChild.textContent = '…'; ecouter(null, r => { r.assez(); }, quoi => { if (quoi === 'sourd' || quoi === 'lent') { quoi === 'sourd' ? sansVoix() : muet = true; sans(); } else dire_(quoi === 'fini' ? '' : quoi === 'refusé' ? 'refusé. touche encore pour redemander.' : 'le téléphone ne pose plus la question. ' + COMMENT().join(', ') + '.'); });
  }
  $('voix').onclick = essayerVoix;

  // ---------- la première arrivée ----------
  // Pas de visite guidée, pas de question, pas d'autorisation. On montre au moment où ça sert, une seule fois, et seulement si la personne ne l'a pas déjà trouvé.
  // 1. L'écran vide : la bulle écrit trois phrases qu'on pourrait dire, et l'appli montre ce qu'elle en comprend. Le premier toucher arrête tout.
  const EXEMPLES = [['appeler maman demain à 18 h', 'écris comme tu parles', 'ou touche le micro et dis-le'], ['tondre la pelouse mardi, une heure', 'ce que tu dis se range tout seul', 'le jour dessous, le reste au-dessus'], ['sortir le gâteau, rappelle-moi dans 20 minutes', 'et ça sonne', 'dis « rappelle-moi », et quand'], ['acheter des œufs, du lait, du café', 'plusieurs choses d’un coup', 'elle les sépare toute seule'], ['passer l’aspirateur', 'en gris, ce que l’appli suppose', 'touche si c’est faux']];
  let montre = 0; // le numéro de la démonstration en cours, 0 s'il n'y en a pas
  const attendre = ms => new Promise(r => setTimeout(r, ms));
  function taire() { if (!montre) return; montre = 0; guider(); $('bulle').classList.remove('montre'); $('dessus').classList.remove('montre-aussi'); $('gris').lastChild.textContent = ''; $('gris').scrollLeft = 0; $('gris').classList.remove('vu'); encours = null; moment(); dire('', ''); }
  // Pas de film à l'ouverture : la liste s'explique elle-même. Chaque ligne dit un geste, on le fait, elle s'en va. « passer » les enlève toutes.
  const LECONS = [['noter', 'écris ou dis : appeler maman demain à 18 h'], ['droite', 'glisse-moi à droite : fait'], ['gauche', 'glisse-moi à gauche : supprimé'], ['fleche', 'touche la flèche, en bas : revenir en arrière'], ['ouvrir', 'touche-moi : jour, rappel, durée, lieu…'], ['deplacer', 'maintiens-moi pour me déplacer'], ['trier', 'touche-moi : ce que tu peux faire maintenant']];
  function apprendre_() {
    const n = Date.now(); S.taches = [...LECONS.map(([k, m], i) => ({ mot: m, dit: m, q: null, r: null, le: n - 1000 + i, depuis: n, fait: null, rang: i, tuto: k })), ...miennes_()]; S.vus.tuto = 1; S.vus.arrivee = 1; if (S.plis) delete S.plis.g0;
    tri = null; dates = false; eteindre(); garder(); vue = ''; montrer(); $('liste').scrollTop = 0;
  }
  function arriver() {
    if (montre || !$('apporter').hidden || S.vus.arrivee || S.taches.length || mot.value || document.activeElement === mot) return;
    if (!S.vus.installer && Ecran.propose()) return installer();
    if (!S.vus.liste) return apporter(); // on y revient tant qu'on n'a pas répondu : le temps d'aller faire sa capture, le téléphone a pu refermer l'appli
    if (!S.vus.tuto) apprendre_();
  }
  // un geste fait, n'importe où : sa ligne s'en va, et on n'en reparlera plus
  function su(k) {
    if (!(S.vus.su ??= {})[k]) { S.vus.su[k] = 1; garder(); }
    const t = S.taches.find(x => x.tuto === k && !x.fait), reste_ = S.taches.some(x => x.tuto); if (!t) { if (reste_ && S.taches.every(x => !x.tuto || x.fait)) finir_(); return; }
    if (k !== 'fleche') partie_ = { t, quand: Date.now() }; t.fait = Date.now(); garder(); if (!ouverte) { vue = ''; montrer(); } ranger(); fleche(); if (S.taches.every(x => !x.tuto || x.fait)) finir_();
  }
  const finir_ = () => { clearTimeout(fin_); fin_ = setTimeout(() => { S.taches = S.taches.filter(t => !t.tuto || !t.fait); garder(); vue = ''; montrer(); if (!S.taches.some(t => t.tuto)) annoncer('à toi'); }, 2200); };
  let fin_, lecon_;
  // toucher une ligne du tutoriel montre le geste au lieu de l'ouvrir
  function lecon(t, li) {
    const k = t.tuto; clearTimeout(lecon_); if (k === 'noter') return demontrer(); if (k === 'droite' || k === 'gauche') return bouger(li, k);
    if (k === 'fleche') return dureeGuide('dans la bulle, à gauche', 'elle défait la dernière chose', 'retour'); if (k === 'revenue') return dureeGuide('maintiens la flèche', 'revenir en avant', 'retour');
    if (k === 'deplacer') return dureeGuide('garde le doigt posé dessus', 'puis monte ou descends'); if (k === 'trier') trierAvec();
  }
  // ---------- le tri, la dernière leçon ----------
  // Six tâches d'exemple, avec leur durée, leur lieu et leur énergie écrits dessous : on touche un signe, et on voit lesquelles restent. Elles s'en vont à la fin.
  const EX = [['répondre à un mail', 5, 'travail', 1], ['arroser les plantes', 10, 'maison', 1], ['poster une lettre', 15, 'dehors', 1], ['ranger le placard', 45, 'maison', 2], ['préparer la réunion', 60, 'travail', 3], ['courir', 60, 'dehors', 3]];
  const ICI_ = { maison: 'à la maison', travail: 'au travail', dehors: 'dehors' };
  function trierAvec() {
    const n = Date.now(); tri = { su: {} }; eteindre(); S.taches = [...EX.map(([m, min, ou, nrj], i) => ({ mot: m, dit: m, q: null, r: null, le: n - 2000 + i, depuis: n, fait: null, rang: i, tuto: 'ex', tps: classeDe(min), min, ou, nrj })), ...S.taches.filter(t => t.tuto !== 'ex')];
    garder(); vue = ''; montrer(); $('liste').scrollTop = 0; suite_(700);
  }
  const montre_ = (a, b, signe) => { assez(); guider(a, b); if (signe) $(signe).classList.add('respire'); };
  function suite_(ms) { clearTimeout(lecon_); lecon_ = setTimeout(() => { if (!tri) return; const k = ['temps', 'lieu', 'energie'].find(k => !tri.su[k]); if (!k) return finirTri();
    montre_(...{ temps: ['tu as peu de temps ?', 'touche l’horloge : court'], lieu: ['tu es où ?', 'touche le lieu : maison, travail, dehors'], energie: ['tu es fatigué ?', 'touche l’éclair : énergie basse'] }[k], k); }, ms); }
  // ce qu'il vient de toucher, et ce que ça a donné
  function trie(k) {
    if (k === 'croix') return suite_(500); tri.su[k] = 1; const fini = ['temps', 'lieu', 'energie'].every(x => tri.su[x]), rien = !(S.tps || S.lieu || S.nrj), cache = !$('averti').hidden;
    if (rien) { assez(); return suite_(900); }
    const l = [S.tps && ['', 'ce qui prend 15 min au plus', 'ce qui prend 1 h au plus', 'tout, le long d’abord'][S.tps], S.lieu && 'ce qui se fait ' + ICI_[S.lieu], S.nrj && ['', 'énergie basse', 'énergie moyenne ou basse', 'toute énergie, haute d’abord'][S.nrj]].filter(Boolean);
    if (fini) montre_(l.length > 1 ? 'tout se cumule' : 'il reste ' + l[0], 'touche la croix en haut : tout revient', cache ? 'enlever' : '');
    else if (k === 'temps') montre_('il reste ' + l[0], 'touche la croix en haut : tout revient', cache ? 'enlever' : '');
    else montre_('il reste ' + l.join(', '), 'touche encore pour changer');
    if (!cache) suite_(3600); else if (k !== 'temps' && !fini) suite_(3200);
  }
  function finirTri(tot) {
    if (!tri) return; tri = null; assez(); eteindre(); S.taches = S.taches.filter(t => t.tuto !== 'ex'); garder(); vue = ''; if (!tot) su('trier'); montrer();
  }
  function dureeGuide(a, b, signe, ms = 6500) { guider(a, b); clearTimeout(lecon_); if (signe) $(signe).classList.add('respire'); lecon_ = setTimeout(assez, ms); }
  function assez() { clearTimeout(lecon_); guider(); for (const x of document.querySelectorAll('.respire')) x.classList.remove('respire'); }
  // la ligne bouge un peu d'elle-même, comme sous un doigt
  async function bouger(li, k) {
    const d = k === 'droite', signe = [...li.querySelectorAll(':scope > .geste')][d ? 0 : 1]; if (!signe) return; dureeGuide(d ? 'glisse vers la droite' : 'glisse vers la gauche', d ? 'c’est fait, elle s’en va' : 'elle est supprimée', '', 3200);
    li.classList.add('rend'); li.style.setProperty('--x', (d ? 72 : -72) + 'px'); signe.style.transition = 'opacity .3s'; signe.style.opacity = 1; await attendre(1400); if (pose) return; li.style.setProperty('--x', '0px'); signe.style.opacity = 0; await attendre(400); signe.style.transition = '';
  }

  // ---------- au bon moment ----------
  // Ce qu'on n'a pas encore fait, dit une seule fois, quand ça peut servir. Jamais pendant le tutoriel, jamais deux dans la même heure.
  const CONSEILS = [
    ['dire', () => miennes_().length > 2, 'tu peux tout dire d’un coup', '« demain 18 h », « une heure », « à la maison »'],
    ['droite', () => miennes_().some(t => !t.fait)],
    ['horloge', () => miennes_().filter(t => !t.fait && (t.tps || supposer(t).tps)).length > 4, 'peu de temps devant toi ?', 'touche l’horloge : court, moyen, long', 'temps'],
    ['lieu', () => miennes_().filter(t => !t.fait && (t.ou || supposer(t).ou)).length > 3, 'tu es où ?', 'touche le lieu : la liste s’y adapte', 'lieu'],
    ['energie', () => miennes_().filter(t => !t.fait && (t.nrj || supposer(t).nrj)).length > 6, 'fatigué ?', 'touche l’éclair : énergie basse', 'energie'],
    ['deplacer', () => { const n = new Date(), c = {}; for (const t of miennes_()) if (!t.fait) { const k = leGroupe(t, n); c[k] = (c[k] || 0) + 1; } return Object.values(c).some(x => x > 3); }, 'l’ordre ne te va pas ?', 'maintiens une tâche, puis déplace-la'],
    ['bouton', () => !!RACCOURCI && !sansIphone() && !S.vus.recu && miennes_().length + (S.parties || []).length > 9, 'noter sans ouvrir l’appli ?', 'dans les paramètres : bouton to do', 'regler'],
    ['dates', () => datees().length > 2, 'ce qui a un jour, dans l’ordre', 'touche le calendrier, en haut à gauche', 'dates'],
    ['plier', () => $('liste').scrollHeight > $('liste').clientHeight + 40 && $('liste').querySelectorAll('.jourtitre').length > 1, 'la liste est longue ?', 'touche un titre pour replier son groupe'],
    ['choisir', () => miennes_().filter(t => !t.fait).length > 6, 'plusieurs d’un coup ?', 'maintiens une tâche, puis touche les autres']];
  const TOUT_DE_SUITE = { revient: ['', 'finie pour de bon : glisse à gauche'], fleche: ['supprimée par erreur ?', 'touche la flèche : elle revient', 'retour'], gris: ['l’appli a réglé ça toute seule', 'touche pour changer'], etapes: ['maintiens une sous-tâche', 'déplace-la, ou décale-la à droite'] };
  const dejaSu = k => (S.vus.su || {})[k] || (S.vus.dits || {})[k] || k === 'deplacer' && S.vus.tenir || k === 'droite' && S.vus.gestes;
  let quand_c;
  function conseiller(k, dit) { if ((k === 'fleche' ? (S.vus.dits || {}).fleche : dejaSu(k)) || S.taches.some(t => t.tuto)) return; (S.vus.dits ??= {})[k] = 1; garder(); const [a_, b, x] = TOUT_DE_SUITE[k], a = dit || a_; setTimeout(() => { if (k === 'fleche' || dit ? !ouverte : ouverte) dureeGuide(a, b, x, 7000); }, 500); }
  function bientot() { clearTimeout(quand_c); quand_c = setTimeout(suggerer, 5000); }
  function suggerer() {
    if (S.taches.some(t => t.tuto) || Date.now() - (S.vus.conseil || 0) < 36e5) return; const c = CONSEILS.find(([k, si]) => !dejaSu(k) && si()); if (!c) return;
    if (ouverte || cherche || dates || choisies || montre || pose || tenue || ecoute || mot.value.trim() || document.activeElement === mot || document.hidden || S.tps || S.lieu || S.nrj || $('guide').classList.contains('vu') || !['mesure', 'fiche', 'volee', 'cadran', 'apporter', 'installer', 'alerte'].every(x => $(x).hidden)) return bientot();
    const [k, , a, b, x] = c; (S.vus.dits ??= {})[k] = 1; S.vus.conseil = Date.now(); garder(); clearTimeout(quand_c);
    if (k !== 'droite') return dureeGuide(a, b, x); const li = $('liste').querySelector('li:not(.fait, .jourtitre)'); if (li) bouger(li, 'droite').then(() => { if (li.isConnected && !pose && !ouverte) bouger(li, 'gauche'); });
  }
  // un toucher, et l'explication s'efface
  document.addEventListener('touchstart', e => { if (!montre && !tri && $('guide').classList.contains('vu') && !(ouverte && ouverte.li.contains(e.target))) setTimeout(() => { if (!ouverte) assez(); }, 900); }, { passive: true, capture: true });

  // la démonstration : la bulle écrit quatre phrases qu'on pourrait dire, et l'appli montre ce qu'elle en comprend
  async function demontrer() {
    if (montre) return; if (mot.value) { mot.value = S.brouillon = ''; pret(); } const revoir = true;
    const moi = montre = Date.now(), g = $('gris').lastChild, la = () => montre === moi && !document.hidden; await attendre(700); if (!la()) return montre === moi && taire();
    $('gris').firstChild.textContent = ''; $('bulle').classList.add('montre'); $('dessus').classList.add('montre-aussi');
    for (let tour = 0; tour < (revoir ? 1 : 2); tour++) for (const [x, haut_, bas_] of EXEMPLES) {
      guider(haut_, bas_); const n = new Date(); let vu_ = '', reste_ = x;
      const lire = v => { const l = Quand.couper(v, n), lu = l[0] || {}, f = { mot: lu.mot, q: lu.q, r: lu.r, rappel: lu.rappel, al: lu.al }; reste_ = lu.sous ? v : lu.mot; encours = { mot: lu.mot, sous: lu.sous, ou: lu.ou, tps: lu.tps, min: lu.min, nrj: lu.nrj, imp: lu.imp, q: lu.q }; const k = JSON.stringify(encours); if (k === vu_) return; vu_ = k; moment(); cloche_(prochain(f, n), f); direBas([lu.imp && ['important', FORT], lu.sous && [lu.sous.length + ' sous-tâches'], lu.q && [Quand.direPreuve(f, n)], prochain(f, n) && [lu.al ? heureDe(lu.al, f.r) : '', CLOCHE('')]].filter(Boolean)); };
      if (calme) { g.textContent = x; lire(x); } else for (let k = 1; k <= x.length; k++) { g.textContent = x.slice(0, k); $('gris').scrollLeft = 1e4; if (k === x.length || x[k] === ' ' && !/ (?:une?|des|du|à)$/.test(x.slice(0, k))) lire(x.slice(0, k)); await attendre(x[k - 1] === ' ' ? 80 : 52); if (!la()) return montre === moi && taire(); }
      // puis, comme en vrai : ce qui est compris quitte la bulle
      await attendre(1100); if (!la()) return montre === moi && taire(); g.textContent = reste_; $('gris').scrollLeft = 0; if (!calme) for (const y of $('lu').querySelectorAll('span>*')) y.animate(DESCEND, DESCEND_);
      await attendre(2600); if (!la()) return montre === moi && taire();
      encours = {}; moment(); dire('', ''); if (!calme) for (let k = reste_.length; k >= 0; k -= 2) { g.textContent = reste_.slice(0, k); await attendre(14); if (!la()) return montre === moi && taire(); }
      g.textContent = ''; await attendre(380); if (!la()) return montre === moi && taire();
    }
    taire();
  }
  // ---------- sur l'écran d'accueil ----------
  // Tout premier écran, sur un téléphone, tant que l'appli s'ouvre dans un navigateur. Sur iPhone l'icône a sa propre mémoire : mieux vaut commencer dedans.
  const signe = d => '<svg viewBox="0 0 24 24" aria-hidden="true">' + d + '</svg>', MENU = '<svg class="menu" viewBox="0 0 24 24" aria-label="à trois traits"><path d="M4 7h16M4 12h16M4 17h9"/></svg>', POINTS = '<svg class="menu" viewBox="0 0 24 24" aria-label="à trois points"><path d="M12 5.5v.01M12 12v.01M12 18.5v.01"/></svg>';
  const S_PART = signe('<path d="M12 14.5V3.4M8.2 7L12 3.2 15.8 7M7.4 10.2H5.6v10.2h12.8V10.2h-1.8"/>'), S_PLUS = signe('<rect x="4" y="4" width="16" height="16" rx="4.4"/><path d="M12 8.4v7.2M8.4 12h7.2"/>'), S_OUI = signe('<path d="M5 12.6l4.6 4.6L19.2 7"/>'), S_MENU = signe('<path d="M12 5.5v.01M12 12v.01M12 18.5v.01"/>');
  function installer() {
    taire(); fermer(); const a = $('installer'), gestes = (...l) => '<ol>' + l.map(([i, t, d]) => '<li>' + i + '<div><p>' + t + '</p><small>' + d + '</small></div></li>').join('') + '</ol>', c = Ecran.cas();
    $('comment').innerHTML = c === 'ailleurs' ? gestes([S_PART, 'copier l’adresse', 'avec le bouton juste en dessous'], [S_PLUS, 'ouvre ' + (Ecran.iphone ? 'Safari' : 'Chrome'), 'colle l’adresse et suis les étapes'])
      : c === 'fait' ? gestes([S_OUI, 'c’est ajouté', 'ouvre-la maintenant par son icône'])
      : c === 'bouton' ? '' : c === 'menu' ? gestes([S_MENU, 'le menu du navigateur', 'les trois points ' + POINTS + ' en haut à droite'], [S_PLUS, 'ajouter à l’écran d’accueil', 'puis ouvre-la par son icône'])
      : gestes([S_PART, 'partager', c === 'safari' ? 'en bas de l’écran, ou dans le menu ' + MENU + ' à gauche de l’adresse' : 'à côté de l’adresse'], [S_PLUS, 'sur l’écran d’accueil', 'un peu plus bas dans la liste'], [S_OUI, 'ajouter', 'puis ouvre-la par son icône']);
    const g = $('ajouter'); g.hidden = c !== 'bouton' && c !== 'ailleurs'; g.textContent = c === 'ailleurs' ? 'copier l’adresse' : 'ajouter';
    g.onclick = async () => { if (c === 'ailleurs') g.textContent = await Dehors.copier(location.origin + location.pathname) === 'copié' ? 'copiée' : location.host + location.pathname; else { await Ecran.ajouter(); installer(); } };
    a.hidden = false;
  }
  Ecran.change = () => { if (!$('installer').hidden) installer(); };
  $('ici').onclick = () => { $('installer').hidden = true; S.vus.installer = 1; garder(); arriver(); };

  // ---------- l'introduction ----------
  const guider = (a = '', b = '') => { const g = $('guide'); if (!a && !g.firstChild.textContent) return; g.classList.toggle('vu', !!a); if (a) { g.firstChild.textContent = a; g.lastChild.textContent = b; if (!calme) g.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'ease-out' }); } };

  // 2. Une phrase courte sous la bulle, quelques secondes, puis plus jamais
  let souffle;
  function souffler(cle, dit, fois = 1, ms = 4200) {
    if ((S.vus[cle] || 0) >= fois || mot.value.trim()) return false; S.vus[cle] = (S.vus[cle] || 0) + 1; garder();
    clearTimeout(souffle); $('lu').classList.add('souffle'); dire('', dit); souffle = setTimeout(() => { if (!mot.value.trim()) dire('', ''); $('lu').classList.remove('souffle'); }, ms); return true;
  }
  // une réponse courte à ce qu'on vient de faire
  function annoncer(dit, ms = 3600) { clearTimeout(souffle); $('lu').classList.add('souffle'); dire('', dit); souffle = setTimeout(() => { $('lu').classList.remove('souffle'); if (mot.value.trim() && !cherche) pret(); else dire('', ''); }, ms); }

  // ---------- dehors ----------
  // ---------- sonner, même appli fermée ----------
  // Le téléphone garde les textes, le serveur ne reçoit que les heures. On demande l'autorisation une seule fois, au premier rappel, quand elle a un sens.
  function aVenir() {
    const n = new Date(), l = [];
    for (const t of S.taches) {
      if (t.fait && !t.r) continue; if (!t.fait && t.encore > +n) l.push({ at: t.encore, t });
      const x = JSON.parse(JSON.stringify(t)); if (x.fait) { Quand.renouveler(x, new Date(Math.max(+n, x.fait) + JOUR)); if (x.fait) continue; } /* cochée aujourd'hui, elle sonnera demain */ // ce qui revient : les prochaines fois aussi, même si l'appli reste fermée
      for (let k = 0, v = n; k < (t.r ? 40 : 1) && l.length < 250; k++) { const d_ = Quand.rappel(x, v), d = d_ && +d_ > +v ? d_ : null; if (d && +d - n < 60 * JOUR) l.push({ at: +d, t }); if (!t.r || !x.q) break; const j = new Date(x.q.j + 'T12:00'); x.fait = Math.max(+j, +v); Quand.renouveler(x, new Date(x.fait + JOUR)); if (x.fait) break; v = d ? new Date(Math.max(+v, +d)) : v; if (+new Date(x.q.j + 'T12:00') - n > 60 * JOUR) break; }
    }
    for (const t of S.taches) if (!t.fait && !t.tuto && t.sous) for (const x of t.sous) if (!x.f) { const v = comme_(x, t), d = Quand.rappel(v, n); if (x.encore > +n) l.push({ at: x.encore, t, x }); if (d && +d > +n && +d - n < 60 * JOUR) l.push({ at: +d, t, x }); }
    return l.sort((a, b) => a.at - b.at).slice(0, 250).map(({ at, t, x }) => x ? { at, le: lePas(x, t), titre: x.m, corps: t.mot } : ({ at, le: t.le, titre: t.mot, corps: restes(t) || (t.ou ? Quand.direOu(t.ou) : '') }));
  }
  // de quoi répondre « fait : … » quand l'appli est fermée : ce qui reste, sans plus
  let attendL; const listeAuBouton = () => { clearTimeout(attendL); attendL = 0; if (!Reveil.ouvrable) return; Reveil.liste(S.taches.filter(t => !t.fait && !t.tuto).map(t => ({ le: t.le, mot: t.mot, ...(t.q && { q: { j: t.q.j } }), ...(t.r && { r: 1 }), ...(t.sous && { sous: t.sous.map(x => ({ m: x.m, f: x.f ? 1 : 0, le: lePas(x, t) })) }) }))); };
  document.addEventListener('visibilitychange', () => { if (document.hidden && attendL) listeAuBouton(); });
  let attend; const confier = () => { clearTimeout(attendL); attendL = setTimeout(listeAuBouton, 400); if (!Reveil.possible || !S.notifs) return; clearTimeout(attend); attend = setTimeout(() => Reveil.confier(aVenir()), 1200); };
  async function autoriser(voulu) {
    if (!Reveil.possible || S.notifs && Reveil.permis() || !voulu && (S.vus.notifs || Reveil.refuse())) return; S.vus.notifs = 1;
    S.notifs = await Reveil.demander(); garder(); if (S.notifs) annoncer('ça sonnera, même appli fermée'); else if (voulu) annoncer(Reveil.refuse() ? 'à autoriser dans les réglages' : 'pas possible ici'); if (!$('mesure').hidden) reglages();
  }
  // ce qui arrive : jamais à la place de ce qui est là, toujours en plus, et ça s'annule
  function accueillir(l, quoi, su) {
    if (su) { S.appris = { ...su, ...S.appris }; garder(); }
    const la = new Set(S.taches.map(t => t.le + t.mot)), neuves = l.filter(t => !la.has(t.le + t.mot)); if (!neuves.length) { annoncer(l.length ? 'tout y était déjà' : 'rien à reprendre'); return; }
    const pris = new Set(S.taches.map(t => t.le)); neuves.forEach(t => { while (pris.has(t.le)) t.le++; pris.add(t.le); });
    neuves.forEach(menue); S.taches.unshift(...neuves); S.vus.arrivee = 1; eteindre(); garder(); vue = ''; montrer(neuves[0]); agi(quoi || (neuves.length > 1 ? neuves.length + ' tâches reprises' : 'une tâche reprise'));
  }
  function recevoir(s) { const t = Dehors.recu(s); if (!t) return false; taire(); accueillir([t], 'reçu'); return true; }


  { const x = S.reste; mot.value = S.brouillon || ''; pret(); if (x && mot.value) { choix = x; plusRien = true; pret(); } }
  mot.addEventListener('paste', e => { if (cherche) return; const x = e.clipboardData.getData('text/plain'); if (recevoir(x)) { e.preventDefault(); return; } if (/"app":"to do (?:now|here)"/.test(x)) { const l = Dehors.relire(x); if (l) { e.preventDefault(); accueillir(l, '', Dehors.savoir(x)); return; } } if (!/\n\s*\S/.test(x.trim())) return; e.preventDefault(); const l = x.split(/\n+/).map(y => y.replace(/^[\s•\-–*☐☑✓\[\]]+/, '').trim()).filter(Boolean), tete = l.length > 1 && /:$/.test(l[0]), nues = tete ? l.slice(1) : l;
    if (!nues.every(y => { const c = Quand.courses(y, new Date()); return c && c.items.length === 1 && !c.titre; }) && !(tete && !/\n\s*\n/.test(x.trim()) && !Quand.verbe(nues[0]))) { mot.value = S.brouillon = ''; pret(); return apporter(x); }
    document.execCommand('insertText', false, tete ? l[0] + ' ' + nues.join(', ') : l.join(', ')); });
  mot.onfocus = () => { guider(); taire(); finirTri(true); assez(); S.vus.arrivee = 1; if (ouverte) concerner(); };
  // une note est ouverte : ce qu'on écrit ou dit dans la bulle la concerne (« ça prend 15 min », « vendredi »). Elle reste ouverte et se corrige sous les yeux.
  function concerner() { if (!ouverte) return; ouverte.poser(); derniere = ouverte.t; const li = ouverte.li; setTimeout(() => amener(li), 60); pret(); }
  $('bulle').addEventListener('pointerdown', taire, true); $('moment').addEventListener('pointerdown', taire, true);
  mot.oninput = () => { taire(); frapper(); clearTimeout(souffle); $('lu').classList.remove('souffle'); if (jetee) oublier(); if (!cherche) S.brouillon = mot.value; pret(); garder(); if (cherche) montrer(); guetter(); };
  mot.addEventListener('beforeinput', e => { dictee = !!e.data && e.data.length > 1 || e.inputType === 'insertDictationResult'; });
  // Ça part tout seul : le ✓ au-dessus du clavier, ou six secondes de silence après avoir dicté. « annuler » rend la phrase à la bulle.
  function taire_() { const r = ecoute; r.oublier(); r.onresult = r.onspeechstart = null; r.onend = () => { ecoute = null; $('micro').classList.remove('ecoute'); mot.placeholder = nomVu; pret(); }; try { r.abort(); } catch (_) {} r.onend(); r.onend = null; }
  function envoyer() {
    decompter(false); const dit = mot.value; if (!dit.trim() || cherche) return; if (ecoute) taire_(); $('bulle').onsubmit({ preventDefault() {} });
  }
  $('ok').onclick = e => { if (ecoute) { e.preventDefault(); envoyer(); } };
  let compte; const decompter = oui => { clearTimeout(compte); $('ok').classList.remove('compte'); if (!oui || cherche || !mot.value.trim()) return; if (/(?:^|[\s'’])(?:de|du|des|la|le|les|l|d|un|une|a|à|au|aux|et|ou|pour|avec|chez|dans|sur|avant|après|vers|en|mon|ma|mes|que|qui|puis|ensuite|sans|entre|euh)['’]?$|[,:;]$/i.test(mot.value.trim())) return; // six secondes de silence : trois pour réfléchir, où rien ne bouge, puis trois où le compte se voit
    compte = setTimeout(() => { void $('ok').offsetWidth; $('ok').classList.add('compte'); compte = setTimeout(envoyer, 3000); }, 3000); };
  let touche = 0, voulu = 0, frappe = 0, suite = 0; const flou = mot.blur.bind(mot); mot.blur = () => { voulu = Date.now(); flou(); };
  for (const x of ['touchstart', 'pointerdown', 'mousedown']) document.addEventListener(x, () => { touche = Date.now(); decompter(false); }, { capture: true, passive: true });
  // le clavier se ferme sans qu'on ait touché la page : c'est le ✓. Si l'appli passe derrière une autre, ce n'en est pas un.
  mot.addEventListener('blur', e => { const n = Date.now(); if (e.relatedTarget || !mot.value.trim() || cherche || ecoute || n - touche < 700 || n - voulu < 300) return; setTimeout(() => { if (!document.hidden && document.activeElement !== mot && Date.now() - touche > 300) envoyer(); }, 380); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) decompter(false); });
  // dicté au clavier : des mots arrivent sans qu'aucune touche ne soit frappée
  mot.addEventListener('keydown', () => { frappe = Date.now(); suite = 0; decompter(false); });
  mot.addEventListener('input', e => { if (!/^insert/.test(e.inputType || '') || /Paste|Drop/.test(e.inputType) || Date.now() - frappe < 400) { suite = 0; decompter(false); return; } suite++; decompter(suite > 1 || / \S+ /.test(' ' + (e.data || '').trim() + ' ')); });
  $('bulle').onsubmit = e => {
    decompter(false);
    e.preventDefault(); clearTimeout(descente); mot.blur(); if (!cherche) pret(); const nue = mot.value.trim(), dite = descendue && !attache ? descendue.v + nue.slice(descendue.vis.length) : entendu || nue; // noté : le clavier s'en va, la liste se voit
    const m = (cherche ? nue : entendu).replace(/\s+/g, ' ');
    if (!m || cherche) return;
    const fin = dejaFait(m); if (fin && fin.ordres) {
      const [nom, quoi] = direOrdres(fin), dit = (nom ? nom + ' : ' : '') + quoi; if (!fin.ordres.length) { refusee = m; $('micro').classList.add('cache'); annoncer(fin.entre ? quoi : 'pas trouvé. renvoie pour la noter', 5000); return; }
      refusee = ''; const l = obeir(fin, m); derniere = null; mot.value = S.brouillon = ''; pret(); garder(); vue = ''; if (ouverte && S.taches.includes(ouverte.t)) ouverte.relire(); else { if (ouverte) fermer(); montrer(l[0]); } ranger(); frisson(); agi(dit); if (S.taches.some(t => t.sous && t.sous.some(x => !x.f && prochain(comme_(x, t), new Date())))) autoriser(); return;
    }
    if (fin) {
      if (!fin.faites) { refusee = m; $('micro').classList.add('cache'); annoncer(fin.entre ? 'laquelle ? ' + fin.entre.join(', ') : 'pas dans ta liste. renvoie pour la noter', 5000); return; }
      refusee = ''; if (ouverte) fermer(); const quoi = direFaites(fin.faites); cocherDites(fin.faites); derniere = null; mot.value = S.brouillon = ''; pret(); garder(); vue = ''; montrer(); ranger(); frisson(); agi(toutFait(fin.faites.length, quoi)); return;
    }
    refusee = '';
    // « demain » tout seul, ou « non, vendredi » : on corrige ce qu'on vient de noter
    const suivi = plusRien, qui = derniere, r = qui && !suivi && !qui.fait && S.taches.includes(qui) ? repond(m, qui, new Date()) : null;
    if (r) {
      const doigt = { ...choix }, un = qui => {
      const avant = qui.q; if ('q' in r) { const g_ = r.q && regle(r, qui), q_ = r.q && rejoindre(r, qui); qui.r = g_ || null; if (r.q) qui.q = q_; else { qui.q = null; qui.sans = 1; } }
      if (r.tps) { qui.tps = r.tps; qui.min = r.min; } if (r.nrj) qui.nrj = r.nrj; if ('ou' in r) { qui.ou = r.ou; } if ('imp' in r) qui.imp = r.imp; if ('rappel' in r) qui.rappel = r.rappel; if (r.al) qui.al = r.al; else if (r.q) Quand.decaler(qui, avant); if ('q' in r || 'rappel' in r) qui.depuis = Date.now(); delete qui.fixe; if (prochain(qui, new Date())) { frisson(); if ('q' in r || 'rappel' in r) autoriser(); }
      refuser(qui, r, true); if (Object.keys(doigt).length) { Object.assign(qui, doigt); if ('rappel' in doigt) { if (!qui.al) delete qui.al; qui.depuis = Date.now(); if (prochain(qui, new Date())) autoriser(); } refuser(qui, doigt); if ('q' in doigt) { qui.r = null; Quand.decaler(qui, avant); } }
      };
      if (choisies) { mot.value = S.brouillon = ''; surToutes(p => (p ? 'choisies : ' : '') + m.toLowerCase(), un); return; }
      un(qui);
      mot.value = S.brouillon = ''; pret(); garder(); const att = Quand.attend(qui); if (ouverte) { ouverte.relire(); if (att) demanderHeure(qui); return; } if (!qui.q) dates = false; placer(qui); if (att) demanderHeure(qui); return;
    }
    delaisser(); const vise = !suivi && (viser(m) || rejoint(m) || dansCelle(m));
    if (vise) { // dans la liste d'une tâche qui existe déjà
      const { t, quoi, seule, nu, c } = vise, l = [], avant = { mot: t.mot, sous: t.sous };
      const pris = (t.sous || []).filter(y => y.f && quoi.some(x => Quand.meme(y.m, pasDe(x).m))); pris.forEach(y => { y.f = 0; }); // déjà prise la dernière fois : elle se décoche
      l.push(...quoi.filter(x => !pris.some(y => Quand.meme(y.m, x))).map(x => vise.lu ? { ...pasDe(x), ...vise.lu } : pasDe(x)));
      t.sous = [...(t.sous || []), ...(seule ? [{ m: t.mot, f: 0 }] : []), ...l]; if (seule) t.mot = 'courses'; t.vif = Date.now(); derniere = t;
      if (nu) {
        mot.value = S.brouillon = ''; pret(); garder(); vue = ''; placer(t); if (!quoi.length) return;
        revenirSur(seule ? 'courses' : 'dans ' + t.mot, t, () => { pris.forEach(y => { y.f = 1; }); if (seule) { t.mot = avant.mot; delete t.sous; } else t.sous = t.sous.filter(x => !l.includes(x)); if (t.sous && !t.sous.length) delete t.sous; const lu = c.items.length > 1 ? { ...c.lu, mot: 'courses', sous: c.items } : c.lu; derniere = creer(lu, m, {}, null, 0); derniere.le = Date.now() - 1e6; }, 'séparer'); return;
      }
      mot.value = S.brouillon = ''; pret(); garder(); vue = ''; if (ouverte && ouverte.t === t) ouverte.relire(); else { fermer(); placer(t); } agi('ajouté'); if (l.some(x => prochain(comme_(x, t), new Date()))) { frisson(); autoriser(); }
      if (vise.nomme) revenirSur('dans ' + t.mot, t, () => { pris.forEach(y => { y.f = 1; }); t.sous = t.sous.filter(x => !l.includes(x)); if (!t.sous.length) delete t.sous; const n = new Date(), k_ = Quand.couper(m, n); k_.forEach((lu, k) => { derniere = creer(lu.mot ? lu : { mot: m, q: null }, m, {}, null, k); }); garder(); vue = ''; montrer(derniere); }, 'séparer'); return;
    }
    // « important », « demain » tout seuls, sans rien à compléter : il manque la tâche, la phrase attend
    { const x = Quand.couper(m, new Date()); if (x.length === 1 && (!x[0].mot || x[0].seul && x[0].q) && !(x[0].sous || []).length) { annoncer('dis aussi ce qu’il y a à faire', 4000); mot.focus(); return; } }
    fermer(); // autre chose : une nouvelle tâche
    const lus = Quand.couper(m, new Date()), doigt = { ...choix }, vu = null, faites = lus.map((lu, k) => creer(lu, dite, k && suivi ? {} : doigt, vu, k)); // ce qui est descendu vaut pour la première
    const t = faites[faites.length - 1]; if (dates && !faites.every(x => x.q)) dates = false; mot.value = S.brouillon = ''; pret(); garder(); derniere = t; const cachee = !dates && faites.find(trop); placer(cachee || t);
    agi((lus.length > 1 ? lus.length + ' tâches notées' : 'noté') + (cachee ? ', dans les cachées' : ''), dite); su('noter'); if (lus.some(x => x.q || x.tps || x.ou || x.nrj)) su('dire');
    if (IPHONE && S.taches.filter(t => !t.tuto).length > 1 && souffler('ecran', 'à garder : partager, « sur l’écran d’accueil »', 1, 6000)); else if (faites.some(x => prochain(x, new Date()))) { if (!Reveil.possible) souffler('cloche', 'sonne si l’appli est ouverte'); else autoriser(); } { const x = faites.filter(Quand.attend); if (x.length === 1) demanderHeure(x[0]); }
    // coupé à tort : un mot remet la phrase en une seule tâche
    if (lus.length > 1 || lus[0].sous && lus[0].sous.length > 1) revenirSur(lus.length > 1 ? lus.length + ' tâches' : lus[0].sous.length + ' sous-tâches', t, () => { S.taches = S.taches.filter(x => !faites.includes(x)); derniere = creer(Quand.lire(m, new Date()), m, doigt, vu, 0); }, 'regrouper');
  };
  const demanderHeure = t => { const li = [...$('liste').children].find(x => x.dataset.le == t.le); if (li) li.choisirHeure(); };
  function creer(lu, m, doigt, vu, k) {
    const t = { mot: Mots.bas(lu.mot), dit: m, q: lu.q, r: lu.r || null, le: Date.now() + k, fait: null }; if (lu.sous) t.sous = lu.sous.map((x, k) => ({ ...pasDe(x), ...(lu.d && lu.d[k] ? { d: 1 } : {}) }));
    S.taches.splice(k, 0, t); if ('rappel' in lu) t.rappel = lu.rappel; if (lu.al) t.al = lu.al; t.depuis = t.le; if (prochain(t, new Date())) { frisson(); }
    if (lu.imp) { t.imp = true; }
    if (lu.tps || lu.nrj) { t.tps = lu.tps || 0; t.nrj = lu.nrj || 0; if (lu.min) t.min = lu.min; }
    if (lu.ou) { t.ou = lu.ou; }
    refuser(t, lu, true); if (Object.keys(doigt).length) { Object.assign(t, doigt); if (!t.al) delete t.al; refuser(t, doigt); if ('q' in doigt) { if ('r' in doigt) { t.q = doigt.q; t.r = doigt.r || null; } else { t.q = lu.q; Object.assign(t, Quand.changer(t, doigt.q)); } if (!t.q) t.sans = 1; } } // désigné au doigt : c'est lui qui a raison
   
    if (lu.sans) t.sans = 1; 
    return t;
  }

  // au centre, trois conditions : le temps, le lieu, l'énergie. En écrivant s'ajoutent le jour, à gauche, et le rappel, à droite. Un toucher passe au cran suivant, puis à rien. Toucher le nom ouvre les paramètres.
  $('nom').onclick = e => { e.stopPropagation(); delaisser(); mesurer(); };
  $('regler').onclick = e => { e.stopPropagation(); if (ouverte) return fermer(); mesurer(); };
  const haut = $('moment');
  haut.onclick = e => {
    const x = e.target.closest('button'); if (!x || ouverte && !encours) return;
    e.stopPropagation(); if (x.id === 'date') { if (encours || choisies) jourDuBas(); return; } if (x.id === 'sonner') return sonnerBas();
    if (encours) { // on écrit : le toucher désigne la tâche en cours, le clavier reste ouvert
      const g = supposer(encours), k = { lieu: 'ou', temps: 'tps', energie: 'nrj', fort: 'imp' }[x.id]; if (!k) return;
      pas_(); salve = 0; dites[k] = disait[k];
      if (k === 'tps') choix.min = 0; const non = !encours[k] && g[k]; choix[k] = apres_(k, encours[k], g[k]); garderSigne(k, ...(k === 'tps' ? ['min'] : [])); if (non) annoncer(NIET[k], 2000);
      pret(); monte(x.lastChild); return;
    }
    if (choisies) { // un signe vaut pour toutes celles qu'on a choisies
      const c = communes(), k = { lieu: 'ou', temps: 'tps', energie: 'nrj', fort: 'imp' }[x.id]; if (!k) return;
      const v = k === 'ou' ? suivant(c.ou) : k === 'imp' ? !c.imp : ((c[k] || 0) + 1) % 4, nom = k === 'ou' ? v || 'sans lieu' : k === 'imp' ? v ? 'important' : 'pas important' : (k === 'tps' ? Quand.MOT_T : Quand.MOT_N)[v] || (k === 'tps' ? 'sans durée' : 'sans énergie');
      surToutes(p => (p ? 'choisies : ' : '') + nom, t => { t[k] = v; if (k === 'tps') delete t.min; if (k === 'imp') delete t.rang; refuser(t, { [k]: v }); }); monte($(x.id).lastChild); return;
    }
    // rien à regarder encore : le signe dit à quoi il sert
    const quoi = { temps: 'dis le temps que ça prend', lieu: 'dis où ça se fait : à la maison', energie: 'dis si c’est fatigant, ou facile' }[x.id]; if (!quoi) return;
    if (!x.classList.contains('pret') && !x.classList.contains('choisi')) { annoncer(quoi); return; }
    clearTimeout(souffle); dire('', ''); $('lu').classList.remove('souffle');
    dates = false; if (x.id === 'lieu') { S.lieu = suivant(S.lieu); } else if (x.id === 'temps') { S.tps = ((S.tps || 0) + 1) % 4; } else { S.nrj = ((S.nrj || 0) + 1) % 4; }
    retrier(); garder(); $('liste').scrollTop = 0; vue = ''; montrer(); monte(x.lastChild); su({ temps: 'horloge' }[x.id] || x.id); if (tri) return trie(x.id);
    if (depli) annoncer('aucune ne correspond, voici les autres'); else if (x.id === 'temps' && S.tps) annoncer(['', '15 min au plus', '1 h au plus', 'tout, le long d’abord'][S.tps], 2200);
  };
  // le jour, en écrivant ou pour toutes celles qu'on a choisies
  function jourDuBas() {
    if (encours) { const q = encours.but || encours.q; reglerQuand({ j: q && (q.du || q.j), h: q && !q.dit ? q.h : '', dit: q && q.dit, sans: q && 'sans date', fini: (j, h) => { pas_(); salve = 0; const x = { q }; poserJour(x, j, h); dites.q = disait.q; if ('r' in choix) Object.assign(choix, Quand.changer({ q: choix.q, r: choix.r }, x.q)); else choix.q = x.q; garderSigne("q", "r"); pret(); }, retour: () => mot.focus() }); return; }
    const l = lesChoisies(), q = communes().q, h = l.every(t => t.q && !t.q.dit && t.q.h === l[0].q.h) ? l[0].q.h : '';
    reglerQuand({ j: q && (q.du || q.j), h, sans: l.some(t => t.q) && 'sans date', fini: (j, h) => surToutes(p => (p ? 'choisies : ' : '') + (j ? Quand.direJour({ q: { j, h: h || null } }, new Date()) : 'sans date'), t => poserJour(t, j, h)) });
  }
  haut.onmousedown = e => { if (encours) e.preventDefault(); }; // sans ça, toucher un signe refermerait le clavier
  function mesurer() { fermer(); reglages(); $('ecran').hidden = !IPHONE; $('vide').firstChild.textContent = 'effacer toutes mes tâches'; sur = false; mot.blur(); $('mesure').hidden = false; $('mesure').scrollTop = 0; }
  let sur = false;
  $('notifs').onclick = async () => { if (!Reveil.possible) return; if (S.notifs && Reveil.permis()) { S.notifs = false; garder(); await Reveil.taire(); reglages(); } else await autoriser(true); };
  // ---------- le bouton « noter » : une phrase dite à l'écran verrouillé, et elle est dans la liste
  const sansIphone = () => !Reveil.iphone || !Reveil.ouvrable || !Reveil.possible;
  // le raccourci tout fait, à ajouter d'un toucher ; il demande l'adresse, déjà copiée
  const RACCOURCI = 'https://www.icloud.com/shortcuts/ac4522b7fdec4f2aad775a0e0b6f952e', monAdresse = { a: '' }; let recue = '', guet;
  const direRecu = () => { const p = $('volrecu'); p.textContent = recue ? 'reçu : ' + recue : S.vus.recu ? 'ça marche' : 'rien reçu pour l’instant'; p.classList.toggle('oui', !!(recue || S.vus.recu)); };
  function fermerBouton() { clearInterval(guet); $('volee').hidden = true; }
  $('auvol').onclick = async () => {
    let a = await Reveil.bouton(); if (!a) { $('auvol').lastChild.textContent = 'un instant'; try { a = await Reveil.creerBouton(); listeAuBouton(); } catch (e) { reglages(); $('pourquoi').textContent = 'il faut internet pour créer le bouton. recommence dans un moment.'; return; } }
    monAdresse.a = a; recue = ''; $('volauto').hidden = !!(S.notifs && Reveil.permis()); $('volnotif').hidden = false; $('voletat').hidden = true; $('volajout').hidden = !RACCOURCI; $('volajout').href = RACCOURCI || '#'; $('volcopie').lastChild.textContent = ''; direRecu(); $('volee').hidden = false; $('volee').scrollTop = 0; reglages(); clearInterval(guet); guet = setInterval(() => { if (!document.hidden) relever(); }, 4000);
  };
  $('fermerv').onclick = fermerBouton;
  // on dit d'abord à quoi elles servent, l'iPhone ne pose sa question qu'ensuite. Sans elles, tout est noté quand même, mais rien ne répond.
  $('volnotif').onclick = async () => { await autoriser(true); const p = $('voletat'), oui = !!(S.notifs && Reveil.permis()); p.textContent = oui ? 'autorisées' : Reveil.refuse() ? 'refusées : à changer dans les réglages de l’iphone' : 'pas possible pour l’instant'; p.classList.toggle('oui', oui); p.hidden = false; $('volnotif').hidden = oui || Reveil.refuse(); if (oui) relever(); };
  $('volajout').onclick = () => { Dehors.copier(monAdresse.a); }; // copiée dans le même toucher, puis le lien s'ouvre
  $('volcopie').onclick = async () => { const a = await Reveil.bouton(); $('volcopie').lastChild.textContent = a && await Dehors.copier(a) === 'copié' ? 'copiée' : 'pas possible ici'; };
  $('volote').onclick = async () => { try { await Reveil.oterBouton(); delete S.vus.recu; garder(); fermerBouton(); } catch (e) { fermerBouton(); $('pourquoi').textContent = 'il faut internet pour l’enlever.'; return; } reglages(); };
  // une phrase arrivée se range comme si on venait de l'envoyer, au jour où elle a été dite : « demain », dit hier, c'est aujourd'hui
  function rangerPhrase({ at, texte }) {
    const m = texte.replace(/\s+/g, ' ').trim(); if (!m) return []; const quand = new Date(Math.min(at, Date.now())), avant = derniere;
    const o = S.taches.some(t => t.tuto && !t.fait) ? null : Quand.ordres(m, S.taches.filter(t => !t.fait && !t.tuto)); if (o && !o.vague) { if (!o.ordres.length) return []; const [nom, quoi_] = direOrdres(o); return [...obeir(o, m, quand), { ordre: (nom ? nom + ' : ' : '') + quoi_ }]; }
    const fin = S.taches.some(t => t.tuto && !t.fait) ? null : Quand.fini(m, S.taches.filter(t => !t.fait && !t.tuto)); if (fin) { if (fin.faites) { cocherDites(fin.faites, +quand); return fin.faites.map(f => ({ fait: direFaites([f]) })); } return []; }
    derniere = null; const v = viser(m) || rejoint(m) || !S.taches.some(t => t.tuto && !t.fait) && Quand.dansTache(m, S.taches, quand); derniere = avant;
    if (v) { const { t, quoi } = v; for (const x of quoi) { const y = (t.sous || []).find(y => Quand.meme(y.m, x)); if (y) y.f = 0; else (t.sous ??= []).push(v.lu ? { ...pasDe(x, quand), ...v.lu } : pasDe(x, quand)); } t.vif = Date.now(); return [t]; }
    let lus = Quand.couper(m, quand); if (lus.some(x => !x.mot)) lus = [{ mot: m, q: null }]; // mal entendu : on garde la phrase telle quelle
    return lus.map((lu, k) => { quandDit = quand; const t = creer(lu, m, {}, null, k); quandDit = null; t.depuis = +quand; if (S.taches.some(x => x !== t && x.le === t.le)) t.le += 1 + S.taches.length; return t; });
  }
  let releve = false; async function relever() {
    if (releve || sansIphone()) return; releve = true;
    try {
      const l = await Reveil.arrivees(); S.prises ??= []; const neuves = l.filter(x => !S.prises.includes(x.id)); if (neuves.length) {
        const dites_ = neuves.flatMap(x => { const avant = S.taches.length; try { return rangerPhrase(x); } catch (e) { quandDit = null; if (S.taches.length > avant) return S.taches.slice(avant); derniere = null; return [creer({ mot: x.texte, q: null }, x.texte, {}, null, 0)]; } }), // quoi qu'il arrive, ce qui a été dit est dans la liste
          faites = dites_.filter(t => t.le), cochees = dites_.filter(t => t.fait && !t.le), dictes = dites_.filter(t => t.ordre); S.prises = [...S.prises, ...neuves.map(x => x.id)].slice(-200); S.vus.arrivee = S.vus.recu = 1; recue = neuves[neuves.length - 1].texte; if (!$('volee').hidden) { direRecu(); frisson(); } eteindre(); garder(); vue = ''; if (!ouverte && !cherche) montrer(faites[0]); passer(); if (faites.length || cochees.length || dictes.length) agi([dictes.map(x => x.ordre).join('. '), faites.length > 1 ? faites.length + ' tâches notées au vol' : faites.length ? 'notée au vol' : '', cochees.length ? toutFait(cochees.length, cochees.map(x => x.fait).join(', ')) : ''].filter(Boolean).join('. ')); veiller(); }
      if (l.length) await Reveil.prises(l.map(x => x.id));
    } catch (e) {} releve = false;
  }
  if (navigator.serviceWorker) navigator.serviceWorker.addEventListener('message', e => { if (e.data === 'noter' && !document.hidden) relever(); });
  // une nouvelle version est prête : on la prend quand rien n'est en cours
  if (navigator.serviceWorker && navigator.serviceWorker.controller) { let neuve = false, guet_; const prendre = () => { if (!neuve || ouverte || ecoute || choisies || cherche || montre || tenue || pose || mot.value.trim() || S.taches.some(t => t.tuto) || !['mesure', 'fiche', 'volee', 'cadran', 'apporter', 'installer', 'alerte'].every(x => !$(x) || $(x).hidden)) return; neuve = false; clearInterval(guet_); location.reload(); };
    navigator.serviceWorker.addEventListener('controllerchange', () => { neuve = true; prendre(); clearInterval(guet_); guet_ = setInterval(prendre, 3000); }); }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) relever(); }); addEventListener('online', () => relever());
  $('poserici').onclick = () => { $('mesure').hidden = true; installer(); };
  $('revoir').onclick = () => { $('fiche').hidden = false; $('fiche').scrollTop = 0; };
  $('fermerf').onclick = () => { $('fiche').hidden = true; };
  $('refaire').onclick = () => { $('fiche').hidden = $('mesure').hidden = true; if (mot.value) { mot.value = S.brouillon = ''; pret(); } apprendre_(); };
  // ---------- une liste d'ailleurs ----------
  let lues = [], deTexte = false;
  const demander = (a, b) => { $('etat').firstChild.textContent = a; $('etat').lastChild.textContent = b; };
  function montrerImage(f) { const v = $('vue'); if (v.src) URL.revokeObjectURL(v.src); if (f) v.src = URL.createObjectURL(f); else v.removeAttribute('src'); $('modele').hidden = !!f; v.hidden = $('feuille').lastChild.hidden = !f; $('source').classList.toggle('lit', !!f); }
  function apporter(texte) {
    taire(); fermer(); guider(); mot.blur(); $('mesure').hidden = true; montrerImage(); deTexte = !!texte;
    demander('tu as déjà une liste ailleurs ?', 'fais-en une capture d’écran ou une photo, on la recopie pour toi'); $('laisser').textContent = S.taches.length ? 'fermer' : 'non, commencer'; $('source').hidden = false; $('tri').hidden = true; $('apporter').hidden = false;
    if (texte) verifier(texte); else Quand.preparer().catch(() => {}); // le lecteur se charge pendant qu'on choisit l'image
  }
  function quitter() { $('apporter').hidden = true; Quand.ranger(); }
  function verifier(texte) {
    const n = new Date(), l = Quand.lireListe(texte, n, S.taches); montrerImage();
    if (!l.length) { deTexte = false; demander('je n’arrive pas à la lire', 'prends une image plus nette, la liste bien droite'); return; }
    // dans l'ordre où elles seront ; ce qui est déjà fait, ou déjà là, à la fin et décoché
    lues = Quand.trier(l.map((x, k) => ({ q: null, r: null, ...x.lu, le: +n + k, depuis: +n, fait: null, x: { ...x, oui: !x.fait && !x.double } })), n).sort((a, b) => b.x.oui - a.x.oui);
    const place = t => t.x.oui + '.' + Quand.groupe(t, n), g = lues.map(place), compte = () => { const k = lues.filter(t => t.x.oui).length; $('garde').textContent = k ? 'garder ' + k : 'garder'; $('garde').disabled = !k; };
    $('source').hidden = true; $('tri').hidden = false;
    $('tri').firstChild.replaceChildren(...lues.map((t, i) => {
      const { x } = t, li = document.createElement('li'), b = document.createElement('button'), m = document.createElement('span'), e = document.createElement('em'), d = document.createElement('small'); b.type = 'button'; b.setAttribute('role', 'checkbox'); b.innerHTML = '<svg viewBox="0 0 25 25" aria-hidden="true"><circle cx="12.5" cy="12.5" r="11"/></svg>';
      m.textContent = Mots.bas(x.lu.mot); (x.lu.sous || []).forEach((y, k) => { const z = document.createElement('span'); z.textContent = Mots.bas(y); if (x.lu.d && x.lu.d[k]) z.className = 'bas_'; e.append(z); });
      // ce que l'appli a lu en blanc, ce qu'elle suppose en gris. Toucher un gris l'enlève, comme dans la bulle. Une fois gardé, c'est réglé
      const dit = () => {
        const g = supposer(x.lu), l = [[x.fait && !x.oui ? 'déjà fait' : x.double && !x.oui ? 'déjà dans ta liste' : x.dans && x.oui ? 'complète la tienne' : ''], [x.lu.q ? Quand.direPreuve(t, n) : ''], [Quand.direTemps(x.lu) || Quand.direTemps(g), 'tps'], [x.lu.ou || g.ou, 'ou'], [Quand.MOT_N[x.lu.nrj || g.nrj || 0], 'nrj'], [(x.lu.imp || g.imp) && 'important', 'imp']];
        // les trois signes restent là, même vides : un toucher passe au cran suivant, comme au-dessus de la bulle
        d.replaceChildren(...l.filter(([y, k]) => y || k && k !== 'imp' || k && x.touche && x.touche.has(k)).map(([y, k]) => {
          const z = document.createElement('i'); z.innerHTML = { tps: HORLOGE, ou: REPERE, nrj: ECLAIR }[k] || ''; z.append(y || (k === 'imp' ? 'important' : '')); if (!k) return z;
          z.className = x.lu[k] ? 'signe' : y ? 'signe devine' : 'signe vide'; z.setAttribute('role', 'button'); z.setAttribute('aria-label', { tps: 'temps', ou: 'lieu', nrj: 'énergie', imp: 'important' }[k] + ' : ' + (y || 'non précisé'));
          z.onclick = c => { c.stopPropagation(); if (!x.oui) { x.oui = true; compte(); } x.lu[k] = apres_(k, x.lu[k], g[k]); if (k === 'tps') delete x.lu.min; if (!x.lu[k]) (x.lu.non ??= {})[k] = 1; else if (x.lu.non) delete x.lu.non[k]; (x.touche ??= new Set()).add(k); frisson(); dit(); }; return z; })); li.classList.toggle('non', !x.oui); b.setAttribute('aria-checked', x.oui); };
      li.classList.toggle('saut', i > 0 && g[i] !== g[i - 1]); const w = document.createElement('div'); w.append(m, d, e); b.append(w); b.onclick = () => { x.oui = !x.oui; dit(); compte(); }; dit(); li.append(b);
      if (!calme && i < 14) li.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 380, delay: i * 55, fill: 'backwards', easing: 'ease-out' }); return li;
    })); $('tri').firstChild.scrollTop = 0; compte();
  }
  $('garde').onclick = () => {
    const l = lues.map(t => t.x).filter(x => x.oui); if (!l.length) return; quitter(); S.vus.arrivee = S.vus.liste = 1;
    const la = l.map((x, k) => { const v = x.dans && S.taches.find(y => y.le === x.dans && !y.fait); if (v) { const a = { sous: v.sous.map(y => y.m), d: v.sous.map(y => y.d || 0) }, reste = [...v.sous], l = Quand.reunir(a, x.lu); v.sous = l.map((m, k) => { const p = a.d && a.d[k] ? 1 : 0, i = reste.findIndex(y => y.m === m && (y.d || 0) === p); return i < 0 ? { m: Mots.bas(m), f: 0, ...(p ? { d: 1 } : {}) } : reste.splice(i, 1)[0]; }); return v; } const t = creer(x.lu, x.dit, {}, null, k); if (x.lu.non) t.non = { ...x.lu.non }; if (x.touche) choisi_.set(t, new Set(x.touche)); return t; }); garder(); vue = ''; montrer(); $('liste').scrollTop = 0; derniere = null;
    agi(la.length + (la.length > 1 ? ' ajoutées' : ' ajoutée')); if (la.some(t => prochain(t, new Date()))) autoriser(); if (!S.vus.tuto) apprendre_();
  };
  $('jeter').onclick = () => { if (deTexte) quitter(); else apporter(); };
  $('laisser').onclick = () => { quitter(); S.vus.liste = 1; if (!S.taches.length) S.vus.arrivee = 0; garder(); if (!S.taches.length) { arriver(); } };
  // Le trait descend en une seconde et l'image défile avec lui. Lue plus vite, il finit sa passe ; plus lentement, il repart.
  function balayer(f) {
    let k = -1, vues = 0, fini = false, clos = false, partie, ou = 0; const v = $('vue'), trait = $('feuille').lastChild, PASSE = 1150;
    return new Promise(oui => {
      const suite_ = () => { vues = 0; k++; montrerImage(f[k]); partie = 0; }; suite_();
      const pas = n => {
        if (clos || $('apporter').hidden) return oui(); if (!partie) partie = n; const x = (n - partie) / PASSE, p = Math.min(1, x), e = p < .5 ? 2 * p * p : 1 - (2 - 2 * p) ** 2 / 2;
        trait.style.top = e * 100 + '%'; v.style.objectPosition = '50% ' + e * 100 + '%'; trait.style.opacity = Math.min(1, x * 8, Math.max(0, (1.12 - x) * 8));
        if (x >= 1.12) { vues++; if (k < f.length - 1 && (fini || ou > k)) suite_(); else if (fini && k === f.length - 1) return oui(); else partie = n; }
        requestAnimationFrame(pas);
      }; requestAnimationFrame(pas); balayer.lue = p => { ou = Math.floor(p * f.length); }; balayer.fin = () => { fini = true; }; balayer.stop = () => { clos = true; };
    });
  }
  $('photos').onchange = async () => {
    const f = [...$('photos').files]; if (!f.length || $('source').classList.contains('lit')) return; demander('je lis', 'l’image reste dans ton téléphone'); const passe = balayer(f);
    try { const t = await Quand.lireImages(f, p => balayer.lue(p)); balayer.fin(); await passe; if (!$('apporter').hidden) verifier(t); } catch (e) { balayer.stop(); await passe; montrerImage(); demander('je n’ai pas pu la lire', 'vérifie ta connexion, puis recommence'); } $('photos').value = '';
  };
  $('autre').onclick = () => apporter();
  $('sauver').onclick = async () => { const n = new Date(), x = await Dehors.fichier('to do now ' + Quand.iso(n) + '.json', Dehors.sauver((S.taches).filter(t => !t.tuto), S.appris), 'application/json'); if (x === 'enregistré' || x === 'copié') { S.sauve = +n; garder(); } if (x) $('sauver').lastChild.textContent = { enregistré: 'fait', copié: 'copié, colle-le dans une note', refusé: 'pas possible ici' }[x]; };
  $('reprendre').onclick = () => $('fichier').click();
  $('fichier').onchange = async () => { const f = $('fichier').files[0]; if (!f) return; const x = await f.text(), l = Dehors.relire(x); $('fichier').value = ''; $('mesure').hidden = true; l ? accueillir(l, '', Dehors.savoir(x)) : annoncer('ce n’est pas une sauvegarde'); };
  function reglages() {
    $('auvol').hidden = sansIphone(); if (!$('auvol').hidden) Reveil.bouton().then(a => { $('auvol').lastChild.textContent = a ? 'oui' : 'non'; });
    $('vibre').lastChild.textContent = S.vibre ? 'oui' : 'non'; $('poserici').hidden = !Ecran.propose(); $('notifs').lastChild.textContent = !Reveil.possible ? 'pas ici' : S.notifs && Reveil.permis() ? 'oui' : 'non'; $('pourquoi').textContent = !Reveil.possible ? Reveil.iphone ? 'pour être prévenu appli fermée, ajoute l’appli à l’écran d’accueil et ouvre-la de là.' : 'ce navigateur ne permet pas d’être prévenu appli fermée.' : ''; const k = S.sauve ? Math.floor((Date.now() - S.sauve) / JOUR) : -1; $('sauver').lastChild.textContent = k < 0 ? 'jamais' : k ? 'il y a ' + k + ' j' : 'aujourd’hui';
    const v = etatVoix(); $('voix').lastChild.textContent = v;
    if (aide_) $('pourquoi').textContent = aide_;
    const f = [...miennes_().filter(t => t.fait).map(t => ({ k: 'f', le: t.fait, t })), ...(S.parties || []).filter(p => p.k === 'f' && !S.taches.some(t => t.le === p.t.le && t.fait))], s_ = (S.parties || []).filter(p => p.k === 's');
    partis('vf', 'faites', f); partis('vs', 'supprimees', s_); $('gardees').hidden = $('faites').hidden && $('supprimees').hidden; $('vider').textContent = 'vider'; $('vider').hidden = !(S.parties || []).length;
  }
  const quandParti = le => { const d = new Date(le), k = Math.round((Quand.auj(new Date()) - Quand.auj(d)) / JOUR); return k <= 0 ? d.getHours() + ' h ' + String(d.getMinutes()).padStart(2, '0') : k === 1 ? 'hier' : d.toLocaleDateString('fr-FR', k < 7 ? { weekday: 'long' } : { day: 'numeric', month: 'long' }); };
  function partis(b, d, l) {
    $(b).lastChild.textContent = l.length || 'rien'; $(b).disabled = !l.length; if (!l.length) $(d).hidden = true; $(b).setAttribute('aria-expanded', !$(d).hidden);
    $(d).replaceChildren(...[...l].sort((x, y) => y.le - x.le).map(p => { const li = document.createElement('button'), s = document.createElement('span'), m = document.createElement('em'); li.type = 'button'; s.textContent = nommer(p.t); m.textContent = quandParti(p.le); li.append(s, m); li.onclick = () => { if (li.disabled) return; li.disabled = true; m.textContent = remettre_(p) ? 'remise dans la liste' : 'déjà dans la liste'; li.classList.add('remise'); frisson(); clearTimeout(relu_); relu_ = setTimeout(reglages, 1100); }; return li; }));
  }
  let relu_, aide_ = ''; const remises_ = new Map(); // d'où elle revenait, si la flèche l'y renvoie
  // une tâche revient telle qu'elle était, sans sa date si elle est passée ; la flèche peut la renvoyer
  function remettre_(p) {
    const la = S.taches.find(t => t.le === p.t.le), n = new Date(), j = Quand.iso(Quand.auj(n)); if (la && !la.fait) return false; remises_.set(p.t.le, p.k);
    if (S.parties) S.parties = S.parties.filter(x => x !== p && !(x.k === p.k && x.t.le === p.t.le));
    const t = la || copie(p.t); t.fait = null; t.depuis = +n; delete t.sonne; delete t.encore; if (!la) { if (!t.r && t.q && t.q.j < j) { t.eu = t.q.j; t.q = null; delete t.rang; delete t.fixe; } if (!t.r && t.al && t.al.j < j) { delete t.al; delete t.rappel; } if (t.r) Quand.renouveler(t, n); S.taches.push(t); }
    garder(); vue = ''; montrer(); agi('remise'); return true;
  }
  for (const [b, d] of [['vf', 'faites'], ['vs', 'supprimees']]) $(b).onclick = () => { $(d).hidden = !$(d).hidden; reglages(); };
  $('vider').onclick = () => { if ($('vider').textContent === 'vider') { $('vider').textContent = 'toucher encore pour tout oublier'; return; } S.parties = []; garder(); reglages(); };
  $('miennes').onclick = () => { const d = $('donnees'); d.hidden = !d.hidden; $('miennes').lastChild.textContent = d.hidden ? 'voir' : 'cacher'; $('miennes').setAttribute('aria-expanded', !d.hidden); };
  $('vibre').onclick = () => { S.vibre = !S.vibre; garder(); reglages(); frisson(); };
  $('fermer').onclick = () => { $('mesure').hidden = true; };
  $('vide').onclick = () => {
    if (!sur) { sur = true; $('vide').firstChild.textContent = 'toucher encore pour tout effacer'; return; }
    const { vus, matin, vibre, notifs } = S; S = { ...neuf(), vus, matin, vibre, notifs }; garder(); oublier(); mot.value = ''; derniere = null; pret(); montrer(); $('mesure').hidden = true;
  };

  const vv = window.visualViewport;
  // L'iPhone pousse la page vers le haut quand le clavier s'ouvre, et ne la redescend pas toujours. L'appli se cale donc exactement sur ce qui se voit : du haut de l'écran au clavier.
  const tape = () => { const x = document.activeElement; return !!x && (x.isContentEditable || x.tagName === 'TEXTAREA' || x.tagName === 'INPUT' && x.type === 'text'); };
  // la note entière si elle tient, et de toute façon la ligne qu'on écrit
  const cadrer = x => { if (!ouverte) return; amener(ouverte.li); if (x !== mot && ouverte.li.contains(x)) amener(x.closest('.etape') || x); };
  const dedans = () => { const avant = $('appli').classList.contains('dedans'), oui = $('appli').classList.toggle('dedans', !!ouverte && matchMedia('(pointer: coarse)').matches && ouverte.li.contains(document.activeElement) && (document.activeElement.isContentEditable || document.activeElement.type === 'text')); if (oui && !avant) setTimeout(() => cadrer(document.activeElement), 30); };
  function caler() {
    dedans();
    if (!vv || vv.scale > 1.01) return; const A = $('appli').style, haut = Math.max(0, vv.offsetTop), ferme = !tape();
    if (ferme && (haut || scrollY)) scrollTo(0, 0);
    const y = haut ? haut + 'px' : ''; A.top = y; $('bord').style.top = y; A.bottom = ferme ? haut ? -haut + 'px' : '' : 'auto'; A.height = ferme ? '' : vv.height + 'px';
    const x = document.activeElement; if (!ferme && ouverte && (x === mot || ouverte.li.contains(x))) cadrer(x);
  }
  document.addEventListener('focusin', dedans); document.addEventListener('focusout', () => setTimeout(dedans, 60));
  if (vv) {
    vv.addEventListener('resize', caler); vv.addEventListener('scroll', caler); addEventListener('scroll', caler);
    document.addEventListener('focusin', caler); document.addEventListener('focusout', () => { for (const t of [0, 120, 450]) setTimeout(caler, t); });
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { passer(); montrer(); arriver(); } });
  // un petit frisson dans la main quand la chose envoyée sera rappelée (selon le téléphone)
  // Sur iPhone, la vibration passe par un interrupteur caché que la page touche elle-même. Ce toucher-là n'en est pas un : sans ça, il refermait la note ouverte en plein geste.
  addEventListener('click', e => { if (e.target.closest && e.target.closest('#frisson')) e.stopImmediatePropagation(); }, true);
  function frisson() { if (!S.vibre) return; try { if (navigator.vibrate) navigator.vibrate(18); else { const la = document.activeElement === mot; $('frisson').click(); if (la && document.activeElement !== mot) mot.focus(); } } catch (e) {} }

  // La page ne peut sonner que si elle est ouverte à ce moment-là.
  let audio; addEventListener('pointerdown', () => { try { audio ??= new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } catch (e) {} });
  function sonner() {
    if (!audio || audio.state !== 'running') return;
    [[659, 0], [880, .16]].forEach(([f, t]) => { const o = audio.createOscillator(), g = audio.createGain(), n = audio.currentTime + t; o.frequency.value = f; g.gain.setValueAtTime(0, n); g.gain.linearRampToValueAtTime(.16, n + .02); g.gain.exponentialRampToValueAtTime(.0001, n + .9); o.connect(g).connect(audio.destination); o.start(n); o.stop(n + 1); });
  }
  const file = [];
  function veiller() {
    const now = new Date();
    for (const t of S.taches) if (t.encore && t.encore <= +now) { delete t.encore; garder(); if (!t.fait) file.push([t, now]); }
    for (const t of S.taches) { const d = Quand.rappel(t, now); if (!d || +d > +now || t.sonne >= +d) continue; t.sonne = +d; garder(); if (now - d < 12 * 36e5) file.push([t, d]); }
    for (const t of S.taches) if (!t.fait && !t.tuto && t.sous) for (const x of t.sous) if (!x.f) { if (x.encore && x.encore <= +now) { delete x.encore; garder(); file.push([t, now, x]); } const d = Quand.rappel(comme_(x, t), now); if (d && +d <= +now && !(x.sonne >= +d)) { x.sonne = +d; garder(); if (now - d < 12 * 36e5) file.push([t, d, x]); } }
    if (file.length && $('alerte').hidden) alerter();
  }
  function alerter() {
    const a = $('alerte'), x = file.shift(); if (!x) { a.hidden = true; return; }
    const [t, d, pas_x] = x, p = a.querySelectorAll('p'), [fait, tard, vu] = a.querySelectorAll('button'), now = new Date();
    p[0].textContent = nommer(t); p[1].textContent = (t.ou ? Quand.direOu(t.ou) + ', ' : '') + (t.q ? Quand.direTout(t, now) : 'sans date') + (now - d > 6e5 ? ', rappel de ' + d.getHours() + ' h' + (d.getMinutes() ? ' ' + String(d.getMinutes()).padStart(2, '0') : '') : '');
    if (pas_x) { p[0].textContent = pas_x.m; p[1].textContent = t.mot; }
    a.hidden = false; sonner(); frisson();
    fait.onclick = () => { alerter(); fermer(); if (pas_x) { cocherDites([{ t, x: pas_x }]); garder(); vue = ''; montrer(); ranger(); agi('fait : ' + pas_x.m); return; } const m = [...$('liste').children].find(x => x.dataset.le == t.le); if (m) m.faire(); else { t.fait = Date.now(); garder(); vue = ''; montrer(); } }; vu.onclick = () => alerter();
    tard.onclick = () => { (pas_x || t).encore = Date.now() + 36e5; garder(); alerter(); };
  }
  setInterval(() => { if (!document.hidden) veiller(); }, 5000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) veiller(); });
  setInterval(() => { if (!document.hidden) { passer(); montrer(); } }, 6e4); // « demain » devient « aujourd'hui » tout seul
  if (S.taches.some(t => t.tuto === 'ex')) { S.taches = S.taches.filter(t => t.tuto !== 'ex'); eteindre(); }
  passer(); montrer(); veiller(); addEventListener('online', confier);
  const venu = () => { if (/#recu=/.test(location.hash)) { const h = location.hash; history.replaceState(null, '', location.pathname + location.search); recevoir(h); } }; addEventListener('hashchange', venu); venu();
  arriver(); relever();
}
if ('serviceWorker' in navigator) navigator.serviceWorker.register('hors-ligne.js', { updateViaCache: 'none' }).then(r => { let vu = Date.now(); document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - vu > 6e5) { vu = Date.now(); r.update().catch(() => {}); } }); }).catch(() => {}); // l'appli s'ouvre aussi sans réseau
