/* Le mode courses : des mots nus, sans verbe. « lait, eau, pain », « lait œufs beurre », « du lait et des œufs », « lait » puis « eau ».
   On ne regroupe que ce qui est sûrement un achat du quotidien : une liste de mots connus, rien d'autre. */
(() => {
  const Q = Quand;
  const sans = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe').replace(/[’`´]/g, "'").toLowerCase();
  // plusieurs mots pour une seule chose : les plus longs d'abord
  const LONGS = ['papier toilette', 'papier wc', 'papier alu', 'papier cuisson', 'papier cadeau', 'papier absorbant', 'essuie tout', 'essuie-tout', 'pomme de terre', 'pommes de terre', 'pdt', 'patate douce', 'patates douces', 'haricots verts', 'haricots rouges', 'haricots blancs', 'petits pois', 'petit pois', 'pois chiches', 'pois chiche', 'petits suisses', 'petit suisse', 'pate a tarte', 'pates a tarte', 'pate brisee', 'pate feuilletee', 'pate a pizza', 'pate a tartiner', 'pain de mie', 'pain au chocolat', 'pains au chocolat', 'pain complet', 'pains au lait', 'pain burger', 'creme fraiche', 'creme liquide', 'creme dessert', 'creme solaire', 'creme hydratante', 'fromage blanc', 'fromage rape', 'fromage de chevre', 'yaourts grecs', 'yaourt grec', 'gruyere rape', 'lait de coco', 'lait coco', 'lait d\'amande', 'lait amande', 'lait de soja', 'lait d\'avoine', 'lait avoine', 'lait demi ecreme', 'eau petillante', 'eau gazeuse', 'eau plate', 'eau de javel', 'eau minerale', 'jus d\'orange', 'jus de pomme', 'jus de fruits', 'jus orange', 'jus pomme', 'huile d\'olive', 'huile olive', 'huile de tournesol', 'sauce tomate', 'sauce soja', 'sauce piquante', 'puree de tomate', 'concentre de tomate', 'coulis de tomate', 'tomates cerises', 'tomates cerise', 'liquide vaisselle', 'produit vaisselle', 'produit wc', 'gel wc', 'gel douche', 'brosse a dents', 'brosses a dents', 'fil dentaire', 'sac poubelle', 'sacs poubelle', 'sacs poubelles', 'film alimentaire', 'papier film', 'tablettes lave vaisselle', 'tablettes lave-vaisselle', 'pastilles lave vaisselle', 'pastilles lave-vaisselle', 'sel regenerant', 'steak hache', 'steaks haches', 'viande hachee', 'blanc de poulet', 'blancs de poulet', 'cotes de porc', 'filet mignon', 'saumon fume', 'sucre glace', 'sucre roux', 'sucre vanille', 'levure chimique', 'maïzena', 'fleur de sel', 'gros sel', 'chocolat noir', 'chocolat au lait', 'chocolat en poudre', 'beurre doux', 'beurre demi sel', 'beurre de cacahuete', 'compote de pommes', 'barres de cereales', 'nourriture chat', 'nourriture chien', 'croquettes chat', 'croquettes chien', 'patee chat', 'litiere chat', 'mousse a raser', 'serviettes hygieniques', 'serviettes en papier', 'riz basmati', 'riz rond', 'fruits rouges', 'fruits secs', 'fruits de mer', 'poisson pane', 'vin rouge', 'vin blanc', 'pq', 'p q'];
  const MOTS = new Set(('lait beurre yaourt yaourts yogourt fromage fromages gruyere emmental comte mozzarella feta parmesan chevre camembert brie raclette mascarpone ricotta skyr creme oeuf oeufs pain pains baguette baguettes brioche brioches croissant croissants biscotte biscottes toast toasts wraps tortillas ' +
    'eau eaux jus coca sirop the thes tisane tisanes cafe cafes capsules biere bieres vin vins limonade soda sodas champagne rhum ice-tea chocolat chocolats ' +
    'pates spaghetti spaghettis tagliatelles coquillettes penne macaronis lasagnes gnocchis raviolis riz semoule couscous quinoa boulgour lentilles pois haricots farine sucre sel poivre levure maizena huile vinaigre moutarde ketchup mayo mayonnaise pesto epices curry paprika cumin cannelle vanille miel confiture nutella compote compotes cereales muesli granola biscuits gateaux gateau chips bonbons cacahuetes noix noisettes amandes olives cornichons thon sardines mais soupe soupes bouillon ' +
    'pomme pommes poire poires banane bananes orange oranges citron citrons clementine clementines mandarines raisin raisins fraise fraises framboises myrtilles cerises kiwi kiwis ananas mangue mangues melon melons pasteque peches abricots prunes nectarines avocat avocats fruits fruit legumes legume ' +
    'tomate tomates carotte carottes courgette courgettes aubergine aubergines poivron poivrons oignon oignons echalotes ail salade salades laitue concombre concombres radis poireau poireaux navet navets chou choux brocoli brocolis epinards champignon champignons endives fenouil betterave betteraves patate patates potiron potimarron courge gingembre persil basilic coriandre menthe ciboulette ' +
    'viande poulet dinde boeuf porc agneau veau jambon lardons bacon saucisse saucisses saucisson merguez steak steaks poisson saumon cabillaud crevettes surimi tofu nuggets cordons-bleus pizza pizzas frites glace glaces glacons surgeles houmous tarama ' +
    'sopalin mouchoirs mouchoir kleenex eponge eponges lessive adoucissant javel shampoing shampooing shampoings savon savons dentifrice deodorant deo coton cotons cotons-tiges tampons rasoirs couches lingettes croquettes litiere allumettes bougies piles ampoules alu').split(' '));
  // seuls, ces mots peuvent vouloir dire autre chose (la lessive à faire, un café à prendre) : ils n'ont de sens d'achat qu'en compagnie
  const AMBIGU = new Set('lessive glace cafe the vin biere avocat orange poisson chocolat piles ampoules bougies couches gateau gateaux pizza menthe peches chevre brie salade soupe capsules coton poivre noix cerises prunes viande courge toast raclette bonbons compote gingembre'.split(' '));
  // « soupe tomate basilic » : le premier mot en porte d'autres, on n'y touche pas
  const PORTE = new Set('soupe soupes tarte jus yaourt yaourts glace glaces sirop confiture sauce puree quiche pizza pizzas salade gratin compote sandwich chips tisane the gateau creme pates risotto biscuits'.split(' '));
  const QTE = /^(?:(?:un|une|des?|du|les?|la|\d+(?:[.,]\d+)?|deux|trois|quatre|cinq|six|dix|douze)\s*(?:x\s*)?)?(?:(?:kg|kilos?|g|grammes?|l|litres?|cl|ml|packs?|paquets?|bouteilles?|boites?|sachets?|pots?|briques?|plaquettes?|tranches?|rouleaux?|barquettes?|tubes?|filets?|douzaine|demi-douzaine|botte|tablettes?)(?: (?:de |d'|des )|\s+))?/;
  const DET = /^(?:de la |de l'|du |des |les? |la |l'|une? |mon |ma |mes )/;
  const LIEN = /^(?:et(?: aussi)?|puis|avec|\+|&|,|;)\s+/;

  /** lit une chose à acheter au début de s : { nom, reste, seul } ou null */
  function un(s) {
    const n = sans(s); if (n.length !== s.length) return null; // un accent composé : la phrase est normalisée avant
    let k = 0, dit = false; const m = QTE.exec(n); if (m && m[0]) { const q = m[0]; if (/\s$|'$/.test(q) || n.length > q.length) { k = q.length; dit = true; } }
    let d = DET.exec(n.slice(k)); if (d) { k += d[0].length; dit = true; }
    if (m && k && !/[\s']/.test(n[k - 1])) k = 0, dit = false; // « lapin » n'est pas « la pin »
    const r = n.slice(k), long = LONGS.map(sans).sort((a, b) => b.length - a.length).find(x => r.startsWith(x) && !/[\w-]/.test(r[x.length] || ' '));
    let fin = long ? long.length : 0; if (!fin) { const w = /^[a-z-]+/.exec(r); if (!w || !MOTS.has(w[0]) && !MOTS.has(w[0].replace(/s$/, ''))) return null; fin = w[0].length; }
    // « bio », « 6 », « 1L », « x2 » restent avec la chose
    const apres = /^(?:\s+(?:bio|frais|fraiches?|rapee?s?|entiers?|entieres?|surgelee?s?|haches?|nature|sucree?s?|salee?s?|light|zero|vertes?|verts?|rouges?|blancs?|blanches?|noirs?|noires?|complete?s?|(?:x\s?)?\d+(?:[.,]\d+)?\s?(?:kg|g|l|cl|ml|x)?(?![\w])))+/.exec(r.slice(fin)); if (apres) fin += apres[0].length;
    const mot = r.slice(0, long ? long.length : fin).split(/\s/)[0];
    return { nom: s.slice(0, k + fin).trim(), reste: s.slice(k + fin), dit, long: !!long, ambigu: !long && AMBIGU.has(mot), porte: !long && PORTE.has(mot) };
  }
  /** toute la phrase, et rien d'autre, en choses à acheter ; null dès qu'un mot échappe */
  function tout(s) {
    s = s.trim().replace(/[\s.!,;]+$/, ''); const l = []; let nu = false; // nu : deux choses côte à côte sans rien entre elles
    while (s) {
      const x = un(s); if (!x) return null; let r = x.reste, lie = !r; const sep = /^\s*[,;+&•\n]\s*|^\s+/.exec(r); if (r && !sep) return null;
      if (r) { lie = /\S/.test(sep[0]); r = r.slice(sep[0].length); let c; while ((c = LIEN.exec(sans(r)))) { if (/^avec/.test(c[0])) return null; r = r.slice(c[0].length); lie = true; } if (!lie && !DET.test(sans(r)) && !/^\d/.test(r)) { nu = true; if (x.porte) return null; } }
      l.push(x); s = r;
    }
    return l.length ? Object.assign(l, { nu }) : null;
  }
  const beau = s => s.trim().replace(/^(?:(?:du|des|de la|la|le|les)\s+|(?:de )?l')(?=\S)/i, '').replace(/'/g, '’'); // « du lait » s'écrit « lait » dans la liste
  const propre = s => s.normalize('NFC').replace(/œ/g, 'oe').replace(/Œ/g, 'Oe').replace(/[’`´]/g, "'").replace(/[\t\u00a0\u202f ]+/g, ' ').trim();
  const oe = s => s.replace(/oeuf/gi, m => m[0] === 'O' ? 'Œuf' : 'œuf').replace(/boeuf/gi, 'bœuf').replace(/bœuf|bœœuf/gi, 'bœuf');
  const noms = l => l.map(x => oe(beau(x.nom)));
  const TITRE = /^(?:(?:faire |penser a faire )?(?:les |mes )?|(?:ma |la )?liste (?:de |des |de mes )?)(?:courses|commissions)(?![\w-])/;

  /** une phrase en mode courses : { titre, items, lu } ; titre vide si la personne ne l'a pas dit */
  function courses(phrase, now) {
    const s = propre(phrase), n = sans(s); if (!s) return null;
    const m = TITRE.exec(n);
    if (m) { // « courses lait eau pain », « courses : riz »
      const r = s.slice(m[0].length), sep = /^\s*[:,;-]?\s*/.exec(r)[0], suite = r.slice(sep.length); if (!suite) return null;
      const lu = Q.lire(suite, now); let l = lu.mot && tout(propre(lu.mot)); 
      if (l) return { titre: s.slice(0, m[0].length), items: noms(l), lu };
      if (/:/.test(sep) && lu.mot && !lu.seul && Q.morceaux(suite).length === 1) return { titre: s.slice(0, m[0].length), items: [lu.mot], lu };
      return null;
    }
    if (/:/.test(s)) return null; // « bredele : beurre, amandes » a déjà son nom
    const lu = Q.lire(s, now); if (!lu.mot || lu.seul) return null;
    const l = tout(propre(lu.mot));
    if (l) {
      if (l.length === 1) return !lu.q && !lu.ou && !lu.r ? { titre: '', items: noms(l), lu, seul: true, ambigu: l[0].ambigu } : null;
      if (l.length === 2 && l.nu) return null; // « pain beurre » : peut-être une seule chose
      if (l.nu && l.every(x => x.ambigu)) return null;
      return { titre: '', items: noms(l), lu };
    }
    // avec des virgules, la plupart des mots suffisent : « lait, eau, truc pour la vitre »
    const v = Q.morceaux(lu.mot); if (v.length < 3 || !/[,;•\n]/.test(lu.mot)) return null;
    const connus = v.filter(x => tout(propre(x))).length; return connus >= 2 && connus * 2 >= v.length && v.every(x => x.split(/\s+/).length <= 5 && !Q.verbe(x)) ? { titre: '', items: v.map(x => oe(beau(propre(x)))), lu } : null;
  }
  /** la liste de courses en cours, s'il y en a une */
  const panier = taches => taches.filter(t => !t.fait && TITRE.test(sans(t.mot)) && sans(t.mot).replace(TITRE, '').trim() === '').sort((a, b) => b.le - a.le)[0] || null;
  const meme = (a, b) => { const f = x => sans(x).replace(/^(?:du|des|de la|de l'|la|le|les|l'|une?|\d+)\s*/, '').replace(/s$/, ''); return f(a) === f(b); };
  /** « acheter lait œufs pain » : les choses dites après le verbe, sans virgule */
  function achats(phrase, now) {
    const s = propre(phrase), m = /^(?:r?acheter|prendre|reprendre|commander|ramener|rapporter)\s+/.exec(sans(s)); if (!m) return null;
    const lu = Q.lire(s, now), r = propre(lu.mot).slice(m[0].length), l = r && tout(r); if (!l || l.length < 2 || l.length === 2 && l.nu) return null;
    return { ...lu, mot: s.slice(0, m[0].length).trim(), sous: noms(l) };
  }
  const couper = Q.couper;
  Q.couper = (phrase, now) => {
    const c = courses(phrase, now); if (c && !c.seul) return [{ ...c.lu, mot: c.titre || 'courses', sous: c.items }];
    const a = achats(phrase, now); return a ? [a] : couper(phrase, now);
  };
  Object.assign(Q, { courses, panier, meme, achats });
  // ce qui parle de la tâche sort du titre avant toute autre lecture
  const lire_ = Q.lire, couper_ = Q.couper;
  // « il faut absolument », « sans faute » : dit avec insistance, c'est important
  const INSISTE = /(?<![\wÀ-ÿ-])(?:absolument|imp[ée]rativement|sans faute|[àa] tout prix|co[ûu]te que co[ûu]te)(?![\wÀ-ÿ-])/i;
  Q.lire = (phrase, now) => decouvrir(lireBien(couvrir(polir(phrase, now)), now));
  const lireBien = (phrase, now) => { const i = INSISTE.exec(phrase); if (i) { const lu = lireLa((phrase.slice(0, i.index) + phrase.slice(i.index + i[0].length)).replace(/\s{2,}/g, ' ').replace(/^[\s,]+|[\s,]+$/g, ''), now); if (lu.mot) return { ...lu, imp: lu.imp === undefined ? true : lu.imp }; } return lireLa(phrase, now); };
  // des tournures dites autrement, ramenées à celles que l'on comprend
  const JR = "(?:lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)", POLIR = [
    [/(?<![\wÀ-ÿ-])(?:(?:à |a )?chaque d[ée]but de mois|tous les d[ée]buts de mois|(?:au|en) d[ée]but de chaque mois)(?![\wÀ-ÿ-])/gi, 'le 1er de chaque mois'],
    [/(?<![\wÀ-ÿ-])(le \d{1,2}(?: [a-zà-ÿ]{3,9})?) au (matin|midi|soir)(?![\wÀ-ÿ-])/gi, '$1 $2'],
    [new RegExp("(?<![\\wÀ-ÿ-])(" + JR + "|demain|aujourd['’]hui) ?, ?(?=(?:sept|huit|neuf|dix|onze|douze|treize|quatorze|quinze|seize|dix-(?:sept|huit|neuf)|vingt(?:[- ](?:et[- ])?(?:une?|deux|trois))?) heures(?![\\wÀ-ÿ-]))", 'gi'), '$1 '],
    [/(?<![\wÀ-ÿ-])samedi ou(?: le)? dimanche(?![\wÀ-ÿ-])/gi, 'ce week-end'],
    [new RegExp("(?<![\\wÀ-ÿ-])avant (?:" + JR + "|demain) ou (?:le |avant )?(" + JR + ")(?![\\wÀ-ÿ-])", 'gi'), 'avant $1'],
    [new RegExp("(?<![\\wÀ-ÿ-])(?:" + JR + "|aujourd['’]hui|demain|ce (?:matin|midi|soir)) ou (?:le )?(" + JR + "|demain|apr[èe]s-demain)(?![\\wÀ-ÿ-])", 'gi'), "d'ici $1"],
    [/(?<![\wÀ-ÿ-])pendant (?=(?:\d+|une?|deux|trois|quatre|cinq|dix|quinze|vingt|trente|quarante)(?: |-)?(?:bonne |petite )?(?:h|heures?|min|minutes?|mn|quarts?)(?![a-zà-ÿ]))/gi, '']];
  const MOIS = 'janvier février mars avril mai juin juillet août septembre octobre novembre décembre'.split(' ');
  const polir = (x, now) => POLIR.reduce((s, [a, b]) => s.replace(a, b), x.replace(/(?<![\wÀ-ÿ-])le (\d{1,2}) au (matin|midi|soir)(?![\wÀ-ÿ-])/gi, (_, j, m) => 'le ' + j + ' ' + MOIS[(now.getMonth() + (+j < now.getDate() ? 1 : 0)) % 12] + ' ' + m)
    .replace(/(tous les (?:\d+|deux|trois|quatre|cinq|six|dix) jours )(sauf .+)$/i, (_, a, b) => a + Array.from(b).join('\u2060'))); // « sauf » reste écrit tel quel dans la tâche
  // « vaccin : rappel » : une piqûre, pas une sonnerie
  const PIQURE = /(?<![\wÀ-ÿ-])(?:vaccins?|vaccination|t[ée]tanos|dtp|covid|grippe)(?![\wÀ-ÿ-])/i, couvrir = x => PIQURE.test(x) ? x.replace(/(?<![\wÀ-ÿ-])(rap)(pels?)(?![\wÀ-ÿ-]|[- ]moi| (?:à|a|demain|la veille|ce|une? |\d))/gi, '$1\u2060$2') : x, decouvrir = l => l && l.mot ? { ...l, mot: l.mot.replace(/\u2060/g, ''), ...(l.sous ? { sous: l.sous.map(y => y.replace(/\u2060/g, '')) } : {}) } : l;
  const lireLa = (phrase, now) => { const a = Q.alleger(phrase, now), lu = lire_(a.s, now); if (lu.imp && !lu.seulImp && /(?:^|\s)(?:si|que|pourquoi|quand|comme)$/.test(lu.mot || '')) { lu.mot = a.s.replace(/'/g, '’'); delete lu.imp; } return a.s === phrase && !Object.keys(a.extra).length ? lu : { ...lu, ...a.extra, seul: false }; };
  Q.couper = (phrase_, now) => { const phrase = couvrir(polir(phrase_, now)), a = Q.alleger(phrase, now), l = couper_(a.s, now).filter(Boolean); if (!l.length) return [Q.lire(phrase_, now)]; return (Object.keys(a.extra).length ? l.map((x, i) => i === l.length - 1 || l.length === 1 ? { ...x, ...a.extra } : x) : l).map(decouvrir); };

  // ---------- un seul « ! » suffit pour dire important ----------
  // « payer le loyer ! », « ! payer le loyer », « payer le loyer ! demain ». Collé dans un nom (« yahoo! finance »), entre guillemets ou après un « ? », il reste là où il est.
  const lireSans = Q.lire, couperSans = Q.couper;
  function cri(x, now) {
    const s = x.replace(/[\s\u00a0\u202f]+/g, ' ').trim(); let m; if (!s.includes('!') || !/[a-zà-ÿ0-9]/i.test(s)) return null;
    if (/[?][\s!]*$|![\s?]*[?][\s!?]*$/.test(s)) return null;
    if ((m = /^(.*[^\s!])\s*!+$/.exec(s))) return m[1]; if ((m = /^!+\s*(.+)$/.exec(s))) return m[1];
    if ((m = /^(.*[^\s!])\s+!+\s+(.+)$/.exec(s))) { const y = lireSans(m[2], now); return m[1] + (y.seul || y.seulOu || y.seulCran || y.seulRappel ? ' ' : ', ') + m[2]; }
    if ((m = /^(.*[\wà-ÿ])!+,?\s+(.+)$/.exec(s))) { const y = lireSans(m[2], now); if (y.seul || y.seulOu || y.seulCran || y.seulRappel) return m[1] + ' ' + m[2]; }
    return null;
  }
  Q.lire = (phrase, now) => { const s = cri(phrase, now); if (!s) return lireSans(phrase, now); const lu = Q.lire(s, now); return lu.imp === false ? lu : { ...lu, imp: true }; };
  Q.couper = (phrase, now) => {
    if (!phrase.includes('!')) return couperSans(phrase, now); const s = cri(phrase, now), fin = !!s && /!\s*$/.test(phrase);
    // « appeler maman ! acheter du pain » : deux tâches, la première importante
    const l = couperSans(phrase.replace(/\s+!+\s+(?=\S)/g, (m, i) => Q.verbe(phrase.slice(i + m.length)) ? ' !, ' : m), now);
    return l.map(x => { if (!x.sous) return x; const oui = fin && l.length === 1, nom = cri(x.mot || '', now), sous = x.sous.map((y, k) => oui && k === x.sous.length - 1 && cri(y, now) || y); /* à la fin : toute la liste ; après une étape : elle seule */ return { ...x, sous, ...(nom && { mot: nom }), ...((oui || nom) && x.imp !== false && { imp: true }) }; });
  };
})();
