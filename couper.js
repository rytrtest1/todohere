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
    l.forEach((x, k) => { const d = Q.lire(x, now); if (!lu.q && d.q && d.mot && !d.seul) { lu.q = d.q; if (d.r) lu.r = d.r; l[k] = d.mot; } if (!lu.ou && d.ou && d.mot && !d.seulOu) { lu.ou = d.ou; l[k] = d.mot; } });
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
  Object.assign(Q, { verbe, couper, ajout, trouver, morceaux: x => etDernier(decoupe(x)) });
})();
