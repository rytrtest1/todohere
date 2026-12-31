/* Une phrase, plusieurs choses.
   « acheter des œufs, du lait, du café »            une tâche, « acheter », et sa liste
   « faire les courses : œufs, lait »                une tâche, « faire les courses », et sa liste
   « appeler maman, sortir les poubelles ce soir »   deux tâches
   Dans le doute, rien n'est coupé : une tâche entière se corrige mieux qu'une phrase en morceaux. */
(() => {
  const Q = Quand;
  const sans = s => Array.from(s, c => { const b = c.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); return b.length === c.length ? b : c; }).join('');
  const net = s => s.replace(/\s+/g, ' ').replace(/^[\s,;:.\-–•*+]+|[\s,;:\-–+]+$/g, '').trim();
  // les noms qui finissent comme un verbe
  const NOMS = new Set('diner dejeuner gouter souper atelier chantier papier courrier panier cahier evier tablier clavier escalier calendrier oreiller collier laser danger berger boulanger plombier menuisier infirmier pompier cuisinier quartier hier fer mer cher fier premier dernier sanglier jardinier policier banquier caissier loyer foyer noyer super hiver enfer ver joker poker scooter leger dossier fichier saladier pommier cerisier rosier olivier fraisier hamster poster-it chantier metier entier particulier leader dealer flyer burger soir noir cuir plaisir loisir souvenir avenir desir elixir tir'.split(' '));
  const RE = new Set('prendre reprendre apprendre rendre vendre descendre attendre repondre perdre mettre remettre promettre faire refaire defaire lire relire ecrire reecrire inscrire dire cuire conduire construire traduire reduire boire croire peindre repeindre eteindre joindre rejoindre coudre recoudre resoudre suivre poursuivre battre abattre connaitre rompre tordre fondre tondre etendre tendre detendre suspendre surprendre comprendre permettre transmettre convaincre conclure extraire produire introduire detruire voir revoir prevoir recevoir savoir avoir etre'.split(' '));
  const verbe = s => { const m = /^(?:s'|se |me |m'|re)?(?:s')?([a-z]{2,})(?![\w'-])/.exec(sans(s)); if (!m) return null; const v = m[1], plein = /^([a-z]{2,})/.exec(sans(s))[1]; return RE.has(v) || RE.has(plein) || /(?:er|ir)$/.test(v) && !NOMS.has(v) && !NOMS.has(plein) && v.length > 3 ? m[0].trim() : null; };
  const mots = s => s.split(/\s+/).filter(Boolean).length;
  const ACHAT = /^(?:r?acheter|prendre|reprendre|commander|ramener|rapporter|trouver|chercher|recuperer|apporter|emporter|preparer|imprimer|laver|ranger|nettoyer)$/;
  const DEB = /^(?:des|du|de la|de l'|de|d'|les?|la|l'|un|une|deux|trois|quatre|cinq|six|mon|ma|mes|son|sa|ses|nos|notre|\d)/;
  const CONTENU = /(?<![\w-])(?:courses?|commissions?|liste|sacs?|valises?|bagages?|menage|papiers|demarches|affaires|pique-nique|gateau|repas|apero|voyage|demenagement|anniversaire|maison|devoirs|dossier|trousse|pharmacie|marche|supermarche)$/;
  const PAS_ITEM = /^(?:c'est|ce |ca |il |elle |on |je |j'|tu |qui |que |qu'|parce|car |si |mais |pour |avec |sans |chez |a |au |aux |en |dans |sur |avant |apres |vers |donc |sinon |puis |ou |celui|celle|ceux|voir |cf |ne |pas |plus |tres |trop |bien |demander si)/;
  const PHRASE = /(?<![\wà-ÿ-])(?:est|sont|fait|font|a|ont|va|vont|veut|doit|peut|attend|marche|arrive|vient|refait|fuit|manque|c'est|j'ai|il|elle)(?![\wà-ÿ-])/; // « la chaudière fait un bruit » : une remarque, pas un morceau de liste
  const item = s => { const n = sans(s); return !!s && !PHRASE.test(s.toLowerCase()) && !PAS_ITEM.test(n) && !verbe(s) && mots(s) <= 6 && !/[?!]$/.test(n) && !/^\d+ ?(?:euros?|€|balles|km|min|h|heures?|fois|%)(?![a-z])/.test(n); };
  const decoupe = s => s.split(/\s*(?:,(?!\d)|;|\n|•|\s\+\s)\s*/).map(x => net(x).replace(/^(?:(?:et )?puis|ensuite|et aussi|et) /i, '')).filter(Boolean);
  const etDernier = l => { const k = l.length - 1, m = /^(.+?)\s+et\s+(.+)$/i.exec(l[k] || ''); return m ? [...l.slice(0, k), net(m[1]), net(m[2])] : l; };
  // un morceau qui ne dit qu'un moment, un lieu, une importance… précise la tâche, il n'en est pas une
  const precise = (s, now) => { const lu = Q.lire(s, now); return !!(lu.q && lu.seul || lu.seulOu || lu.seulImp || lu.seulCran || lu.seulRappel || lu.sans && !lu.mot) || /^(?:rappelle-moi|rappel(?: .+)?|sans date|important|urgent)$/.test(sans(s)); };

  function enListe(titre, items, attr, now) {
    const l = items.map(net).filter(Boolean); if (l.length < 2) return null;
    const lu = { ...Q.lire([titre, ...attr].join(', '), now) };
    // un jour ou un lieu dit avec un des morceaux (« …, du café demain ») vaut pour toute la liste
    l.forEach((x, k) => { if (verbe(x) && l.some((y, i) => i !== k && verbe(y))) return; const d = Q.lire(x, now); if (!lu.q && d.q && d.mot && !d.seul) { lu.q = d.q; if (d.r) lu.r = d.r; l[k] = d.mot; } if (!lu.ou && d.ou && d.mot && !d.seulOu) { lu.ou = d.ou; l[k] = d.mot; } });
    return { ...lu, sous: l.map(x => x.replace(/'/g, '’')) };
  }
  // un groupe : un premier morceau, et ce qui le suit sans verbe à lui
  function groupe(g, attr, now) {
    if (g.length === 1) return Q.lire([g[0], ...attr].join(', '), now);
    const v = verbe(g[0]), reste = v ? net(g[0].slice(v.length)) : '', suite = g.slice(1);
    if (v && item(reste) && !CONTENU.test(sans(reste)) && suite.every(item)) return enListe(g[0].slice(0, v.length), [reste, ...suite], attr, now);
    if ((!v || CONTENU.test(sans(reste))) && suite.every(item)) return enListe(g[0], suite, attr, now);
    return Q.lire([...g, ...attr].join(', '), now);
  }

  function couper(phrase, now) {
    const s = phrase.normalize('NFC').replace(/[’`´]/g, "'").replace(/[ \t\u00a0\u202f]+/g, ' ').trim(), une = () => [Q.lire(phrase, now)];
    if (!s) return une();
    // « quelque chose : a, b, c »
    const p = /^([^:,]{2,60}?)\s*:\s*(\D.*|\d+ .*)$/s.exec(s);
    if (p && !precise(p[1], now) && !/\d$/.test(p[1])) {
      const l = etDernier(decoupe(p[2])), attr = l.filter(x => precise(x, now)), it = l.filter(x => !precise(x, now));
      if (it.length >= 2) return [enListe(p[1], it, attr, now) || Q.lire(phrase, now)];
      return une();
    }
    const tete = p && precise(p[1], now) ? [p[1]] : [], corps = tete.length ? p[2] : s;
    let l = decoupe(corps); 
    // « et » : après des virgules, il annonce le dernier ; seul, il ne sépare que deux achats, ou deux verbes qui ont chacun leur objet
    let fin = l.length - 1; while (fin > 0 && precise(l[fin], now)) fin--; const apres = l.slice(fin + 1); l = l.slice(0, fin + 1); const virgules = l.length > 1; // « …, et la physique, important » : le « et » est avant la précision
    const e = /^(.+?)\s+et\s+(?:puis\s+|aussi\s+)?(.+)$/i.exec(l[l.length - 1] || '');
    if (e) {
      const a = net(e[1]), b = net(e[2]), va = verbe(l.length > 1 ? l[0] : a), vb = verbe(b);
      if (vb && mots(b) > 1 && verbe(a) && mots(a) > 1 && !/^(?:aller|passer|partir|monter|descendre|rentrer|sortir$)/.test(sans(a)) || vb && mots(b) > 1 && virgules) l = [...l.slice(0, -1), a, b];
      else if (!vb && va && (virgules || ACHAT.test(sans(va)) && DEB.test(sans(b)) && DEB.test(sans(net(a.slice(va.length)))))) l = [...l.slice(0, -1), a, b];
      else if (!vb && !va && virgules && item(b)) l = [...l.slice(0, -1), a, b];
    }
    l = [...l, ...apres]; if (l.length < 2) return une();
    const est = l.map(x => precise(x, now)); if (est.filter(x => !x).length < 2) return une();
    // des groupes : chaque verbe en ouvre un
    const G = [], commun = [...tete]; let vu = false;
    l.forEach((x, k) => {
      if (est[k]) { if (!vu) commun.push(x); else G[G.length - 1].attr.push(x); return; }
      if (!vu || verbe(x) && mots(x) > 1) G.push({ g: [x], attr: [] }); else G[G.length - 1].g.push(x); vu = true;
    });
    const premier = G[0].g[0], v = verbe(premier);
    if (G.length > 1) {
      if (!G.every(y => verbe(y.g[0]) && mots(y.g[0]) > 1)) return une();
      // « acheter du pain, appeler maman demain » : un jour dit en tête vaut pour toutes, un jour dit à la fin pour la dernière
      return G.map(y => { const lu = groupe(y.g, y.attr, now); if (!commun.length) return lu; const c = Q.lire(commun.join(', '), now); return { ...lu, ...(c.q && !lu.q ? { q: c.q, r: c.r } : {}), ...(c.ou && !lu.ou ? { ou: c.ou } : {}), ...(c.imp && !lu.imp ? { imp: true } : {}) }; });
    }
    const g = G[0].g, attr = [...commun, ...G[0].attr], suite = g.slice(1);
    if (!suite.every(item)) return une();
    if (v) {
      const objet = sans(net(premier.slice(v.length))); if (!objet) return une();
      const sur = CONTENU.test(objet) || ACHAT.test(sans(v)) || suite.every(x => DEB.test(sans(x)) || mots(x) <= 2);
      return sur ? [groupe(g, attr, now)] : une();
    }
    if (CONTENU.test(sans(premier)) && suite.length >= 2) return [enListe(premier, suite, attr, now)];
    if (g.length >= 3 && !(/,/.test(corps) && /\s\+\s/.test(corps)) && g.every(x => item(x) && mots(x) <= 4 && !/(?<![\w-])(?:avec|chez|pour|a|au)(?![\w-])/.test(sans(x)))) return [enListe('liste', g, attr, now)];
    return une();
  }

  /** « ajoute du lait aux courses » : { quoi: ['du lait'], a: 'courses' }, ou « et du beurre » : { quoi, a: '' } */
  function ajout(phrase) {
    const s = net(phrase.normalize('NFC').replace(/[’`´]/g, "'")); let m;
    const l = x => etDernier(decoupe(x)), nus = x => l(x).map(y => y.replace(/^(?:du |de la |des |de l')(?=\S)/i, '')); // « ajoute du sel » : « sel », comme les autres
    if ((m = /^(?:r?ajoute[rz]?|mets|mettre|met)\s+(.+)\s+(?:à la liste (?:de |des |du |d')?|dans la liste (?:de |des |du |d')?|aux |au |à la |à l'|dans (?:la |le |les |l')?|sur (?:la |le |les )?)(.+)$/i.exec(s))) return { quoi: nus(m[1]), a: net(m[2]) };
    if ((m = /^(?:et|et aussi|aussi|r?ajoute[rz]?)\s+(.+)$/i.exec(s)) && !verbe(m[1]) && l(m[1]).every(item)) return { quoi: nus(m[1]), a: '' };
    return null;
  }
  /** la tâche que désigne ce mot, parmi celles qui restent */
  function trouver(a, taches) {
    const cle = sans(a).split(/[^a-z0-9]+/).filter(x => x.length > 2).map(x => x.replace(/s$/, '')); if (!cle.length) return null;
    return taches.filter(t => !t.fait && cle.every(k => new RegExp('(?<![a-z])' + k).test(sans(t.mot)))).sort((x, y) => !!(y.sous && y.sous.length) - !!(x.sous && x.sous.length) || y.le - x.le)[0] || null;
  }

  // ---------- « j'ai fait la vaisselle » : cocher en le disant ----------
  const IRR = { fait: 'faire', refait: 'refaire', pris: 'prendre', repris: 'reprendre', mis: 'mettre', remis: 'remettre', ecrit: 'ecrire', inscrit: 'inscrire', rendu: 'rendre', vendu: 'vendre', repondu: 'repondre', descendu: 'descendre', etendu: 'etendre', tondu: 'tondre', vu: 'voir', revu: 'revoir', lu: 'lire', relu: 'relire', recu: 'recevoir', ouvert: 'ouvrir', cuit: 'cuire', peint: 'peindre', repeint: 'repeindre', eteint: 'eteindre', recousu: 'recoudre', cousu: 'coudre', couru: 'courir', detruit: 'detruire', traduit: 'traduire', construit: 'construire', resolu: 'resoudre', appris: 'apprendre', bu: 'boire', battu: 'battre', offert: 'offrir', rejoint: 'rejoindre', suivi: 'suivre', transmis: 'transmettre', depose: 'deposer', joint: 'joindre' };
  // ce qui suit « j'ai » sans dire qu'une chose est faite
  const PASFAIT = /^(?:ete|eu|du|pu|voulu|su|oublie|failli|decide|promis|dit|pense|cru|aime|besoin|envie|faim|soif|peur|mal|hate|rendez-vous|rdv|pas|jamais|rien|commence|prevu|demande|essaye|essaie|propose|accepte|entendu|appris|trop|presque|quasi|quasiment|encore|toujours|cours|cinema|reunion|une?|des|les?|la|du|deux|trois|quatre|\d.*)$/;
  /** « appelée » -> appeler ; null si ce n'est pas un participe qu'on connaît */
  const IRS = new Set('sortir finir partir repartir remplir choisir garnir vernir blanchir polir servir resservir reunir fournir unir punir grossir reussir reflechir vieillir assortir ralentir elargir epaissir rafraichir raccourcir agrandir investir convertir rotir farcir nourrir demolir definir reinvestir cueillir recueillir accueillir applaudir'.split(' '));
  function infinitif(w) {
    const i = w.replace(/e?s?$/, ''); if (IRS.has(i + 'r')) return i + 'r';
    const formes = [w, w.replace(/s$/, ''), w.replace(/es?$/, ''), w.replace(/(e)es?$/, '$1')]; for (const x of formes) if (IRR[x]) return IRR[x];
    for (const x of formes) { if (x.length > 3 && /[^e]e$/.test(x) && !/^(?:cafe|the|marche|cote|sante|annee|idee|entree|soiree|journee|bebe|cle|pate|cine|tele)$/.test(x)) return x + 'r'; if (x.length > 3 && /[a-z]ee$/.test(x)) return x.slice(0, -1) + 'r'; if (/^(?:cree|agree)$/.test(x)) return x + 'r'; if (x.length > 3 && /[a-z]i$/.test(x) && !/^(?:merci|midi|aussi|ainsi|lundi|mardi|jeudi|samedi|ami|taxi|kiwi|parmi|celui)$/.test(x)) return x + 'r'; }
    return null;
  }
  const accent = w => /[éèêùûî]/i.test(w), PLEIN = /^(?:faire|refaire|finir|terminer|regler|effectuer)$/; // « fait », « fini » : n'importe quelle tâche
  const PAREILS = [['acheter', 'prendre', 'recuperer', 'chercher', 'trouver', 'commander', 'rapporter', 'ramener'], ['appeler', 'rappeler', 'telephoner', 'joindre', 'contacter'], ['envoyer', 'poster', 'deposer', 'rendre', 'renvoyer', 'expedier', 'transmettre', 'remettre'], ['laver', 'nettoyer'], ['ranger', 'trier', 'classer'], ['payer', 'regler', 'acheter'], ['repondre', 'ecrire'], ['changer', 'remplacer', 'reparer', 'refaire'], ['reserver', 'prendre', 'commander'], ['aller', 'passer'], ['sortir', 'descendre', 'jeter', 'vider'], ['tondre', 'couper'], ['reviser', 'apprendre', 'relire', 'etudier'], ['courir', 'faire']];
  const SANSVERBE = /^(?:faire|finir|terminer|regler|acheter|prendre|payer|envoyer|appeler|ranger|laver|recuperer|commander|reserver)$/;
  const VIDES = new Set('le la les l un une des du de d mon ma mes ton ta tes son sa ses notre nos votre vos leur leurs ce cet cette ces au aux a et en pour chez avec dans sur the y qu que qui tout toute tous toutes me moi se s m t te bien deja enfin petit petite'.split(' '));
  const pied = w => w.replace(/(?:s|x)$/, '').replace(/e$/, ''), jetons = x => sans(x).replace(/œ/g, 'oe').split(/[^a-z0-9]+/).filter(w => w && !VIDES.has(w));
  const tete_ = x => { const v = verbe(net(x)); return v ? sans(v).replace(/^(?:s'|se |me |m')/, '') : null; };
  const QUAND_ = /(?:^|[ ,]+)(?:hier(?: soir| matin| midi)?|avant-hier|ce matin|ce midi|cet apres-midi|cet aprem|aujourd'hui|tout a l'heure|a l'instant|deja|enfin|ca y est|du coup|voila|merci|cette semaine|cette nuit|ce week-end)$/;
  /** un bout de phrase et la tâche, ou la sous-tâche, qu'il désigne : [{ t, x }] du plus sûr au moins sûr */
  function designe(nom, v, taches, court) {
    const W = jetons(nom).map(pied).filter(Boolean), res = [], accord = (tv, fort) => !v || PLEIN.test(v) || !tv || tv === v || !fort && PAREILS.some(g => g.includes(v) && g.includes(tv)) || /^(?:faire)$/.test(tv);
    const noter = (texte, t, x) => {
      const tv = tete_(texte), T = jetons(texte).filter((w, k) => !(tv && k === 0)).map(pied); if (tv && !T.length && W.length === 1 && !v) { if (infinitif(W[0]) === tv) res.push({ t, x, n: 2 }); return; }
      if (!W.length) { if (v && !PLEIN.test(v) && (tv === v || jetons(texte).includes(v))) res.push({ t, x, n: T.length ? 1 : 3 }); return; } // « j'ai couru »
      if (court && !tv && v && !SANSVERBE.test(v)) return; // « pain grillé » n'est pas « pain » fait
      if (!x && !accord(tv)) return; const la = W.filter(w => T.some(y => y === w || w.length > 3 && y.length > 3 && (y.startsWith(w) || w.startsWith(y)) && Math.abs(y.length - w.length) < 3)).length, M = x && la ? jetons(t.mot).map(pied) : [], la_ = la + W.filter(w => !T.includes(w) && M.includes(w)).length; if (!la || la_ < W.length && !(la_ >= 2 && la_ / W.length >= .66) && !(la === T.length && v && tv === v && tv !== 'acheter')) return;
      res.push({ t, x, n: la_ / W.length * 4 + la / Math.max(1, T.length) * 3 + (v && tv === v ? 2 : 0) - (x ? .5 : 0) });
    };
    for (const t of taches) { if (t.fait || t.tuto) continue; noter(t.mot, t); for (const x of t.sous || []) if (!x.f) noter(x.m, t, x); }
    return res.sort((a, b) => b.n - a.n);
  }
  /** ce qui vient d'être fait : { faites: [{ t, x }] }, { rien: 'la vaisselle' } si ce n'est pas dans la liste, { entre: [..] } si deux tâches se ressemblent trop, null si la phrase dit autre chose */
  function fini(phrase, taches) {
    let brut = net(phrase.normalize('NFC').replace(/[’`´]/g, "'")).replace(/[\s.!…]+$/, ''), s = sans(brut), m, sur = true, court = false, corps, v = null; if (!s || /\?/.test(phrase) || s.length > 120) return null;
    s = s.replace(/^(?:(?:ca y est|voila|bon|ok|alors|euh|et|au fait)[ ,]+|c'est bon, )+/, ''); for (let a; (a = s.replace(QUAND_, '')) !== s && a;) s = a;
    if (/(?<![\w-])(?:demain|bientot|pas encore|faut|dois|rappelle|pour que|afin)(?![\w-])/.test(s)) return null;
    if ((m = /^(?:j'ai|j ai|on a|nous avons|je suis|on est|je me suis|je viens de|j'viens de|on vient de) (?:(?:bien|deja|enfin|tout|juste|aussi|vite) )*(.+)$/.exec(s))) {
      let r = m[1]; const n = /^(?:fini|termine|reussi|arrive|pense|songe) (?:de |d'|a )(.+)$/.exec(r); if (n) r = n[1]; const inf = tete_(r), w = r.split(/[ ,]/)[0];
      if (inf && (n || /de$/.test(s.slice(0, s.length - m[1].length).trim()))) { v = inf; corps = r.slice(verbe(r).length).trim(); } else { if (PASFAIT.test(w)) return null; v = infinitif(w); if (!v || !verbe(v) && !Object.values(IRR).includes(v)) return null; corps = r.slice(w.length).trim(); if (/er$/.test(v) && !IRR[w] && !new RegExp('(?:^|[ ,])[^ ,]*[éÉ]e?s?(?:[ ,]|$)').test(brut)) sur = false; }
      if (/(?<![\w-])(?:que|qui|qu'|pour|parce|mais|a [a-z]+(?:er|ir|re))(?![\w-])/.test(corps) && !designe(corps, v, taches).length) return null;
    } else if ((m = /^(?:c'est|ca y est c'est) (?:fait|fini|regle|termine|bon|ok)(?: pour| avec)? (.+)$/.exec(s))) corps = m[1];
    else if ((m = /^(.+?),? (?:(?:c'est|c est|est|sont|a ete|ont ete)(?: deja| enfin)?) (faite?s?|finie?s?|terminee?s?|reglee?s?|ok|bon|bonne?s?|[a-z]{3,}(?:ee?s?|ie?s?|ue?s?|its?|ites?))$/.exec(s))) { corps = m[1]; if (/(?<![\w-])(?:si|que|qu'|quand|lorsque|des que|une fois|tant que|quel|quelle|qui|ce que)(?![\w-])/.test(corps)) return null; v = infinitif(m[2]); if (!v && !/^(?:ok|bon)/.test(m[2])) return null; if (v && !verbe(v) && !Object.values(IRR).includes(v)) return null; sur = /^(?:fait|fini|termine|regle|ok|bon)/.test(m[2]); }
    else if ((m = /^(?:coche[rz]?|valide[rz]?|raye[rz]?|barre[rz]?)[ :,]+(.+)$/.exec(s))) corps = m[1];
    else if ((m = /^(?:fait|fini|termine)[ :,]+(.+)$/.exec(s))) { corps = m[1]; sur = false; }
    else if ((m = /^(.+?) ([a-z]{2,})$/.exec(s)) && (/^(?:faite?s?|finie?s?|ok)$/.test(m[2]) || !verbe(m[1]) && (accent(brut.split(/\s+/).pop()) || Object.values(IRR).includes(infinitif(m[2]))))) { corps = m[1]; v = /^ok$/.test(m[2]) ? null : infinitif(m[2]); if (!v && m[2] !== 'ok') return null; sur = false; court = true; }
    else return null;
    corps = (corps || '').replace(/^(?::|,)\s*/, ''); if (!corps && (!v || PLEIN.test(v))) return null; if (tete_(corps) && (!v || PLEIN.test(v))) { v = tete_(corps); corps = corps.slice(verbe(corps).length).trim(); }
    const un = (c, w) => { const l = designe(c, w, taches, court); if (!l.length) return null; const [a, b] = l; if (b && b.t !== a.t && b.n > a.n - .4 && sans(b.t.mot) !== sans(a.t.mot)) { const j = x => x.t.q ? x.t.q.j : '9'; if (j(a) !== j(b)) return j(a) < j(b) ? a : b; return { entre: [a, b].map(x => x.x ? x.x.m : x.t.mot) }; } return a; };
    // « … et … » : d'abord d'un bloc, sinon chacune
    const bouts = corps.split(/\s*,\s*|\s+et\s+/).filter(Boolean); let l = [];
    const seul = un(corps, v); if (bouts.length < 2 || seul && !seul.entre && jetons(corps).length <= jetons(seul.x ? seul.x.m : seul.t.mot).length - (tete_(seul.x ? seul.x.m : seul.t.mot) ? 1 : 0)) l = [seul]; else { let w = v; l = bouts.map(b => { const p = b.split(' ')[0], i = infinitif(p); if (i && (verbe(i) || IRR[p]) && b.includes(' ') && !VIDES.has(p)) { w = i; b = b.slice(p.length).trim(); } return un(b, w); }); }
    // « j'ai trouvé un resto » : une chose à retenir, pas une chose de la liste
    if (/^(?:une?|des) /.test(corps) && !l.some(Boolean)) return null;
    const entre = l.find(x => x && x.entre), faites = l.filter(x => x && x.t); if (faites.length) return { faites: [...new Map(faites.map(x => [x.x || x.t, { t: x.t, x: x.x }])).values()] };
    if (entre) return entre; return sur ? { rien: corps || v || '' } : null;
  }

  // ---------- « 60 ans de papa : louer une sono » : dans la tâche qui existe déjà ----------
  const fond = x => { const v = verbe(net(x)); return { v: tete_(x), l: [...new Set(jetons(v ? net(x).slice(v.length) : x).map(pied))] }; };
  const pareilMot = (a, b) => a === b || a.length > 4 && b.length > 4 && (a.startsWith(b) || b.startsWith(a)) && Math.abs(a.length - b.length) < 3;
  /** la tâche dont on dit le nom, en entier ou presque. Un seul mot d'un long nom (« papa ») ne suffit pas, et deux tâches possibles, c'est aucune. */
  const APPEL = /^(?:appeler|rappeler|telephoner|contacter|repondre|ecrire|voir|inviter|remercier|relancer|payer|envoyer)$/, projet = t => { const b = fond(t.mot); return !!(t.sous && t.sous.length) || !APPEL.test(b.v || '') && (b.l.length > 1 || !b.v || /^(?:preparer|organiser|planifier|prevoir|refaire|renover)$/.test(b.v)); }; // « appeler maman » n'est pas l'endroit où ranger « maman : trouver un cadeau »
  function nommee(nom, taches, sure) {
    const a = fond(nom); if (!a.l.length || a.l.length > 8) return null;
    const l = taches.filter(t => !t.fait && !t.tuto).map(t => { const b = fond(t.mot); if (a.v && b.v && a.v !== b.v && !PLEIN.test(a.v) || !a.v && APPEL.test(b.v || '') && !(t.sous && t.sous.length)) return null; if (!a.l.every(x => b.l.some(y => pareilMot(x, y)))) return null; const n = a.l.length / Math.max(1, b.l.length); return n === 1 || !sure && n >= .5 && a.l.some(x => pareilMot(x, b.l[0])) ? { t, n } : null; }).filter(Boolean).sort((x, y) => y.n - x.n);
    return !l.length || l[1] && l[1].n === l[0].n ? null : l[0].t;
  }
  /** { t, quoi: ['louer une sono'] }, ou null. Trois façons : « X : … », « pour X, … », « … pour X » */
  function dansTache(phrase, taches, now) {
    const s = net(phrase.normalize('NFC').replace(/[’`´]/g, "'")); if (s.length > 300 || /\n/.test(phrase)) return null; let m, t = null, reste = '';
    if ((m = /^(.{3,60}?)\s*:\s+(.+)$/.exec(s)) && !/\d$/.test(m[1])) { t = nommee(m[1], taches); reste = m[2]; }
    else if ((m = /^pour (.{3,60}?)(?:\s*,\s*|\s+)(?:(?:il |y )?(?:me |nous )?faut(?: que je| qu'on)?|je dois|on doit|penser à|pense à|faudra(?:it)?)\s+(.+)$/i.exec(s)) || (m = /^pour (.{3,60}?)\s*,\s*(.+)$/i.exec(s))) { t = nommee(m[1], taches.filter(projet)); reste = m[2]; }
    else if (verbe(s) && (m = /^(.+?)\s+pour ((?:le |la |les |l'|mon |ma |mes |notre |nos |son |sa |ses ).{3,60})$/i.exec(s))) {
      // « trouver un DJ pour les 60 ans de papa demain » : ce qui suit le nom est pour l'étape
      let nom = m[2], fin = ''; const lu = Q.lire(nom, now); if (lu.mot && lu.mot !== nom && !lu.r) { nom = lu.mot; fin = ' ' + net(m[2]).slice(lu.mot.length).trim(); if (!m[2].toLowerCase().startsWith(lu.mot.toLowerCase())) return null; }
      const x = nommee(nom, taches.filter(projet), true); if (x) { t = x; reste = m[1] + fin; if (!verbe(m[1]) || !fond(m[1]).l.length) return null; } }
    // dicté, sans virgule : « pour les 60 ans de papa louer une sono »
    if (!t && /^pour /i.test(s)) { const w = s.split(' '); for (let k = 2; k < w.length - 1 && !t; k++) if (verbe(w.slice(k).join(' '))) { t = nommee(w.slice(1, k).join(' '), taches.filter(projet), true); reste = w.slice(k).join(' '); } }
    if (!t || !reste) return null; const quoi = [];
    // « , vendredi » précise ce qui est juste avant
    for (const x of etDernier(decoupe(reste))) { const lu = Q.lire(x, now); if (lu.mot && !precise(x, now)) quoi.push(x.replace(/^(?:du |de la |des |de l')(?=\S)/i, '')); else if (quoi.length) quoi[quoi.length - 1] += ', ' + x; else return null; }
    return quoi.length ? { t, quoi } : null;
  }

  // ---------- « enlève les sacs congélation des courses et ajoute du cellophane » ----------
  const OTER = 'enlev(?:e[rsz]?|ez)|retire[rsz]?|supprime[rsz]?|efface[rsz]?|vire[rsz]?|raye[rsz]?', METTRE = 'r?ajoute[rsz]?|mets|met|mettez|mettre', DEBUT = new RegExp("^(?:(?:ok|bon|alors|euh|heu|et|puis|mais|dis|en fait|finalement|du coup|ah oui|oui|non|attends|stp|svp|s'il te plait|tu peux|peux-tu|est-ce que tu peux|ensuite|aussi)[ ,]+)+"), HORS = /^(?:(?:le |la |les |l'|son |sa |mon |ma )?(?:rappels?|alarmes?|notifications?|sonneries?|dates?|jours?|heures?|repetitions?|durees?|lieux?|important|urgent))(?![a-z])/;
  const voisin = (a, b) => { // une lettre d'écart : « alluminium », « aluminium »
    if (pareilMot(a, b)) return true; if (a.length < 6 || b.length < 6 || Math.abs(a.length - b.length) > 1) return false; let i = 0, j = 0, n = 0; while (i < a.length && j < b.length) { if (a[i] === b[j]) { i++; j++; continue; } if (++n > 1) return false; if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; } } return n + (a.length - i) + (b.length - j) <= 1; };
  const nu = x => net(x).replace(/^(?:du |de la |des |de l'|les? |la |l'|un |une |d')(?=\S)/i, ''), listes = l => l.filter(t => !t.fait && t.sous && t.sous.length);
  /** dans cette liste, la chose qu'on nomme : { x }, { entre } ou null */
  function chose(nom, t) {
    const W = [...new Set(jetons(nom).map(pied))]; if (!W.length) return null; const l = []; for (const x of t.sous || []) { if (x.f) continue; const T = [...new Set(jetons(x.m).map(pied))], la = W.filter(w => T.some(y => voisin(w, y))).length; if (la && (la === W.length || la === T.length || la / W.length >= .66)) l.push({ x, n: la / W.length + la / Math.max(1, T.length) }); }
    l.sort((a, b) => b.n - a.n); return !l.length ? null : l[1] && l[1].n > l[0].n - .01 && sans(l[1].x.m) !== sans(l[0].x.m) ? { entre: l.filter(y => y.n > l[0].n - .01).slice(0, 3).map(y => y.x.m) } : { x: l[0].x };
  }
  /** « sac congélation des courses » : ['sac congélation', la liste], en partant de la fin */
  function separer(s, taches, oter) {
    const re = oter ? / (?:(?:de|dans|sur) (?:la |ma |mes )?listes? (?:des |du |de la |de l'|de |d')?|des |du |de la |de l'|de (?:ma |mon |mes )?|dans (?:les |la |le |l'|ma |mon |mes )?)/gi : / (?:(?:à|dans|sur) (?:la |ma |mes )?listes? (?:des |du |de la |de l'|de |d')?|aux |au |à la |à l'|dans (?:les |la |le |l'|ma |mon |mes )?|sur (?:la |le |les |ma )?)/gi, l = []; let m; while ((m = re.exec(s))) { l.push([m.index, re.lastIndex]); re.lastIndex = m.index + 1; }
    l.reverse(); for (const large of [false, true]) for (const [i, j] of l) { const nom = s.slice(j).replace(/ (?:s'il te pla[iî]t|stp|svp|aussi|merci)$/i, ''); if (!nom || nom.split(' ').length > 8) continue; const dans = oter ? listes(taches) : taches.filter(t => !t.fait), t = large ? fond(nom).l.length ? trouver(nom, dans) : null : nommee(nom, dans, true) || nommee(nom, dans); if (t && s.slice(0, i).trim()) return [s.slice(0, i).trim(), t]; }
    return [s.replace(/ (?:de|à|dans|sur) (?:la|ma) liste$/i, ''), null];
  }
  /** { ordres: [{ op: 'oter' | 'mettre' | 'changer' | 'fait' | 'noter', t, x, quoi, m }], manque, dans, entre }, ou null : la phrase n'en donne pas. ici : la tâche ouverte. */
  function ordres(phrase, taches, ici) {
    let s = net(phrase.normalize('NFC').replace(/[’`´]/g, "'")).replace(/[.!…]+$/, ''); if (!s || s.length > 400 || /\?/.test(phrase)) return null; for (let a; (a = DEBUT.exec(sans(s)));) s = s.slice(a[0].length);
    if (!new RegExp("(?<![a-z'-])(?:" + OTER + "|remplace[rsz]?|mets|met|mettre)(?![a-z])").test(sans(s)) && !/^j'ai .*[ ,]r?ajoute[rsz]? /.test(sans(s))) return null;
    // chaque ordre commence à son verbe
    const plat = sans(s), coupes = [0], re = new RegExp("(?:[ ,;.]+(?:et|puis|ensuite|mais|aussi|et puis))?[ ,;.]+(?=(?:" + OTER + "|" + METTRE + "|remplace[rsz]?|j'ai)(?:[ -]))", 'g'); let m; const bouts = []; let i0 = 0; while ((m = re.exec(plat))) { if (m.index > i0) { bouts.push(s.slice(i0, m.index)); i0 = m.index + m[0].length; } } bouts.push(s.slice(i0));
    const l = [], manque = [], sansNom = []; let dans = null, entre = null, vrai = false, infini = true;
    for (let b of bouts) {
      b = net(b).replace(/[ ,]+(?:s'il te pla[iî]t|stp|svp|merci)$/i, ''); const p = sans(b); let k;
      if (/^j'ai /.test(p)) { const f = fini(b, taches); if (!f || !f.faites) return null; for (const y of f.faites) l.push({ op: 'fait', t: y.t, x: y.x }); if (f.faites[0].x) dans = f.faites[0].t; vrai = bouts.length > 1; infini = false; continue; }
      const corps = n => net(b.slice(n)).replace(/^(?:-?(?:moi|nous)|aussi|également|juste|plutôt)(?=[ ,])[ ,]*/i, '');
      if ((k = /^remplace[rsz]?[ -]+/.exec(p)) || (k = /^(?:mets|met|mettre)[ -]+(?=.* a la place )/.exec(p))) {
        const c = corps(k[0].length); let a, d, q; if (/^remplace/.test(p)) { if (!(q = /^(.+?) par (.+)$/i.exec(c))) return null; [, a, d] = q; } else { if (!(q = /^(.+?) à la place (?:de la |de l'|du |des |de |d')(.+)$/i.exec(c))) return null; [, d, a] = q; }
        let [a_, t] = separer(a, taches, true), d_ = d; if (!t) { const r = separer(d, taches, false); if (r[1] && r[1].sous) [d_, t] = r; else { const r2 = separer(d, taches, true); if (r2[1]) [d_, t] = r2; } } t = t || dans || ici; let y = null; if (t) y = chose(a_, t); else for (const u of listes(taches)) if ((y = chose(a_, u))) { t = u; break; } if (y && y.entre) { entre = y.entre; continue; } if (!y) { if (!t) return null; manque.push(nu(a_)); dans = t; continue; } l.push({ op: 'changer', t, x: y.x, m: nu(d_) }); dans = t; vrai = true; infini = infini && /r$/.test(k[0].trim()); continue;
      }
      if ((k = new RegExp('^(?:' + OTER + ')[ -]+').exec(p))) {
        const inf = /er$/.test(k[0].trim()); infini = infini && inf; const c = corps(k[0].length); if (HORS.test(sans(c))) return null; let [quoi, t] = separer(c, taches, true); const dit = !!t; t = t || dans || ici; if (dit) dans = t; vrai = true;
        for (const n of etDernier(decoupe(quoi))) {
          let y = t && chose(n, t); if (!y && !dit) for (const u of listes(taches)) if (u !== t && (y = chose(n, u))) { t = dans = u; break; }
          if (y && y.entre) { entre = y.entre; continue; } if (y) { if (!l.some(z => z.x === y.x)) l.push({ op: 'oter', t, x: y.x }); continue; }
          const u = !dit && nommee(n, taches.filter(z => !z.fait), true) || !dit && !inf && taches.find(z => !z.fait && fond(z.mot).l.join() === fond(n).l.join() && fond(n).l.length); if (u && !inf) { l.push({ op: 'oter', t: u }); continue; }
          if (inf && !dit && bouts.length < 2) return null; (dit ? manque : sansNom).push(nu(n)); } continue;
      }
      if ((k = new RegExp('^(?:' + METTRE + ')[ -]+').exec(p))) { const [quoi, t] = separer(corps(k[0].length), taches, false); if (t) dans = dans || t; l.push({ op: 'mettre', t, quoi: etDernier(decoupe(quoi)).map(nu).filter(Boolean) }); continue; }
      return null;
    }
    if (!vrai) return null; manque.push(...sansNom);
    for (const o of l) if (o.op === 'mettre' && !(o.t = o.t || dans || ici)) o.op = 'noter';
    if (!l.length && infini && !dans) return null;
    return { ordres: l, manque, dans, entre, vague: !l.length && !dans && !entre };
  }
  Object.assign(Q, { verbe, couper, ordres, ajout, trouver, fini, dansTache, morceaux: x => etDernier(decoupe(x)) });
})();
