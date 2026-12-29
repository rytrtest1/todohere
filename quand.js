// Lit le jour et l'heure dans une phrase, et rien d'autre.
// lire('appeler le plombier demain matin', maintenant) -> { mot: 'appeler le plombier', q: { j: '2026-12-27', h: '12:00', dit: 'matin' } }
const Quand = (() => {
  const H = 36e5, JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
  const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  const DEBUTS = ['jan', 'fe', 'mar', 'av', 'mai', 'juin', 'juil', 'ao', 'se', 'oc', 'no', 'de'];
  const NB = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10, onze: 11, douze: 12, treize: 13, quatorze: 14, quinze: 15, seize: 16, 'dix-sept': 17, 'dix-huit': 18, 'dix-neuf': 19, vingt: 20, 'vingt et une': 21, 'vingt-et-une': 21, 'vingt-deux': 22, 'vingt-trois': 23, trente: 30, quarante: 40, 'quarante-cinq': 45 };
  const nj = JOURS.join('|'), nn = '\\d{1,3}|' + Object.keys(NB).sort((a, b) => b.length - a.length).join('|');
  const nm = 'janv(?:ier)?|fevr?(?:ier)?|mars|avr(?:il)?|mai|juin|juil(?:let)?|aout|sept(?:embre)?|oct(?:obre)?|nov(?:embre)?|dec(?:embre)?';
  const av = "(?:(avant|avt|av|d'ici|pour|pr|jusqu'a|jusqu'au|au plus tard)\\s+)?", nb = s => /^\d/.test(s) ? +s : NB[s];
  const p2 = n => String(n).padStart(2, '0'), iso = d => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
  const plus = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const de = (j, h) => { const [a, m, d] = j.split('-').map(Number), [x, y] = (h || '23:59').split(':').map(Number); return new Date(a, m - 1, d, x, y); };
  // aujourd'hui, c'est le jour qu'affiche le téléphone, même à 2 h du matin
  const auj = now => new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const ecart = (j, now) => Math.round((de(j, '12:00') - plus(auj(now), 0) - 12 * H) / (24 * H));
  // sans accents ni majuscules, mais de la même longueur que l'original
  const sans = s => Array.from(s, c => { const b = c.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); return b.length === c.length ? b : c; }).join('');
  const PARTIE = { matin: '12:00', midi: '14:00', 'apres-midi': '19:00', aprem: '19:00', soir: '23:30' };
  const partie = m => m && (m = m.replace(/^l'/, '').replace('apres midi', 'apres-midi')) in PARTIE ? { h: PARTIE[m], dit: m === 'apres-midi' || m === 'aprem' ? 'après-midi' : m } : {};
  const pa = "(?:\\s+(?:au\\s+|dans\\s+)?(l'apres[- ]midi|matin|midi|apres[- ]midi|aprem|soir))?";

  // ---------- un moment qui dure : « la première semaine de janvier », « mi-mars », « du 4 au 8 », « à partir du 4 » ----------
  // { du, j } : du premier au dernier jour, et le nom qu'on lui donne. { du, des } : à partir de ce jour-là, sans fin.
  const RANGS = { pr: 1, '1': 1, de: 2, se: 2, '2': 2, tr: 3, '3': 3, qu: 4, '4': 4 }, NOMSR = ['', 'premier', 'deuxième', 'troisième', 'quatrième'], RG = '(premiere?|1(?:ere|re|er)|deuxieme|seconde?|2(?:e|eme|nde?)|troisieme|3(?:e|eme)|quatrieme|4(?:e|eme)|avant[- ]dernier|avant[- ]derniere|derniere?)';
  const rangDe = x => /^avant/.test(x) ? -2 : /^dern/.test(x) ? -1 : RANGS[x.slice(0, 2)] || RANGS[x[0]], leRang = (k, e) => k < 0 ? (k === -2 ? 'avant-' : '') + (e ? 'dernière' : 'dernier') : k === 1 ? 'premi' + (e ? 'ère' : 'er') : NOMSR[k];
  const jm = d => (d.getDate() === 1 ? '1er' : d.getDate()) + ' ' + MOIS[d.getMonth()], lundi = d => plus(d, -((d.getDay() + 6) % 7));
  const paques = y => { const a = y % 19, b = y / 100 | 0, c = y % 100, d = b >> 2, e = b % 4, g = (8 * b + 13) / 25 | 0, h = (19 * a + b - d - g + 15) % 30, i = c >> 2, k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = (a + 11 * h + 19 * l) / 433 | 0, p = h + l - 7 * m; return new Date(y, (p + 90) / 25 - 1 | 0, (p + 33 * ((p + 90) / 25 | 0) + 19) % 32); };
  const AVP = "(?:(avant|avt|d'ici(?: a)?|apres|passe|des|a partir d[eu]|a compter d[eu]|pas avant)\\s+|(pendant|durant|dans(?: le (?:courant|cours) d[eu])?|pour|sur|vers|en|a|au cours d[eu]|courant)\\s+)?(?:la |le |l'|les |au |du )?";
  const MX = "(?:(?:mois d(?:e |'))?(" + nm + ")\\.?(?: prochain)?(?:\\s+(20\\d\\d))?|(?:le |ce |du )?mois (prochain|suivant|d'apres)|(?:le |ce |du )?mois(?:[- ]ci| en cours)?)", MXA = MX.slice(0, -1) + "|(?:l')?annee( prochaine)?)";
  function periode(n, now) {
    const a = auj(now); let m; const E = (r, f) => { const x = new RegExp('(?<![\\w-])' + r + '(?![\\w-])').exec(n); return x && (m = x, f(x)); };
    // le mois dont on parle : le prochain qui n'est pas fini
    const mois = (nom, an, suivant) => { if (nom) { const mo = DEBUTS.findIndex(p => nom.startsWith(p)), y = +an || a.getFullYear(); return { y, mo, libre: !an }; } const d = new Date(a.getFullYear(), a.getMonth() + (suivant ? 1 : 0), 1); return { y: d.getFullYear(), mo: d.getMonth(), libre: false }; };
    const nomMois = M => MOIS[M.mo] + (new Date(M.y, M.mo, 1) - a > 330 * 24 * H ? ' ' + M.y : ''), de_ = x => (/^[aeiouh]/.test(sans(x)) ? 'd’' : 'de ') + x;
    const pose = (M, f) => { let b = f(M.y, M.mo); if (M.libre && b[1] < a) { M.y++; b = f(M.y, M.mo); } return b; };
    // avant la période, dès la période, après la période, ou pendant
    const rend = ([d, f], nom, av) => { const R = { a: m.index, b: m.index + m[0].length }; av = av || '';
      if (/^av/.test(av)) return { ...R, j: iso(d), avant: true }; if (/^d'/.test(av)) return { ...R, j: iso(f), dici: true };
      if (av) { const x = /^(?:ap|pas?se)/.test(av) ? plus(f, 1) : d; return { ...R, j: iso(x), du: iso(x), des: 1 }; }
      if (iso(d) === iso(f)) return { ...R, j: iso(d) }; return { ...R, j: iso(f), du: iso(d), nom }; };
    const pourQuoi = x => x && m[0].startsWith('pour ') && !/^zzz/.test(n) ? { ...x, j: x.du || x.j, du: undefined, nom: undefined, avant: true, reste: true } : x, seulFin = () => /^\s*(?:$|[,.;:)]|(?:a la maison|au travail|au bureau|dehors|chez moi|le matin|le soir|important|urgent))/.test(n.slice(m.index + m[0].length));
    const semaine = d => [lundi(d), plus(lundi(d), 6)], un = d => d && [d, d];
    return E(AVP + RG + '\\s+(semaine|quinzaine|week-?end|we|' + nj + ")\\s+(?:de |du |d')" + MXA, x => {
        const an = /annee(?: prochaine)?$/.test(x[0]), k = rangDe(x[3]), M = an ? { y: a.getFullYear() + (x[8] ? 1 : 0), mo: k < 0 ? 11 : 0, libre: !x[8] } : mois(x[5], x[6], x[7]), quoi = x[4], f = (y, mo) => { const fin = new Date(y, mo + 1, 0), deb = new Date(y, mo, 1);
          if (quoi === 'quinzaine') return k === 1 ? [deb, new Date(y, mo, 15)] : [new Date(y, mo, 16), fin];
          if (quoi === 'semaine') { let b = k > 0 ? semaine(new Date(y, mo, 4 + 7 * (k - 1))) : semaine(new Date(y, mo, fin.getDate() - 3 + 7 * (k + 1))); return [b[0] < deb ? deb : b[0], b[1] > fin ? fin : b[1]]; } // la première : celle qui a le plus de jours dans le mois
          const w = /^we/.test(quoi) ? 6 : JOURS.indexOf(quoi), p = k > 0 ? new Date(y, mo, 1 + (w - deb.getDay() + 7) % 7 + 7 * (k - 1)) : new Date(y, mo, fin.getDate() - (fin.getDay() - w + 7) % 7 + 7 * (k + 1)); return w === 6 && /^we/.test(quoi) ? [p, plus(p, 1)] : [p, p]; };
        let b = pose(M, f); if (!an && !x[5] && !x[7] && b[1] < a) { const d = new Date(M.y, M.mo + 1, 1); M.y = d.getFullYear(); M.mo = d.getMonth(); b = f(M.y, M.mo); } const fem = /^(?:sem|qui)/.test(quoi) ? 'e' : ''; return rend(b, leRang(k, fem) + ' ' + (/^we/.test(quoi) ? 'week-end' : quoi) + ' ' + de_(nomMois(M)), x[1]); })
      || E(AVP + '(?:tout )?(debut|mi|milieu|fin|courant)(?:[- ]+(?:de |du |d\'|le |la |l\')?|\\s+)' + MX, x => {
        const M = mois(x[4], x[5], x[6]), p = x[3][0] === 'm' ? 'mi' : x[3]; if (!x[4] && !x[6] && p === 'fin' || x[1] && /^(?:av|d')/.test(x[1]) && x[4]) return null; if (!x[4] && !x[6]) M.libre = false;
        const f = (y, mo) => p === 'debut' ? [new Date(y, mo, 1), new Date(y, mo, 10)] : p === 'mi' ? [new Date(y, mo, 11), new Date(y, mo, 20)] : p === 'fin' ? [new Date(y, mo, 21), new Date(y, mo + 1, 0)] : [new Date(y, mo, 1), new Date(y, mo + 1, 0)];
        let b = pose(M, f); if (!x[4] && b[1] < a) { const d = new Date(M.y, M.mo + 1, 1); M.y = d.getFullYear(); M.mo = d.getMonth(); b = f(M.y, M.mo); }
        if (x[1] && /^av/.test(x[1]) && p === 'fin') return { a: m.index, b: m.index + m[0].length, j: iso(b[1]), avant: true };
        return rend(b, (p === 'debut' ? 'début ' : p === 'mi' ? 'mi-' : p === 'fin' ? 'fin ' : '') + nomMois(M), x[1]); })
      || E(AVP + "(debut|milieu|fin) de (?:la )?semaine du (\\d{1,2})(?:er)?(?:\\s+(" + nm + "))?", x => { let d = x[5] ? new Date(a.getFullYear(), DEBUTS.findIndex(p => x[5].startsWith(p)), +x[4]) : moisOu(plus(a, -6), +x[4]); if (!d) return null; if (plus(d, 6) < a) d.setFullYear(d.getFullYear() + 1); const l = lundi(d), [i, k] = { debut: [0, 1], milieu: [2, 3], fin: [3, 6] }[x[3]]; return rend([plus(l, i), plus(l, k)], jm(plus(l, i)) + (k - i > 1 ? ' au ' : ' ou ') + jm(plus(l, k)), x[1]); })
      || E(AVP + "semaine (?:du |commencant le )(?:(?:" + nj + ") )?(\\d{1,2})(?:er)?(?: au (\\d{1,2})(?:er)?)?(?:\\s+(" + nm + ")\\.?(?:\\s+(20\\d\\d))?)?", x => {
        const d = x[5] ? new Date(+x[6] || a.getFullYear(), DEBUTS.findIndex(p => x[5].startsWith(p)), +x[3]) : moisOu(plus(a, -6), +x[3]); if (!d) return null; if (x[5] && !x[6] && plus(d, 6) < a) d.setFullYear(d.getFullYear() + 1); const b = semaine(d); return rend(b, 'semaine du ' + jm(b[0]), x[1]); })
      || E('(?:(?:pendant |dans |durant )?les )?(deux|trois) (premieres|dernieres) semaines (?:de |du |d\')' + MX, x => { const M = mois(x[3], x[4], x[5]), k = nb(x[1]); if (!x[3] && !x[5]) M.libre = false; const b = pose(M, (y, mo) => x[2][0] === 'p' ? [new Date(y, mo, 1), new Date(y, mo, 7 * k)] : [plus(new Date(y, mo + 1, 0), 1 - 7 * k), new Date(y, mo + 1, 0)]); return rend(b, x[1] + ' ' + x[2].replace('eres', 'ères') + ' semaines ' + de_(nomMois(M))); })
      || E(AVP + "semaine de (noel|paques|la toussaint)", x => { const f = y => semaine(x[3] === 'noel' ? new Date(y, 11, 25) : x[3] === 'paques' ? plus(paques(y), 1) : new Date(y, 10, 1)); let b = f(a.getFullYear()); if (b[1] < a) b = f(a.getFullYear() + 1); return rend(b, 'semaine du ' + jm(b[0]), x[1]); })
      || E(AVP + "(?:week-?end|we) du (\\d{1,2})(?:er)?(?:(?: et| au|[-/]) ?\\d{1,2})?(?:\\s+(" + nm + ")\\.?(?:\\s+(20\\d\\d))?)?", x => {
        let d = x[4] ? new Date(+x[5] || a.getFullYear(), DEBUTS.findIndex(p => x[4].startsWith(p)), +x[3]) : moisOu(a, +x[3]); if (!d) return null; if (x[4] && !x[5] && d < a) d.setFullYear(d.getFullYear() + 1); d = d.getDay() === 0 ? plus(d, -1) : plus(d, (6 - d.getDay() + 7) % 7); return rend([d, plus(d, 1)], 'week-end du ' + jm(d), x[1]); })
      || E(AVP + "(debut|milieu|mi|courant)(?: |-)(?:de |d')?(?:la )?semaine( prochaine)?", x => { let l = plus(lundi(a), x[4] ? 7 : 0); const f = () => x[3] === 'debut' ? [l, plus(l, 1)] : x[3] === 'courant' ? [l, plus(l, 6)] : [plus(l, 2), plus(l, 3)]; if (f()[1] < a) l = plus(l, 7); return rend(f(), x[3] === 'courant' ? 'semaine du ' + jm(l) : f()[0].getMonth() === f()[1].getMonth() ? f()[0].getDate() + ' ou ' + jm(f()[1]) : jm(f()[0]) + ' ou ' + jm(f()[1]), x[1]); })
      || E("(?:dans |pendant |au )?(?:le )?(?:courant|cours) de (?:la )?semaine( prochaine)?", x => { const l = plus(lundi(a), x[1] ? 7 : 0); return rend([l < a ? a : l, plus(l, 6)], 'semaine du ' + jm(l)); })
      || E("(?:en |a la )?fin de (?:la )?semaine prochaine", () => { const l = plus(lundi(a), 7); return rend([plus(l, 3), plus(l, 6)], 'du ' + jm(plus(l, 3)) + ' au ' + jm(plus(l, 6))); })
      || E("(?:pendant |dans )?(?:la )?semaine (?:d'apres|suivante)(?: la semaine prochaine)?|(?:la )?semaine (?:d')?apres la semaine prochaine|semaine en huit", () => { const l = plus(lundi(a), 14); return rend(semaine(l), 'semaine du ' + jm(l)); })
      || E('(?:le )?(' + nj + ')(?: matin| soir| apres-midi)? (?:de )?(?:la )?semaine (prochaine|d\'apres|suivante)', x => rend(un(plus(lundi(a), (x[2] === 'prochaine' ? 7 : 14) + (JOURS.indexOf(x[1]) + 6) % 7)), ''))
      || E('(avant |pour )?(?:le )?(\\d{1,2})(?:er)? (?:du |de )?mois (?:prochain|suivant)', x => rend(un(new Date(a.getFullYear(), a.getMonth() + 1, +x[2])), '', /^av/.test(x[1] || '') ? 'avant' : ''))
      || E("(?:(?:entre )(?:le )?|du |de |le |les )(\\d{1,2})(?:er)?(?:\\s+(" + nm + "))?\\s+(et|au|a|ou)\\s+(?:le )?(\\d{1,2})(?:er)?(?:\\s+(" + nm + ")\\.?(?:\\s+(20\\d\\d))?|(?= inclus|[,.]|$))", x => {
        if (!x[5] && !/^(?:entre|du)/.test(x[0]) || /^(?:de|le|les) /.test(x[0]) && x[3] === 'a') return null; const dec = (jo, mo, y) => mo < 0 ? moisOu(a, jo) : new Date(y, mo, jo), M = z => z ? DEBUTS.findIndex(p => z.startsWith(p)) : -1; let y = +x[6] || a.getFullYear(), f = dec(+x[4], M(x[5]), y); if (!f) return null; if (!x[6] && f < a) f = dec(+x[4], M(x[5]), ++y);
        let d = x[2] ? new Date(f.getFullYear(), M(x[2]), +x[1]) : new Date(f.getFullYear(), f.getMonth(), +x[1]); if (d > f) d = x[2] ? new Date(d.getFullYear() - 1, d.getMonth(), d.getDate()) : new Date(f.getFullYear(), f.getMonth() - 1, +x[1]); if (f - d > 200 * 24 * H) return null;
        const g = d.getMonth() === f.getMonth() ? (d.getDate() === 1 ? '1er' : d.getDate()) : jm(d); return rend([d, f], x[3] === 'ou' || plus(d, 1) >= f ? g + (x[3] === 'ou' ? ' ou ' : ' et ') + jm(f) : 'du ' + g + ' au ' + jm(f)); })
      // la saison, l'année, les vacances, la rentrée
      || E(AVP + "(?:cet |ce |cette )?(ete|hiver|automne|printemps)( prochain)?", x => { if (!x[1] && !x[2] && !/^(?:cet|ce|l'|au |a l')/.test(x[0]) && !x[4]) return null; if (TENU.test(n)) return null; const [mo, jo, mf, jf] = { e: [5, 21, 8, 21], h: [11, 21, 2, 19], a: [8, 22, 11, 20], p: [2, 20, 5, 20] }[x[3][0]], f = y => [new Date(y, mo, jo), new Date(mf < mo ? y + 1 : y, mf, jf)]; let y = a.getFullYear() - 1; while (f(y)[1] < a) y++; return pourQuoi(rend(f(y), { e: 'été', h: 'hiver', a: 'automne', p: 'printemps' }[x[3][0]], x[1])); })
      || E("(?:(avant|pour|apres|a|des) )la rentree", x => { const hiver = a.getMonth() === 11 || a.getMonth() === 0 && a.getDate() < 6, y = a.getFullYear() + (hiver && a.getMonth() === 11 || !hiver && a.getMonth() > 8 ? 1 : 0), d = hiver ? lundi(new Date(y, 0, 8)) : new Date(y, 8, 1); return rend([d, plus(d, hiver ? 6 : 14)], 'rentrée', /^(?:av|ap|des)/.test(x[1]) ? x[1] : ''); })
      || E("(?:(avant|apres|pendant|durant|des) )les vacances(?: de noel| d'hiver| d'ete| scolaires)?", x => { const h = /noel/.test(x[0]) || !/d'/.test(x[0]) && (a.getMonth() === 11 || a.getMonth() === 0 && a.getDate() < 6), e = /ete/.test(x[0]) || !/d'/.test(x[0]) && a.getMonth() > 4 && a.getMonth() < 8; if (!h && !e) return null; let y = a.getFullYear() - (h ? 1 : 0); const f = y => h ? [new Date(y, 11, 19), new Date(y + 1, 0, 3)] : [new Date(y, 6, 1), new Date(y, 7, 31)]; while (f(y)[1] < a) y++; return rend(f(y), h ? 'vacances de Noël' : 'vacances d’été', /^(?:av|ap|des)/.test(x[1]) ? x[1] : ''); })
      || E(AVP + "(?:(debut|mi|fin|courant)[- ](?:de |d')?)?(?:(?:l')?(20\\d\\d)|(?:l'|de l'|cette )?annee( prochaine|-ci)?)(?!\\s*(?:€|euros|km|m\\b))", x => {
        if (!x[1] && !x[3] && !/^(?:en|dans|courant)/.test(x[2] || '') && !/^(?:cette annee|l'annee prochaine)/.test(x[0]) || TENU.test(n)) return null; let y = +x[4] || a.getFullYear() + (x[5] === ' prochaine' ? 1 : 0); const p = x[3], f = y => p === 'debut' ? [new Date(y, 0, 1), new Date(y, 2, 31)] : p === 'fin' ? [new Date(y, 9, 1), new Date(y, 11, 31)] : p === 'mi' ? [new Date(y, 4, 1), new Date(y, 7, 31)] : [new Date(y, 0, 1), new Date(y, 11, 31)]; if (!x[4] && f(y)[1] < a) y++; if (f(y)[1] < a) return null;
        return rend(f(y), (p === 'debut' ? 'début ' : p === 'mi' ? 'mi-' : p === 'fin' ? 'fin ' : '') + y, x[1]); })
      // un mois entier : « en janvier », « courant mars », « le mois prochain ». « Poser ma semaine en mars » : là, le mois appartient à la chose
      || E("(?:(avant|avt|d'ici|apres|des|a partir d[eu]|pas avant) (?:le |la )?|(?:(?:en|courant|sur|pour|pendant|durant)(?: le)?|au|dans le|le) )?" + MX, x => {
        if (!x[2] && !x[4] || /^(?:av|d')/.test(x[1] || '') && x[2]) return null; if (x[2] && !x[1] && !/^(?:en|courant|au mois|dans le mois|pendant|durant|pour|sur)/.test(x[0]) && !/prochain/.test(x[0])) return null; if (TENU.test(n) || /\d\s*$/.test(n.slice(0, m.index))) return null;
        const M = mois(x[2], x[3], x[4]), b = pose(M, (y, mo) => [new Date(y, mo, 1), new Date(y, mo + 1, 0)]); return seulFin() ? pourQuoi(rend(b, nomMois(M), x[1])) : null; })
      // les fêtes qui bougent
      || E("(?:(avant|pour|apres|a|au|le|la|des) )(?:le |la |les )?(lundi de paques|paques|(?:jeudi de l')?ascension|(?:lundi de )?pentecote|fete des meres|fete des peres|epiphanie|chandeleur)", x => {
        const f = y => { const p = paques(y), z = x[2]; if (z === 'paques') return p; if (/lundi de paques/.test(z)) return plus(p, 1); if (/ascension/.test(z)) return plus(p, 39); if (/pentecote/.test(z)) return plus(p, /lundi/.test(z) ? 50 : 49); if (z === 'epiphanie') return new Date(y, 0, 6); if (z === 'chandeleur') return new Date(y, 1, 2);
          if (/peres/.test(z)) { const d = new Date(y, 5, 1); return plus(d, (7 - d.getDay()) % 7 + 14); } const d = new Date(y, 4, 31), e = plus(d, -d.getDay()); return iso(e) === iso(plus(p, 49)) ? plus(e, 7) : e; };
        let d = f(a.getFullYear()); if (d < a) d = f(a.getFullYear() + 1); return pourQuoi(rend(un(d), '', /^(?:av|ap|des)/.test(x[1]) ? x[1] : '')); })
      // « à partir du 4 », « après mardi », « dès lundi » : la même date, sans fin
      || E("(a partir d[eu']|a compter d[eu]|des|apres(?!-| ?demain)|pas avant)(?!-) ?(?=(?:le |la |les |l')?(.+))", x => { const deb = m.index, lg = m[0].length, suite = n.slice(deb + lg), av = x[1], le = /d[u]$/.test(av); let dec = le ? 3 : 0, y = jour(le ? 'le ' + suite : suite, now); if (!y) { y = jour('a ' + suite.trim(), now); dec = 2 - (suite.length - suite.trimStart().length); } m = x; if (!y || n.slice(deb + lg, deb + lg + y.a).trim() && !/d[u]$/.test(av) || y.a > 3 || y.du || y.dit && !/week/.test(y.dit)) return null;
        const d = /^(?:ap|pas?se)/.test(av) ? plus(de(y.j, '12:00'), 1) : de(y.j, '12:00'); return { a: deb, b: deb + lg + y.b - dec, j: iso(d), du: iso(d), des: 1 }; });
  }
  const TENU = /^(?:poser|reserver|preparer|organiser|prevoir|planifier|louer|budgeter|chercher|trouver|regarder|comparer)(?![\w-])/;
  function jour(n, now) {
    const lu = periode(n, now); if (lu) return lu;
    const a = auj(now), civil = new Date(now.getFullYear(), now.getMonth(), now.getDate()); let m;
    const essai = (r, f) => { const x = new RegExp('(?<![\\w-])' + r + '(?![\\w-])').exec(n); return x && (m = x, f(x)); };
    const ok = (d, mot, x) => d && ({ a: m.index, b: m.index + m[0].length, j: iso(d), avant: /^av/.test(mot || ''), dici: !!mot && !/^(av|p)/.test(mot), ...x });
    const futur = (mo, jo, an) => { if (jo < 1 || jo > 31) return null; let d = new Date(an || a.getFullYear(), mo, jo); if (d.getMonth() !== mo) return null; if (!an && d < a) d = new Date(a.getFullYear() + 1, mo, jo); return d; };
    return essai(av + '(ce matin|ce midi|cet apres[- ]midi|cette apres[- ]midi|cet aprem|ce soir)', x => ok(civil, x[1], { ce: 1, ...partie(x[2].replace(/^\w+ /, '')) }))
      || essai('cette nuit', () => ok(now.getHours() < 6 ? civil : plus(civil, 1), null, { h: '06:00', dit: 'nuit' }))
      || essai("tout a l'heure", () => { const f = new Date(+now + 4 * H); return ok(f, null, { h: p2(f.getHours()) + ':' + p2(f.getMinutes()), dit: 'heure' }); })
      || essai(av + "(?:aujourd'hui|dans la journee)", x => ok(a, x[1]))
      || essai(av + "(?:le\\s+)?(\\d{1,2})/(\\d{1,2})(?:/(\\d{2,4}))?", x => +x[3] <= 12 && +x[3] ? ok(futur(x[3] - 1, +x[2], x[4] ? +x[4] % 2000 + 2000 : 0), x[1]) : null)
      || essai(av + '(?:(?:le|au)\\s+)?(?:(?:' + nj + ')\\s+)?(\\d{1,2})(?:er)?\\s+(' + nm + ')\\.?(?:\\s+(20\\d\\d))?' + pa, x => ok(futur(DEBUTS.findIndex(p => x[3].startsWith(p)), +x[2], +x[4] || 0), x[1], partie(x[5])))
      // un mois sans jour, seulement comme limite : « avant mars », « d'ici fin janvier ». « En mars » fait souvent partie de la chose (« poser ma semaine en mars »)
      || essai("(avant|avt|d'ici)\\s+(?:(?:la |le )?(debut|mi|fin)[ -](?:de )?)?(" + nm + ")(?:\\s+(20\\d\\d))?", x => { const mo = DEBUTS.findIndex(p => x[3].startsWith(p)), t = x[1][0] === 'a' ? 'avant' : "d'ici", an = +x[4] || 0; if (x[2] !== 'fin') return ok(futur(mo, x[2] === 'mi' ? 15 : 1, an), t); const y = an || a.getFullYear() + (new Date(a.getFullYear(), mo + 1, 0) < a ? 1 : 0); return ok(new Date(y, mo + 1, 0), t); })
      || essai(av + '(?:le\\s+)?(?:' + nj + ')\\s+(\\d{1,2})(?!\\s*(?:h|:|min|euro|€))', x => ok(moisOu(a, +x[2]), x[1]))
      || essai(av + "(?:a\\s+|le\\s+|la\\s+|au\\s+)?(noel|reveillon|nouvel an|jour de l'an|saint[- ]valentin|halloween|toussaint)", x => x[1] || /^(a|le|la|au) /.test(x[0]) ? ok(futur(...{ n: [11, 25], r: [11, 24], u: [11, 31], j: [0, 1], s: [1, 14], h: [9, 31], t: [10, 1] }[x[2] === 'nouvel an' ? 'u' : x[2][0]]), x[1]) : null)
      || essai(av + 'apres[- ]demain' + pa, x => ok(plus(a, 2), x[1], partie(x[2])))
      || essai(av + 'demain' + pa, x => ok(plus(a, 1), x[1], partie(x[2])))
      || essai("(?<!(?<![\\w-])(?:mon|ton|son|mes|tes|ses|un|notre|votre|leur|quel) )" + av + '(?:le\\s+|ce\\s+)?(' + nj + ')(?:\\s+(prochain|en huit))?' + pa, x => { let k = (JOURS.indexOf(x[2]) - a.getDay() + 7) % 7 || 7; if (x[3] === 'en huit') k += 7; return ok(plus(a, k), x[1], partie(x[4])); })
      || essai("(?:(d'ici|sous)|dans)\\s+(?:a\\s+)?(" + nn + ')\\s+(jour|semaine|mois)s?', x => { const k = nb(x[2]); return ok(x[3] === 'mois' ? new Date(a.getFullYear(), a.getMonth() + k, a.getDate()) : plus(a, k * (x[3] === 'semaine' ? 7 : 1)), x[1]); })
      || essai(av + '(?:ce |le )?(?:week-?end|we)(?: prochain)?', x => { const s = a.getDay() === 0 ? 0 : 7 - a.getDay(); return x[1] === 'avant' ? ok(plus(a, s - 1 > 0 ? s - 1 : 6), 'avant') : ok(plus(a, s), null, { dit: 'week-end' }); })
      || essai("(?:avant la |d'ici la |en |a la )?fin de (?:la )?semaine|cette semaine|dans la semaine", () => ok(plus(a, (7 - a.getDay()) % 7), "d'ici"))
      || essai(av + '(?:la )?semaine prochaine', x => ok(plus(a, ((1 - a.getDay() + 7) % 7 || 7) + (x[1] === 'avant' ? 0 : 6)), x[1] === 'avant' ? 'avant' : "d'ici"))
      || essai("(?:avant |d'ici |pour |a |en )?(?:la )?fin (?:du|de) mois|ce mois(?:[- ]ci)?|dans le mois", () => ok(new Date(a.getFullYear(), a.getMonth() + 1, 0), "d'ici"))
      || essai(av + '(?:le|au)\\s+(\\d{1,2})(?:er)?(?!\\s*(?:h|:|/|,\\d|%|euro|€|min|eme|e\\b|rue|bis))', x => ok(moisOu(a, +x[2]), x[1]));
  }
  const moisOu = (a, jo) => { if (jo < 1 || jo > 31) return null; for (let k = 0; k < 4; k++) { const d = new Date(a.getFullYear(), a.getMonth() + k, jo); if (d.getDate() === jo && d >= a) return d; } return null; };

  function heure(n) {
    let m = /(?<![\w,.\/-])(?:de |entre )?(\d{1,2}) ?h ?(\d\d)?(?: ?(?:a|et|-) ?(?:\d{1,2} ?h ?(?:\d\d)?|minuit|midi))(?!\w)/.exec(n);
    if (m && +m[1] < 24) return { a: m.index, b: m.index + m[0].length, h: p2(m[1]) + ':' + (m[2] || '00') };
    const x = /(?:(?<![\w-])(avant|avt|a|vers|des|pour|jusqu'a)\s+)?(?<![\w,.\/-])([01]?\d|2[0-3]) ?(?:h(?:eures?)?|:) ?([0-5]\d)?(?![\w'])/.exec(n);
    if (x && !/(?<![\w-])(?:de|dure|pendant|en|dans|toutes les) $/.test(n.slice(0, x.index)) && (!/^\s*(?:de |d')/.test(n.slice(x.index + x[0].length)) || x[1] === 'a' && /^\s*(?:de |d')(?:me |te |se |s'|m'|l'|la |le |les |lui |leur |bien |penser )?[a-z]+(?:er|ir|re|oir)(?![\w-])/.test(n.slice(x.index + x[0].length)))) if (x[1] || x[3] || +x[2] > 4) return { a: x.index, b: x.index + x[0].length, h: p2(x[2]) + ':' + (x[3] || '00'), avant: /av|jusqu/.test(x[1]) };
    if ((m = new RegExp("(?<![\\w-])(avant|a|vers|pour)\\s+(" + nn + ')\\s+heures?(?:\\s+(et demie|et quart|' + nn + '))?(?![\\w-])').exec(n)) && nb(m[2]) < 24) return { a: m.index, b: m.index + m[0].length, h: p2(nb(m[2])) + ':' + (!m[3] ? '00' : m[3] === 'et demie' ? '30' : m[3] === 'et quart' ? '15' : p2(nb(m[3]))), avant: m[1] === 'avant' };
    if ((m = /(?<![\w-])(avant|a|vers)\s+(midi|minuit)(?![\w-])/.exec(n))) return { a: m.index, b: m.index + m[0].length, h: m[2] === 'midi' ? '12:00' : '23:59', avant: m[1] === 'avant' };
    return null;
  }

  const REVIENT = new RegExp('(?<![\\w-])(?:chaque (?:jour|matin|midi|soir|nuit|semaine|mois|annee|' + nj + ')|tous les (?:jours|matins|midis|soirs|mois|ans|\\d|deux|trois|' + nj + ')|toutes les (?:nuits|semaines|heures|\\d|deux|trois))');
  // ---------- ce qui revient ----------
  // { sem: [1, 4], n: 1 } chaque lundi et jeudi · { jours: 3 } tous les 3 jours, comptés depuis la dernière fois
  // { mois: 1, le: 5 } le 5 de chaque mois · { ans: 1, le: '03-14' } chaque année
  // « le lundi à 16 h, le mardi à 18 h et le mercredi à midi » : une seule tâche, une heure par jour
  const lireH = x => { let m; if (!x) return null; if (/midi/.test(x)) return '12:00'; if (/minuit/.test(x)) return '23:59'; if ((m = /(\d{1,2}) ?(?:h(?:eures?)?|:) ?(\d\d)?/.exec(x))) return +m[1] < 24 ? p2(m[1]) + ':' + (m[2] || '00') : null; m = new RegExp('(' + nn + ') heures?(?: (et demie|et quart|' + nn + '))?').exec(x); return m && nb(m[1]) < 24 ? p2(nb(m[1])) + ':' + (!m[2] ? '00' : m[2] === 'et demie' ? '30' : m[2] === 'et quart' ? '15' : p2(nb(m[2]))) : null; };
  const HEURE = '(?:a |vers |pour )?(?:\\d{1,2} ?(?:h(?:eures?)?|:)(?: ?\\d\\d(?!\\d))?|midi(?: et demi)?|minuit|(?:' + nn + ') heures?(?: (?:et demie|et quart|' + nn + '))?)(?![\\w])';
  function plusieurs(n) {
    const J = '(?:(?:tous les|chaque|les|le) )?(?:' + nj + ')s?(?![\\w-])(?! \\d{1,2}(?! ?h| ?:| ?\\d))(?: (?:matin|midi|soir|apres[- ]midi|aprem)(?![\\w-]))?', apres = J + '(?: ' + HEURE + ')?', sep = '(?: ?, ?(?:et |puis )?| et | puis | ; | )';
    let m = new RegExp('(?<![\\w-])' + apres + '(?:' + sep + apres + ')+').exec(n), avant = false;
    const m2 = new RegExp('(?<![\\w-])' + HEURE + ' ' + J + '(?:' + sep + HEURE + ' ' + J + ')+').exec(n);
    if (m2 && (!m || m2.index < m.index)) { m = m2; avant = true; }
    if (!m) return null;
    const bouts = [...m[0].matchAll(new RegExp(avant ? '(' + HEURE + ') (' + J + ')' : '(' + J + ')(?: (' + HEURE + '))?', 'g'))].map(x => avant ? [x[2], x[1]] : [x[1], x[2]]).map(([j, h]) => ({ mot: j, j: JOURS.findIndex(d => j.includes(d)), h: lireH(h), p: (/(matin|midi|soir|apres[- ]midi|aprem)$/.exec(j) || [])[1] }));
    const memes = bouts.every(b => !b.h && b.p === bouts[0].p) ? bouts[0].p : null;
    if (!memes) bouts.forEach(b => { if (!b.h && b.p) b.h = { matin: '09:00', midi: '12:00', soir: '19:00' }[b.p] || '14:00'; });
    for (let i = bouts.length - 2; i >= 0; i--) if (!bouts[i].h) bouts[i].h = bouts[i + 1].h; // « lundi et mardi à 16 h »
    for (let i = 1; i < bouts.length; i++) if (!bouts[i].h) bouts[i].h = null;
    if (/(?<![\w-])(?:avant|d'ici|pour|jusqu'a|jusqu'au|au|du|de) $/.test(n.slice(0, m.index)) || /^ ?(?:sur (?:deux|2)|prochain)/.test(n.slice(m.index + m[0].length))) return null;
    const sem = [...new Set(bouts.map(b => b.j))].sort((p, q) => (p || 7) - (q || 7)), hj = {}; bouts.forEach(b => { if (b.h && !hj[b.j]) hj[b.j] = b.h; });
    const heures = [...new Set(Object.values(hj))], une = heures.length === 1 && Object.keys(hj).length === sem.length;
    // « le lundi », « les lundis » : une habitude. « lundi et mardi » : ces jours-là, une fois chacun.
    const habitude = bouts.some(b => /^(?:tous|chaque|les|le) /.test(b.mot) || /dis(?: |$)|dimanches/.test(b.mot)) || /(?:toutes les|chaque) semaines?/.test(n);
    return { a: m.index, b: m.index + m[0].length, r: { sem, n: 1, ...(heures.length && !une ? { hj } : {}), ...(habitude ? {} : { fois: sem.length }) }, h: une ? heures[0] : null, partie: memes };
  }
  const PARTIES = 'matins?|midis?|soirs?|apres[- ]midis?|nuits?';
  function repete(n) {
    let m; const R = (r, x) => ({ a: m.index, b: m.index + m[0].length, r, ...x }), N = x => x ? nb(x) : 1, lj = '(?:' + nj + ')s?';
    const jours = x => [...new Set(x.match(new RegExp(nj, 'g')).map(d => JOURS.indexOf(d)))].sort((p, q) => (p || 7) - (q || 7));
    const W = r => (m = new RegExp('(?<![\\w-])' + r + '(?![\\w-])').exec(n));
    if (W('un (' + nj + ') sur (' + nn + ')') || W('(?:tous les |chaque |le )?(' + nj + ')s? sur (' + nn + ')')) return R({ sem: jours(m[1]), n: nb(m[2]) });
    if (W('un week-?end sur (' + nn + ')')) return R({ sem: [6], n: nb(m[1]), we: 1 });
    if (W('une semaine sur (' + nn + ')')) return R({ jours: 7 * nb(m[1]) });
    if (W('un jour sur (' + nn + ')')) return R({ jours: nb(m[1]) });
    if (W('(?:le |tous les |chaque )?(premier|1er|deuxieme|2e|troisieme|3e|quatrieme|4e|dernier)s? (' + nj + ')s? (?:du mois|de chaque mois|de tous les mois|du mois prochain)')) return R({ mois: 1, rang: { p: 1, '1': 1, d: 2, '2': 2, t: 3, '3': 3, q: 4, '4': 4 }[m[1] === 'dernier' ? '' : m[1][0]] || -1, j: jours(m[2])[0] });
    if ((m = null, W('(?:toutes les (' + nn + ') semaines|une semaine sur (' + nn + ')) (?:le |les )?(' + nj + ')s?'))) return R({ sem: jours(m[3]), n: nb(m[1] || m[2]) });
    const pl = plusieurs(n); if (pl && (pl.r.hj || pl.r.fois || !/^(?:tous|chaque)/.test(n.slice(pl.a)))) return pl;
    if (W('(?:tous les jours|chaque jour) sauf (?:le |les )?(' + lj + '(?:(?:,| et)(?: le| les)? ' + lj + ')*)')) { const s = jours(m[1]); return R({ sem: [1, 2, 3, 4, 5, 6, 0].filter(d => !s.includes(d)), n: 1 }); }
    if (W('du lundi au vendredi') || W('(?:tous les jours|chaque jour) (?:de la semaine|ouvres?|de semaine)')) return R({ sem: [1, 2, 3, 4, 5], n: 1 });
    if (W('(?:tous les |chaque |les )(' + lj + '(?:(?:,| et)(?: le| les| chaque| tous les)? ' + lj + ')*)(?: (' + PARTIES + '))?') && (/^(tous|chaque)/.test(m[0]) || /dis\b|dimanches/.test(m[1]))) return R({ sem: jours(m[1]), n: 1 }, { partie: m[2] });
    if (W('(?<!(?:avant|pour|d\'ici|jusqu\'a|des) )le (' + nj + ')(?: (' + PARTIES + '))?(?! (?:prochain|en huit|dernier|\\d{1,2}(?! ?h| ?:)))') && !/(?<![\w-])(?:rdv|rendez-vous|dentiste|docteur|medecin|ophtalmo|kine|train|avion|vol|concert|mariage|match|entretien|examen|partiel)(?![\w-])/.test(n)) return R({ sem: jours(m[1]), n: 1 }, { partie: m[2] });
    if (W('(?:tous les|chaque) week-?ends?')) return R({ sem: [6], n: 1, we: 1 });
    if (W('(?:le |tous les )(\\d{1,2})(?:er)? (?:de chaque mois|du mois|de tous les mois)')) return R({ mois: 1, le: +m[1] });
    if (W('(?:tous les|chaque) (' + PARTIES + ')') || W('toutes les (nuits)')) return R({ jours: 1 }, { partie: m[1] });
    if (W('(?:tous les(?: (' + nn + '))? jours|chaque jour|quotidiennement|une fois par jour|1 fois par jour)')) return R({ jours: N(m[1]) });
    if (W('(?:toutes les(?: (' + nn + '))? semaines|chaque semaine|une fois par semaine|1 fois par semaine)')) return R({ jours: 7 * N(m[1]) });
    if (W('(?:tous les(?: (' + nn + '))? mois|chaque mois|une fois par mois|1 fois par mois)')) return R({ mois: N(m[1]) });
    if (W('(?:tous les(?: (' + nn + '))? ans|toutes les(?: (' + nn + '))? annees|chaque annee|une fois par an)')) return R({ ans: N(m[1] || m[2]) });
    return null;
  }
  const bout = (a, mo, jo) => new Date(a, mo, Math.min(jo, new Date(a, mo + 1, 0).getDate())); // le 31 d'un mois court : le dernier jour
  const rang = (a, mo, r) => { if (r.rang > 0) { const d = new Date(a, mo, 1); return plus(d, (r.j - d.getDay() + 7) % 7 + 7 * (r.rang - 1)); } const d = new Date(a, mo + 1, 0); return plus(d, -((d.getDay() - r.j + 7) % 7)); };
  // la première date de la règle à partir d'un jour, ce jour compris
  function depuis(r, d) {
    if (r.sem) { for (let k = 0; k < 7; k++) { const x = plus(d, k); if (r.sem.includes(x.getDay())) return x; } }
    if (r.rang) { const x = rang(d.getFullYear(), d.getMonth(), r); return x >= d ? x : rang(d.getFullYear(), d.getMonth() + 1, r); }
    if (r.le && r.mois) { const x = bout(d.getFullYear(), d.getMonth(), r.le); return x >= d ? x : bout(d.getFullYear(), d.getMonth() + 1, r.le); }
    if (r.le && r.ans) { const [mo, jo] = r.le.split('-').map(Number), x = bout(d.getFullYear(), mo - 1, jo); return x >= d ? x : bout(d.getFullYear() + 1, mo - 1, jo); }
    return d;
  }
  // la fois d'après, une fois celle-ci faite
  function apres(t, le) {
    const r = t.r, f = auj(new Date(le)), prevu = de(t.q.j, '00:00'), d = f > prevu ? f : prevu;
    if (r.jours) return plus(f, r.jours);
    if (r.sem && r.n > 1) return plus(prevu, 7 * r.n * Math.max(1, Math.ceil((f - prevu + 36e5) / (7 * r.n * 24 * H))));
    if (r.rang) return depuis(r, plus(d, 1));
    if (r.sem) return depuis(r, plus(d, 1));
    if (r.le) { if (r.mois > 1) return bout(d.getFullYear(), d.getMonth() + r.mois, r.le); return depuis(r, plus(d, 1)); }
    return r.mois ? bout(f.getFullYear(), f.getMonth() + r.mois, f.getDate()) : bout(f.getFullYear() + r.ans, f.getMonth(), f.getDate());
  }
  // faite hier : elle revient. Pas faite : on n'en doit jamais qu'une, la plus récente.
  const a = (t, d) => { const j = typeof d === 'string' ? d : iso(d), h = t.r.hj && t.r.hj[de(j, '12:00').getDay()], q = { ...t.q, j }; if (t.r.hj) { delete q.dit; if (h) q.h = h; else delete q.h; } return q; };
  const finie = (t, d) => t.r.fin && iso(d) > t.r.fin || t.r.fois === 1; // la dernière fois
  const decaler = (t, avant) => {
    if (!t.al || !avant || !t.q) return; const memes = avant.h && !avant.dit && t.q.h && !t.q.dit, x = q => de(q.j, memes ? q.h : '12:00'), e = +x(t.q) - +x(avant); if (!e) return;
    const jours = Math.round((de(t.q.j, '12:00') - de(avant.j, '12:00')) / (24 * H)), d = de(iso(plus(de(t.al.j, '12:00'), jours)), t.al.h); if (memes && t.al.j === avant.j) d.setTime(+d + e - (de(t.q.j, '12:00') - de(avant.j, '12:00')));
    t.al = { ...t.al, j: iso(d), h: p2(d.getHours()) + ':' + p2(d.getMinutes()) };
  };
  // « pour le 15 janvier, rappelle-le-moi tous les jours » : la tâche revient chaque jour jusque-là. « but » garde sa vraie date, c'est elle qu'on lit.
  const vue = t => t.r && t.r.but ? { ...t, q: t.r.but, r: null } : t;
  function versLe(but, r, now) { const a = iso(auj(now)), d = iso(depuis(r, auj(now))), { hj, fin: _, ...x } = r, fin = but.avant && !but.h ? iso(plus(de(but.j, '12:00'), -1)) : but.j; return fin <= a || d > fin ? { q: but, r: null } : { q: { j: d }, r: { ...x, fin, but } }; }
  // sa date change, elle continue de revenir ; sans date, elle revient sans fin
  function changer(t, q, now = new Date()) { if (!t.r || !t.r.but) return { q, r: null }; const { but, fin, ...r } = t.r; if (!q) return { q: t.q, r }; const a = versLe(q, r, now); return a.r && t.q.j <= q.j ? { q: t.q, r: a.r } : a; }
  function renouveler(t, now) { const q = t.q && { ...t.q }; suivante(t, now); decaler(t, q); }
  function suivante(t, now) {
    if (!t.r || !t.q) return;
    if (t.fait) { if (iso(auj(new Date(t.fait))) === iso(auj(now))) return; const d = apres(t, t.fait); if (finie(t, d)) return; t.q = a(t, d); if (t.r.fois) t.r = { ...t.r, fois: t.r.fois - 1 }; t.fait = null; if (t.sous && (!t.r.but || t.sous.every(x => x.f))) t.sous.forEach(x => { x.f = 0; }); delete t.fixe; }
    if (t.r.jours > 1 && !t.r.but || !t.r.jours && !t.r.sem && !t.r.le && !t.r.rang) return;
    const ce = iso(auj(now)); for (let k = 0; k < 400; k++) { const p = de(t.q.j, '00:00'), d = t.r.jours ? plus(p, t.r.jours) : t.r.sem && t.r.n > 1 ? plus(p, 7 * t.r.n) : depuis(t.r, plus(p, 1)); if (iso(d) > ce || finie(t, d)) break; t.q = a(t, d); if (t.r.fois) t.r = { ...t.r, fois: t.r.fois - 1 }; delete t.fixe; }
  }
  const liste = l => l.length > 1 ? l.slice(0, -1).join(', ') + ' et ' + l[l.length - 1] : l[0];
  const direRegle = (r, dit, h) => direSeule(r, dit) + (h ? ' ' + h : '') + (r.fin && !r.but ? ', jusqu’au ' + (+r.fin.slice(8) === 1 ? '1er' : +r.fin.slice(8)) + ' ' + MOIS[+r.fin.slice(5, 7) - 1] : '');
  function direSeule(r, dit) {
    if (r.hj) return (r.fois ? '' : 'chaque ') + liste(r.sem.map(j => JOURS[j] + (r.hj[j] ? ' ' + lh(r.hj[j]) : '')));
    if (r.fois) return liste(r.sem.map(j => JOURS[j]));
    if (r.rang) return 'le ' + (r.rang < 0 ? 'dernier' : ['premier', 'deuxième', 'troisième', 'quatrième'][r.rang - 1]) + ' ' + JOURS[r.j] + ' du mois';
    if (r.sem) { const c = r.sem.join(); const sur = r.n > 1 ? ' sur ' + (['', '', 'deux', 'trois', 'quatre'][r.n] || r.n) : ''; return r.we ? (sur ? 'un week-end' + sur : 'chaque week-end') : sur ? 'un ' + liste(r.sem.map(j => JOURS[j])) + sur : c === '1,2,3,4,5' ? 'du lundi au vendredi' : r.sem.length === 6 ? 'chaque jour sauf ' + JOURS[[0, 1, 2, 3, 4, 5, 6].find(j => !r.sem.includes(j))] : 'chaque ' + liste(r.sem.map(j => JOURS[j])) + (dit ? ' ' + dit : ''); }
    if (r.jours) return r.jours === 1 ? 'chaque jour' : r.jours === 7 ? 'chaque semaine' : r.jours % 7 ? 'tous les ' + r.jours + ' jours' : 'toutes les ' + r.jours / 7 + ' semaines';
    if (r.mois) return r.le ? 'le ' + (r.le === 1 ? '1er' : r.le) + (r.mois > 1 ? ', tous les ' + r.mois + ' mois' : ' de chaque mois') : r.mois === 1 ? 'chaque mois' : 'tous les ' + r.mois + ' mois';
    return r.ans === 1 ? 'chaque année' : 'tous les ' + r.ans + ' ans';
  }
  const direJour = (t_, now, t = vue(t_)) => !t.q ? 'sans date' : dire(t.r && t.r.jours === 1 && t.q.dit ? { j: t.q.j } : t.q, now);
  // la vue des dates : le jour en titre, et sous la tâche seulement ce que le titre ne dit pas
  // dans le calendrier, toujours le jour de la semaine et la date, même pour aujourd'hui
  const dateEntiere = (j, now) => { const d = de(j, '12:00'); return JOURS[d.getDay()] + ' ' + (d.getDate() === 1 ? '1er' : d.getDate()) + ' ' + MOIS[d.getMonth()] + (Math.abs(ecart(j, now)) > 330 ? ' ' + d.getFullYear() : ''); };
  const direDate = (j, now) => { const d = de(j, '12:00'), k = ecart(j, now); return k === 0 ? 'aujourd’hui' : k === 1 ? 'demain' : JOURS[d.getDay()] + ' ' + (d.getDate() === 1 ? '1er' : d.getDate()) + ' ' + MOIS[d.getMonth()] + (Math.abs(k) > 330 ? ' ' + d.getFullYear() : ''); };
  // où ça se range dans la vue des dates : une période, à son premier jour, sous son nom
  const rangee = (q, now) => { const a = iso(auj(now)), d = q.du ? q.du < a && q.j >= a ? a : q.du : q.j; return { k: d + (q.du ? d === a ? '2' : '0' : '1'), nom: q.du ? dire(q, now) : dateEntiere(q.j, now) }; };
  function direDedans(t) {
    t = vue(t); if (t.q.du) return '';
    const q = t.q, h = q.h && !q.dit ? lh(q.h) : ''; 
    return q.avant && h ? 'avant ' + h : (q.avant || q.dici) && !h ? 'au plus tard' : h || (q.dit && q.dit !== 'heure' ? q.dit : '');
  }
  // ce qu'on lit sous la tâche : la prochaine date. Le signe ↻, à côté, dit que ça revient ; la règle se lit dans la tâche ouverte.
  const direTout = (t, now) => !t.q ? '' : !t.r || t.fait || t.r.fois ? direLong(t, now) : dire(vue(t).q, now);
  // la règle entière, en mots : au-dessus de la bulle, et pour chercher
  function direLong(t, now) {
    if (!t.q) return ''; if (!t.r) return dire(t.q, now); if (t.r.but && !t.fait) return dire(t.r.but, now) + ', ' + direRegle(t.r);
    if (t.fait) { const d = apres(t, t.fait); if (finie(t, d)) return 'c’était la dernière fois'; const y = a(t, d); if (t.r.jours === 1 && y.dit) { delete y.dit; delete y.h; } const x = dire(y, now); return 'revient ' + (/^\d+(er)? [a-zéû]{3}/.test(x) ? 'le ' : '') + x; }
    if (t.r.hj || t.r.fois) { // la prochaine, et celle d'après
      const s = depuis(t.r, plus(de(t.q.j, '00:00'), 1)); return dire(t.q, now) + (finie(t, s) ? '' : ', puis ' + dire(a(t, s), now));
    }
    const r = t.r, k = ecart(t.q.j, now), dit = direRegle(r, t.q.dit), h = t.q.h && !t.q.dit ? lh(t.q.h) : '';
    if (r.jours === 1 && k >= 0) return direRegle(r, null, h); // « chaque jour », avec l'heure si elle a été dite
    if (k > 0 && ( r.sem && r.sem.includes(de(t.q.j, '12:00').getDay()) && r.n === 1 && r.sem.length === 1 || r.mois === 1 && r.le)) return direRegle(r, t.q.dit, h);
    return dire(t.q.dit && !h ? { j: t.q.j } : t.q, now) + ', ' + dit;
  }

  const DIRE = /(?<![\w-])(?:dire|redire|prevenir|annoncer|rappeler a|demander|expliquer|signaler|confirmer)(?![\w-])/;
  const propre = s => s.replace(/\s+/g, ' ').replace(/\s+([,.)])/g, '$1').replace(/^[\s,;:.\-–•*]+|[\s,;:\-–]+$/g, '').replace(/\s(?:avant|avt|pour|pr|le|à|au|de|d'ici|et|vers|dès)$/i, '').replace(/[\s,;:]+$/, '').trim();

  // « appeler papi, sans date », « gourde, je sais pas » : la personne a répondu qu'il n'y a pas de jour
  const SANS = /(?<!\bque)[\s,.]+(?:sans date|pas de date|aucune date|peu importe(?: quand)?|je (?:ne )?sais pas(?: quand)?|on verra|quand je (?:peux|veux)|un jour|un de ces jours|pas presse|rien ne presse|ca peut attendre)[\s.!]*$/;
  const direPreuve = (t, now) => t.r && (t.r.hj || t.r.fois) && t.q ? direRegle(t.r, null, !t.r.hj && t.q.h && !t.q.dit ? lh(t.q.h) : t.r.jours ? '' : t.q.dit) : precis(direLong(t, now), t, now); // au-dessus de la bulle : toute la règle
  // la nuit, « demain » prête à confusion : on dit lequel
  const precis = (x, t, now) => now.getHours() < 5 && t.q && !t.r ? x.replace(/^demain/, () => 'demain ' + JOURS[de(t.q.j, '12:00').getDay()] + ' ' + de(t.q.j, '12:00').getDate()) : x;
  function lireMoment(phrase, now) {
    const s = phrase.normalize('NFC').replace(/[’`´]/g, "'").replace(/[\s\u00a0\u202f]+/g, ' ').trim(), x = !REVIENT.test(sans(s)) && periode(sans(s), now) ? null : repete(sans(s));
    if (!x) return lireUne(phrase, now);
    let reste = propre((s.slice(0, x.a) + ' ' + s.slice(x.b)).replace(/[\s,]*(?:etc\.*|et cetera|ainsi de suite)\s*$/i, '')); const r = x.r, a = auj(now); let m;
    if (!r.fois && (m = new RegExp("(?<![\\w-])(?:pendant|durant) (" + nn + ') (jour|semaine|mois)s?(?![\\w-])').exec(sans(reste)))) { const k = nb(m[1]); r.fin = iso(m[2] === 'mois' ? plus(new Date(a.getFullYear(), a.getMonth() + k, a.getDate()), -1) : plus(a, k * (m[2] === 'semaine' ? 7 : 1) - 1)); reste = propre(reste.slice(0, m.index) + ' ' + reste.slice(m.index + m[0].length)); }
    else if (!r.fois && (m = /(?<![\w-])(?:jusqu'au|jusqu'a|jusqu'en) .+$/.exec(sans(reste)))) { const f = jour(sans(reste).slice(m.index).replace(/^jusqu'a (?=le )/, 'jusqu\'au '), now); if (f) { r.fin = f.j; reste = propre(reste.slice(0, m.index + f.a) + ' ' + reste.slice(m.index + f.b)); } }
    const lu = reste ? lireUne(reste, now) : { mot: '', q: null, seul: true }, q = { ...(lu.q || {}) }; if (x.h && !q.h) q.h = x.h;
    if ((q.avant || q.dici || new RegExp("(?<![\\w-])pour (?:le |la )?(?:\\d|demain|" + nj + ')').test(sans(reste))) && lu.q && !lu.heureSeule && !q.du && !r.fin && !r.fois && q.j > iso(a)) { const v = versLe(q, r, now); if (v.r && !x.partie) return { mot: lu.mot, ...v, seul: !reste || !!lu.seul }; }
    delete q.avant; delete q.dici; const debut = q.des && q.du; if (q.du) { q.j = q.du; delete q.du; delete q.nom; delete q.des; } if (x.partie) { const p = partie(x.partie.replace(/s$/, '')); if (p.h && !q.h) { q.h = p.h; q.dit = p.dit; } else if (/nuit/.test(x.partie) && !q.h) { q.h = '23:00'; } }
    const dite = lu.q && !lu.heureSeule; // « tous les mois à partir du 5 », « chaque année le 14 mars »
    if (dite && r.mois) r.le = +q.j.slice(8); if (dite && r.ans) r.le = q.j.slice(5);
    let d = dite && !r.sem && !r.rang ? de(q.j, '00:00') : depuis(r, debut && debut > iso(a) ? de(debut, '00:00') : a);
    if (r.hj) { for (let k = 0; k < 8; k++) { const h = r.hj[d.getDay()]; if (h && +de(iso(d), h) < +now) { d = depuis(r, plus(d, 1)); continue; } delete q.dit; if (h) q.h = h; else delete q.h; break; } }
    if (!r.hj && !dite && q.h && !q.dit && +de(iso(d), q.h) < +now) d = r.jours ? plus(d, 1) : depuis(r, plus(d, 1)); // l'heure d'aujourd'hui est passée
    q.j = iso(d);
    return { mot: lu.mot.replace(/\s+(?:a partir|à partir)(?: du| de)?$/i, ''), q, r, seul: !reste || !!lu.seul };
  }
  function lireUne(phrase, now) {
    let s = phrase.normalize('NFC').replace(/[’`´]/g, "'").replace(/[\s\u00a0\u202f]+/g, ' ').trim().replace(/(?<![\wà-ÿ-])(?:aux alentours du|autour du|aux environs du|environ le|dans les environs du)(?= \d)/i, 'le').replace(/(?<![\wà-ÿ-])premier (?=janvier|février|mars|avril|mai |mai$|juin|juillet|août|septembre|octobre|novembre|décembre)/i, '1er '), n = sans(s);
    const rien = { mot: s.replace(/'/g, '’'), q: null };
    if (REVIENT.test(n)) return { ...rien, revient: 1 };
    const non = SANS.exec(n); if (non && non.index) return { mot: propre(s.slice(0, non.index)).replace(/'/g, '’'), q: null, sans: 1 };
    let m = new RegExp('(?<![\\w-])dans (?:environ )?(?:(' + nn + ") ?(minutes?|min|mn|h|heures?)(?: ?(\\d\\d))?(?: ?(et demie?|et (?:un )?quart))?|(une demi[- ]heure|trois quarts d'heure|(?:un )?quart d'heure))(?![\\w-])").exec(n);
    let j, h, garde = false; const coupes = [];
    if (m) {
      const part = x => /demi/.test(x) ? 30 : /trois/.test(x) ? 45 : 15, k = m[5] ? part(m[5]) : /^m/.test(m[2]) ? nb(m[1]) : nb(m[1]) * 60 + (m[4] ? part(m[4]) : +(m[3] || 0)), d = new Date(+now + k * 6e4);
      return { mot: (propre(s.slice(0, m.index) + ' ' + s.slice(m.index + m[0].length)) || s).replace(/'/g, '’'), q: { j: iso(d), h: p2(d.getHours()) + ':' + p2(d.getMinutes()), minute: 1 } };
    }
    // « le repas de dimanche », « lui dire que ça ferme à 18 h » : ces mots appartiennent à la chose, on les laisse
    // « la déchetterie ferme à midi », « voir avec Sylvie pour le 14 » : pareil
    const deqq = x => /(?:^|\s)(?:de|du|des|d')\s?$/.test(n.slice(0, x.a));
    const tient = x => deqq(x) || /(?<![\w-])(?:ferme|fermee?|ferment|ouvre|part|arrive|commence)\s$/.test(n.slice(0, x.a)) || (/(?<![\w-])(?:voir|demander|parler|savoir)(?![\w-])/.test(n) && /^pour/.test(n.slice(x.a))) || (DIRE.test(n) && /\b(?:que|qu')/.test(n.slice(n.search(DIRE), x.a)));
    j = jour(n, now); if (j && deqq(j) && DIRE.test(n)) return rien; // « le papier de mardi » : c'est souvent mardi dernier
    if (j) { if (tient(j) || j.reste) garde = true; else coupes.push(j); }
    const reste = j ? n.slice(0, j.a) + ' '.repeat(j.b - j.a) + n.slice(j.b) : n;
    h = heure(reste); if (h) { if (tient(h)) garde = true; else coupes.push(h); }
    if (!j && !h) return rien;
    coupes.sort((a, b) => b.a - a.a).forEach(c => { s = s.slice(0, c.a) + ' ' + s.slice(c.b); });
    const q = { j: j ? j.j : null, h: h ? h.h : j.h || null };
    if (!q.j) { const d = de(iso(now), q.h); q.j = iso(+d < +now - 30 * 6e4 ? plus(now, 1) : now); }
    if (!h && j.dit) { q.dit = j.dit; if (j.ce) q.ce = 1; }
    if (j && j.avant || h && h.avant || garde) q.avant = 1; else if (j && j.dici && !h) { q.dici = 1; if (!LIMITE.test(n)) q.vague = 1; } // « la semaine prochaine » : une intention ; « d'ici vendredi » : une vraie limite
    if (j && j.du) { if (q.avant) q.j = j.du; else { q.du = j.du; if (j.des) q.des = 1; else if (h) { q.j = j.du; delete q.du; } else q.nom = j.nom; } }
    const mot = propre(propre(s).replace(/[\s,]+(?:et )?(?:c'est|ce sera|ça sera|c'était|disons|plutôt|euh|en fait)$/i, ''));
    return { mot: (mot || rien.mot).replace(/'/g, '’'), q: q, heureSeule: !j, seul: !mot };
  }

  // « rappelle-moi de », « préviens-moi », « …, rappel », « sans rappel »
  const DEMANDE = /(?<![\w-])(?:(?:(?:je (?:veux|voudrais)|j'aimerais(?: bien)?|il faut(?:drait)?) )?que tu me (?:rappelles?|previennes?|fasses? penser)(?: de(?= )| d'| a(?= (?!\d|midi|minuit))|(?= ))?|(?:tu peux |peux-tu |pourrais-tu |tu pourrais )?me (?:rappeler|prevenir)(?: de(?= )| d'| a(?= (?!\d|midi|minuit))|(?= ))?|(?:et |tu )?(?:rappelle|previens|fais)[- ]moi(?: penser)?(?: de(?= )| d'| a(?= (?!\d|midi|minuit))|(?= ))?|(?:me )?(?:mettre|mets|ajoute|avec)(?:[- ]moi)? (?:un )?rappel(?!l?er)|(?<=[\s,])(?:un )?rappel(?=[\s.!]*$)|^rappel(?= ?:|$))\s*:?/;
  const REFUS = /[\s,]*(?<![\w-])(?:sans (?:me )?(?:rappel(?:er)?|prevenir)|pas de rappel|pas besoin de rappel)(?![\w-])/;
  // « important : … », « …, c'est important », « urgent », « !! ». Au milieu d'une phrase (« le document important »), c'est un mot comme un autre.
  const FORT = '(?:(?:et )?c\'est |tres |super |hyper |vraiment |assez )*(?:importante?|urgente?|prioritaire|essentiel(?:le)?|capital)';
  const NOMS = /(?<![\w-])(?:plus|moins|papier|document|dossier|mail|colis|truc|chose|appel|message|courrier|rendez-vous|rdv|reunion|lettre|service|cas)s?$/;
  const FORT_AVANT = new RegExp('^' + FORT + '(?: de| que)?(?: ?[:,!-]+ ?| (?=[a-z]+(?:er|ir|re)(?![a-z]))|$)'), FORT_APRES = new RegExp('(?:^|[\\s,(-]+)' + FORT + '[\\s!.)]*$'), FAIBLE = /[\s,(-]*(?:(?:c'est |mais )*pas (?:tres |si |vraiment )?(?:important|urgent|prioritaire)e?)[\s!.)]*$/;
  // ---------- où ça se fait ----------
  // Seulement si la phrase le dit : « à la maison », « au travail », « dehors ». Sinon, c'est faisable partout, et rien n'est demandé.
  // Un endroit où l'on va (« ramener le livre au bureau », « rentrer à la maison ») n'est pas un endroit où l'on fait.
  const PAS_SUITE = "(?![\\w-])(?! (?:(?:de |d')(?![a-z]+(?:er|ir|re)(?![\\w-]))|du |des |medicale|close|mere))";
  const OU = [
    ['maison', "quand je (?:rentre|serai rentree?|suis rentree?)(?: a la maison| chez moi| du travail| du boulot)?|(?:quand je (?:suis|serai) )?(?:a la maison|chez moi|chez nous|a l'appart(?:ement)?)"],
    ['travail', "(?:quand je (?:suis|serai) |une fois )?(?:au (?:travail|boulot|taf|bureau|job))"],
    ['dehors', "quand je (?:sors|suis dehors|serai dehors)|en sortant(?: du travail| du boulot| de chez moi)?|dehors"]].map(([l, r]) => [l, new RegExp('(?<![\\w-])(?:' + r + ')' + PAS_SUITE)]);
  const OU_TETE = /^(?:a la )?(maison|travail|boulot|taf|bureau|dehors)\s*[:,]\s*(?=\S)/, OU_SEUL = /^(?:(?:plutot|non|c'est|a|a la|au)[ ,]+)*(maison|travail|boulot|taf|bureau|dehors)$/, OU_RIEN = /^(?:(?:plutot|non|c'est|faisable)[ ,]+)*(?:partout|n'importe ou)$/;
  const VERS = /(?<![\w-])(?:aller|etre|rentrer|retourner|arriver|partir|venir|revenir|ramener|rapporter|apporter|amener|emmener|porter|livrer|deposer|passer$|envoyer|renvoyer|transmettre|remettre|rendre|retirer|inviter|rester|laisser|oublie|r?appeler|telephoner|ecrire|prevenir)(?![\w-])/, VERS_DEHORS = /(?<![\w-])(?:manger|diner|dejeuner|jouer|dormir|mettre|etendre|sortir|courir)(?![\w-])/;
  const NOM_OU = x => /^(?:boulot|taf|bureau)$/.test(x) ? 'travail' : x;
  const direOu = o => o === 'maison' ? 'à la maison' : o === 'travail' ? 'au travail' : o === 'dehors' ? 'dehors' : '';
  // ---------- combien ça prend, combien ça coûte ----------
  // Trois crans chacun, et rien si on ne dit rien. Le mot seul est retiré de la phrase ; une durée qui en fait partie (« courir 40 min ») y reste.
  const fin_ = r => new RegExp('(?:^|[\\s,(-]+)(?:et |c\'est |ca prend |temps |ca va etre )*(?:' + r + ')[\\s!.)]*$');
  const TEMPS = [[1, 'court|rapide|vite fait|tres rapide|pas long'], [2, '(?:temps )?moyen'], [3, 'long|tres long|assez long']].map(([k, r]) => [k, fin_(r)]);
  const NRJ = [[1, "(?:energie basse|basse energie|peu d'energie|pas fatigant|sans effort|facile)"], [2, "(?:energie moyenne|moyenne energie)"], [3, "(?:energie haute|haute energie|beaucoup d'energie|fatigant|difficile|epuisant)"]].map(([k, r]) => [k, fin_(r)]);
  const DUREE = /(?<![\w-])(\d{1,3}) ?(?:min|mn|minutes?)(?![\w-])/, PAS_DUREE = /(?:dans|d'ici|toutes les|tous les|il y a|avant|apres|h)\s*$/;
  const MOT_T = ['', 'court', 'moyen', 'long'], MOT_N = ['', 'basse', 'moyenne', 'haute'];
  // « …, court, énergie basse » : on retire de la fin, tant qu'il y en a ; au milieu d'une phrase sans virgule, le mot fait partie de la chose (« mail long »)
  function crans(s) {
    let t = 0, e = 0, min = 0, m;
    for (let tour = 0; tour < 3; tour++) {
      const n = sans(s), k = !e && NRJ.find(x => (m = x[1].exec(n)) && franc(n, m)); if (k) { e = k[0]; s = s.slice(0, m.index).trim(); continue; }
      const c = !t && TEMPS.find(x => (m = x[1].exec(n)) && franc(n, m)); if (c) { t = c[0]; s = s.slice(0, m.index).trim(); continue; }
      break;
    }
    const n = sans(s), d = DUREE.exec(n);
    if (!t && d && !PAS_DUREE.test(n.slice(0, d.index))) { t = +d[1] <= 15 ? 1 : +d[1] <= 60 ? 2 : 3; min = +d[1]; if (/(?:^|[,(])\s*(?:ca prend |environ )?$/.test(n.slice(0, d.index)) && !n.slice(d.index + d[0].length).trim()) s = s.slice(0, d.index).replace(/[\s,(]*(?:ça prend |environ )?$/i, ''); }
    return { s, la: { ...(t ? { tps: t } : {}), ...(min ? { min } : {}), ...(e ? { nrj: e } : {}) } };
  }
  /** « jeudi 18 h », « la veille à 20 h », « 2 jours avant », « 30 min avant » -> { j, h } ; q : le moment de la tâche */
  function exact(txt, q, now) {
    const n = sans(txt.normalize('NFC').replace(/[’`´]/g, "'").replace(/\s+/g, ' ').trim()).replace(/[\s.!)]+$/, ''), a_ = q && q.j; let m;
    let flou = 0; const heureDe = x => { flou = 1; if (!x) return MATIN; const lu = lireMoment(/^(?:a|vers) /.test(x) ? x : 'a ' + x, now), y = lu.q && lu.seul ? lu : lireMoment(x, now); return y.q && y.seul && y.heureSeule ? y.q.dit ? HEURES[y.q.dit] || MATIN : (flou = 0, y.q.h) : null; };
    if ((m = new RegExp("^(?:(la veille)|(le jour meme)|(" + nn + ") (jour|semaine)s? avant)(?:,? (.+))?$").exec(n))) { const h = a_ && heureDe(m[5]); return h ? { j: iso(plus(de(a_, '12:00'), m[1] ? -1 : m[2] ? 0 : -nb(m[3]) * (m[4] === 'semaine' ? 7 : 1))), h, ...(flou && { flou: 1 }) } : null; }
    if ((m = new RegExp("^(?:(une demi[- ]heure)|(un quart d'heure)|(" + nn + ") ?(min|mn|minutes?|h|heures?)) avant$").exec(n))) { if (!a_ || !q.h || q.dit) return null; const d = new Date(+de(a_, q.h) - 6e4 * (m[1] ? 30 : m[2] ? 15 : nb(m[3]) * (m[4][0] === 'h' ? 60 : 1))); return { j: iso(d), h: p2(d.getHours()) + ':' + p2(d.getMinutes()) }; }
    for (const x of [n, 'a ' + n]) { const lu = lireMoment(x, now); if (lu.q && lu.seul && !lu.r) return { j: lu.heureSeule && a_ ? a_ : lu.q.du || lu.q.j, h: lu.q.dit ? HEURES[lu.q.dit] || MATIN : lu.q.h || MATIN, ...((lu.q.dit || !lu.q.h) && { flou: 1 }) }; } return null;
  }
  const PUIS = /^(.*\S)[\s,;:(–-]+(?:et |avec )?(?:(?:mets|mettre|ajoute) )?(?:un )?(?:rappel(?![\w-])|rappelle[- ]moi|previens[- ]moi)\s*:?\s+(.+)$/, PAS_PUIS = /(?:^|\s)(?:faire|envoyer|mettre|prendre|programmer|prevoir|vaccin|dose|un|le|mon|son|ce|du)$/;
  // « rappelle-le-moi » se lit comme « rappelle-moi »
  const sansLe = x => x.normalize('NFC').replace(/(?<![\wà-ÿ-])(rapp?elle|préviens|previens)s?[- ](?:le|la|les)[- ]moi(?![\wà-ÿ-])/gi, '$1-moi').replace(/(?<![\wà-ÿ-])me (?:le|la|les) (?=rappeler|rappelles?(?![\wà-ÿ-]))/gi, 'me ');
  const RELANCE = /(?:^|[\s,;:(–-])(?:(?:et|puis|mais|avec|stp|tu|il faut|faut|je veux) )*(?:(?:tu peux |peux-tu |pourrais-tu |tu pourrais )?me (?:rappeler|prevenir)|que tu me (?:rappelles?|previennes?)|(?:rapp?elle|previens)[- ]moi(?: ca)?|(?:(?:mets|mettre|ajoute)(?:[- ]moi)? )?(?:un )?rappels?)(?![\w-])\s*:?\s+(.+)$/;
  // ce qui suit la demande : « tous les jours à 18 h », et peut-être la tâche elle-même (« … de rendre un devoir »)
  function relance(p, now) {
    const n = sans(p), m = RELANCE.exec(n); if (!m) return null; const a = n.length - m[1].length, queue = p.slice(a).replace(/[\s.!,;]+$/, ''), qn = sans(queue), tete = p.slice(0, m.index).replace(/[\s,;:(–-]+$/, ''), essai = x => { const l = lireMoment(x, now); return l.r && l.seul && !l.r.fois && !l.r.but ? l : null; };
    let l = essai(queue), suite = ''; if (!l) for (const k of qn.matchAll(/\s(?:de |d'|que je |pour |avant )/g)) { l = essai(queue.slice(0, k.index)); if (l) { suite = queue.slice(/^\s(?:de |d')/.test(k[0]) ? k.index + k[0].length : k.index); break; } }
    if (!l) for (const k of qn.matchAll(/\s*,\s*/g)) { l = essai(queue.slice(0, k.index)); if (l) { suite = queue.slice(k.index).trim(); break; } } // « …, important » : pour la tâche
    if (!l) { const k = FORT_APRES.exec(qn); if (k && k.index) { l = essai(queue.slice(0, k.index)); if (l) suite = ', ' + queue.slice(k.index).trim(); } }
    if (!l || PAS_PUIS.test(sans(tete))) return null; return { tete: propre((tete + ' ' + suite).trim()), r: l.r, h: l.q.h || null, dit: l.q.dit || null };
  }
  const HEURE_DE = r => r.h ? r.dit ? { h: HEURES[r.dit] || r.h, flou: 1 } : { h: r.h } : null;
  // une date et une demande qui revient : la tâche revient jusqu'à cette date, et sonne à chaque fois
  function avecRelance(lu, l, now) {
    const h = HEURE_DE(l), sonne = q => h ? { al: { j: q.j, ...h } } : {}, q = lu.q;
    if (lu.r) return { ...lu, rappel: true, ...sonne(lu.q) };
    if (!q || lu.heureSeule || q.des) { const d = iso(depuis(l.r, q && q.des ? de(q.du, '00:00') : auj(now))), y = { j: d, ...(q && !q.des && q.h ? { h: q.h, ...(q.dit ? { dit: q.dit } : {}) } : {}) }; return { ...lu, q: y, r: l.r, rappel: true, ...sonne(y) }; }
    const v = versLe(q, l.r, now); return { ...lu, ...v, rappel: true, ...sonne(v.q) };
  }
  function lire(phrase, now) {
    phrase = sansLe(phrase);
    { const p = phrase.replace(/[’`´]/g, "'").replace(/[\s\u00a0\u202f]+/g, ' ').trim(), l = relance(p, now), lu = l && l.tete && lire(l.tete, now); if (lu && lu.mot && !lu.seulOu && !lu.seulCran && !lu.seulImp && (lu.q && !lu.seul)) return { ...avecRelance(lu, l, now), seul: false }; }
    // « payer le loyer vendredi, rappel jeudi 18 h » : le rappel a son propre moment, la tâche garde le sien
    const p = phrase.normalize('NFC').replace(/[’`´]/g, "'").replace(/[\s\u00a0\u202f]+/g, ' ').trim(), m = PUIS.exec(sans(p));
    if (m && !PAS_PUIS.test(m[1])) { const lu = lire(p.slice(0, m[1].length).replace(/[\s,;:(–-]+$/, ''), now), al = lu.mot && exact(p.slice(p.length - m[2].length), lu.q, now); if (al) return { ...lu, al, rappel: true, seul: false }; }
    return lireTout(phrase, now);
  }
  function lireTout(phrase, now) {
    phrase = phrase.replace(/(^|\s)(dehors|à la maison|chez moi|au travail|au bureau|au boulot)\s+(?=(?:court|moyen|long|rapide|vite fait|facile|fatigant|difficile)\s*$)/i, '$1$2, ');
    const a = crans(phrase.normalize('NFC').replace(/[’`´]/g, "'").replace(/[\s\u00a0\u202f]+/g, ' ').trim()), tout = phrase.trim().replace(/'/g, '’');
    if (!a.s) return { mot: tout, q: null, ...a.la, seulCran: true };
    // puis une seconde fois : « …, court, demain » laisse « court » à la fin quand le jour est parti
    const lu = lireLieu(Object.keys(a.la).length ? a.s : phrase, now), b = lu.mot && !lu.seulOu ? crans(lu.mot.replace(/’/g, "'")) : { s: lu.mot, la: {} };
    if (lu.mot && !b.s) return { ...lu, mot: tout, ...a.la, ...b.la, seulCran: !lu.q };
    return { ...lu, ...(Object.keys(b.la).length ? { mot: b.s.replace(/'/g, '’') } : {}), ...b.la, ...a.la };
  }
  function franc(n, m) { return !m.index || /^\s*,|^\s+(?:c'est|ca prend|energie|haute energie|basse energie|peu d'energie|beaucoup d'energie|vite fait|et )/.test(m[0]); }
  function lireLieu(phrase, now) {
    const s = phrase.normalize('NFC').replace(/[’`´]/g, "'").replace(/[\s\u00a0\u202f]+/g, ' ').trim(), n = sans(s).replace(/[\s.!]+$/, ''); let m;
    if (OU_RIEN.test(n)) return { mot: s.replace(/'/g, '’'), q: null, ou: null, seulOu: true };
    if ((m = OU_SEUL.exec(n))) return { mot: s.replace(/'/g, '’'), q: null, ou: NOM_OU(m[1]), seulOu: true };
    if ((m = OU_TETE.exec(n))) return { ...lireFort(s.slice(m[0].length), now), ou: NOM_OU(m[1]) };
    for (const [ou, r] of OU) {
      if (!(m = r.exec(n))) continue;
      const avant = n.slice(0, m.index).trim(), franc = !avant || /[,:(-]$/.test(avant) || /^(?:quand|en |une fois)/.test(m[0]);
      if (!franc && (VERS.test(avant) || ou === 'dehors' && VERS_DEHORS.test(avant))) continue;
      const reste = propre(s.slice(0, m.index) + ' ' + s.slice(m.index + m[0].length)).replace(/ ,/g, ',').replace(/,\s*,/g, ',').replace(/^(?:de |d')(?=\S)/, '');
      if (!reste) return { mot: s.replace(/'/g, '’'), q: null, ou, seulOu: true };
      return { ...lireFort(reste, now), ou };
    }
    return lireFort(phrase, now);
  }
  function lireFort(phrase, now) {
    const s = phrase.normalize('NFC').replace(/[’`´]/g, "'").replace(/[\s\u00a0\u202f]+/g, ' ').trim(), n = sans(s); let m, x = null, imp;
    if ((m = FAIBLE.exec(n))) { x = s.slice(0, m.index); imp = false; }
    else if ((m = FORT_APRES.exec(n)) && (/[,(]/.test(m[0]) || !NOMS.test(n.slice(0, m.index)))) { x = s.slice(0, m.index); imp = true; }
    else if ((m = FORT_AVANT.exec(n))) { x = s.slice(m[0].length); imp = true; }
    else if ((m = /\s*!{2,}\s*$/.exec(n))) { x = s.slice(0, m.index); imp = true; }
    if (x === null) { // « …, important, rappel » ou « … important demain » : on regarde ce qui reste une fois le jour et le rappel enlevés
      const lu = lireRappel(phrase, now), k = lu.mot === s.replace(/'/g, '’') ? null : FORT_APRES.exec(sans(lu.mot)); if (!k || !k.index || !/[,(]/.test(k[0]) && NOMS.test(sans(lu.mot).slice(0, k.index))) return lu;
      return { ...lu, mot: propre(lu.mot.slice(0, k.index)), imp: true };
    }
    const reste = propre(x), lu = reste ? lireRappel(reste, now) : { mot: '', q: null };
    return { ...lu, imp, seulImp: !reste };
  }
  function lireRappel(phrase, now) {
    const s = phrase.normalize('NFC').replace(/[’`´]/g, "'").replace(/[\s\u00a0\u202f]+/g, ' ').trim(), n = sans(s), non = REFUS.exec(n), oui = !non && DEMANDE.exec(n), m = non || oui;
    if (!m) return lireMoment(phrase, now);
    const reste = propre(s.slice(0, m.index) + ' ' + s.slice(m.index + m[0].length)), lu = reste ? lireMoment(reste, now) : { mot: '', q: null };
    return { ...lu, mot: lu.mot.replace(/^(?:de |d’|pour )(?=\S)/, ''), rappel: !!oui, seulRappel: !reste };
  }

  // l'instant où ce sera trop tard
  const fin = q => q.des ? +de(q.du, '00:00') : q.avant && !q.h ? +de(q.j, '00:00') : +de(q.j, q.h); // une journée finit à minuit
  const lh = h => { const [a, b] = h.split(':').map(Number); return a === 12 && !b ? 'midi' : a === 23 && b === 59 ? 'minuit' : a + ' h' + (b ? ' ' + p2(b) : ''); };
  function dire(q, now) {
    const k = ecart(q.j, now), d = de(q.j, '12:00');
    if (q.des) return 'à partir ' + (k === 1 ? 'de demain' : k > 1 && k < 7 ? 'de ' + JOURS[d.getDay()] : 'du ' + jm(d));
    if (q.nom && k >= 0) { const a = auj(now), l = lundi(a); return q.j === iso(plus(de(q.du, '12:00'), 6)) && de(q.du, '12:00').getDay() === 1 ? q.du === iso(l) ? 'cette semaine' : q.du === iso(plus(l, 7)) ? 'semaine prochaine' : q.nom : q.nom; }
    let j = k === 0 ? 'aujourd’hui' : k === 1 ? 'demain' : k === -1 ? 'hier' : k > 1 && k < 7 ? JOURS[d.getDay()] : k < 0 && k > -7 ? JOURS[d.getDay()] : (d.getDate() === 1 ? '1er' : d.getDate()) + ' ' + MOIS[d.getMonth()];
    if (q.dit === 'week-end' && k >= 0 && k < 7) return 'ce week-end';
    const tard = fin(q) < +now;
    if (tard && k < 0) return 'depuis ' + (k < -6 ? 'le ' : '') + j;
    if (q.dit === 'heure') return k === 0 && !tard ? 'tout à l’heure' : j;
    if (q.dit === 'nuit') return k <= 1 ? 'cette nuit' : j;
    if (q.dit) return k === 0 || q.ce && q.j === iso(now) ? (q.dit === 'après-midi' ? 'cet ' : 'ce ') + q.dit : j + ' ' + q.dit;
    if (q.avant && !q.h) return tard ? 'depuis hier' : 'avant ' + (k > 6 ? 'le ' : '') + j;
    if (q.dici && !q.h && d.getDay() === 0 && k < 9) { const w = auj(now).getDay(); return k < 2 ? j : k <= 7 - w && w ? 'cette semaine' : w === 0 || w === 6 ? 'semaine prochaine' : 'd’ici le ' + (d.getDate() === 1 ? '1er' : d.getDate()) + ' ' + MOIS[d.getMonth()]; }
    if (q.dici && !q.h) return k === 0 ? j : 'd’ici ' + (k > 6 ? 'le ' : '') + j;
    if (q.h) return (k === 0 ? '' : j + (q.avant ? ', ' : ' ')) + (q.avant ? 'avant ' : '') + lh(q.h);
    return j;
  }
  // « ce jour-là » (une réunion, une heure précise) ou « jusqu'à ce jour-là » (tout le reste). Dans le doute, faisable avant.
  const RDV = /(?<![\w-])(?:reunion|reu|rdv|rendez-vous|entretien|dentiste|docteur|medecin|ophtalmo|kine|train|avion|bus|vol|concert|mariage|match|examen|partiel|anniv(?:ersaire)?|soiree|fete|poubelles?|poubeles?)(?![\w-])/;
  const AVANT = /^(?:prendre|reprendre|preparer|acheter|racheter|trouver|reserver|annuler|decaler|confirmer|appeler|rappeler|payer|imprimer|chercher|commander|envoyer|cadeau)(?![\w-])/;
  // une intention passée revient sans date, comme un jour choisi. Les tâches notées avant n'ont que leur phrase pour le dire.
  const LIMITE = /(?<![\w-])(?:avant|d'ici|d ici|au plus tard|jusqu'a|jusqu'au|dernier delai|maxi(?:mum)?|limite|deadline|echeance|fin)(?![\w-])/;
  const vague = t => { const q = t.q; if (!q || !q.dici || q.avant || q.h && !q.dit) return false; if (q.vague) return true; const n = sans(t.dit || ''); return /semaine prochaine|cette semaine|dans la semaine|ce mois/.test(n) && !LIMITE.test(n); };
  // Un évènement : une fois son jour passé, il n'est plus à faire. « barbecue chez Yassine dimanche », « kiné mardi 18 h ». Dans le doute, ce n'en est pas un : une chose à faire ne doit jamais disparaître.
  const EV_TETE = "^(?:le |la |l'|les |un |une |mon |ma |notre |grande? |petite? |gros(?:se)? )*", EV_FIN = '(?![\\w-])';
  const EV = new RegExp(EV_TETE + "(?:barbecue|bbq|apero|aperitif|brunch|cremaillere|pique-nique|pot de depart|soiree|fete|raclette|repas (?:chez|avec|de famille)|diner (?!pour)|dejeuner (?!pour)|reunion|reu|visio|visioconference|point (?:avec|d'equipe|hebdo)|brief|rdv|rendez-vous|entretien|audience|conseil de classe|concert|spectacle|festival|theatre|opera|cinema|cine|match|tournoi|course a pied|marathon|messe|mariage|bapteme|communion|enterrement|obseques|anniv(?:ersaire)?|examen|exam|partiel|bac|concours|oral|soutenance|td|tp|conference|seminaire|colloque|formation|vernissage|inauguration|kermesse|carnaval|manif(?:estation)?|assemblee generale|portes ouvertes|week-?end (?:a|chez|avec|en)|vacances|voyage)" + EV_FIN);
  // ceux-là seulement avec une heure : « dentiste mardi » peut vouloir dire l'appeler
  const EV_H = new RegExp(EV_TETE + "(?:dentiste|docteur|dr|medecin|medecine du travail|ophtalmo|kine|osteo(?:pathe)?|psy|psychologue|orthophoniste|orthodontiste|pediatre|gyneco|sage-femme|cardiologue|cardio|dermato|veto|veterinaire|infirmiere?|coiffeur|coiffeuse|estheticienne|notaire|avocat|vaccins?|visite|radio|irm|scanner|echo(?:graphie)?|mammographie|prise de sang|consultation|cours|train|tgv|avion|vol|bus|car|ferry|yoga|pilates|sport|piscine|natation|foot|football|judo|danse|tennis|basket|rugby|escalade|boxe|gym|muscu|fitness|chorale|repet(?:ition)?|expose|presentation|call avec|babysitting|baby-sitting|entrainement|rando(?:nnee)?|ceremonie|casting|audition|daily|call client|repete|essayage|etat des lieux|tribunal|haptonomie|belote|scrabble|stream)" + EV_FIN);
  const EV_V = /^(?:(?:diner|dejeuner|bruncher|manger|gouter|boire un (?:verre|coup|cafe)|prendre (?:l'apero|un verre|un cafe)|sortir) (?:chez|avec)|(?:assister|participer) (?:a|au|aux)|aller (?:au|a la|a l'|a un|a une|voir le|voir un|voir) (?:cinema|cine|concert|theatre|match|mariage|anniv(?:ersaire)?|fete|soiree|spectacle|messe|vernissage|enterrement|bapteme|festival)|regarder (?:le|la) (?:match|finale|demi-finale))(?![\w-])/, EV_VH = /^(?:emmener|accompagner|conduire|aller chez (?:le|la)|aller (?:a la reunion|au rdv|au rendez-vous)) ?/;
  const EV_NON = /(?<![\w-])(?:trouver|acheter|racheter|prevoir|reserver|preparer|commander|chercher|confirmer|annuler|decaler|payer|imprimer|reviser|relire|finir|envoyer|appeler|rappeler|prendre rdv|cadeau|gateau|a (?:faire|preparer|payer|confirmer|envoyer|reserver|prevoir|caler|fixer|organiser))(?![\w-])/;
  const evenement = t => { const q = t.q, n = sans(t.mot); return !!q && !q.avant && !q.dici && !q.des && !t.imp && !(t.sous || []).some(x => !x.f) && !EV_NON.test(n) && (EV.test(n) || EV_V.test(n) || !!q.h && !q.dit && (EV_H.test(n) || EV_VH.test(n))); };
  const ceJour = t => { const q = t.q, n = sans(t.mot); return !q.du && !q.avant && !q.dici && (!!q.h && !q.dit || RDV.test(n) && !AVANT.test(n)); };
  // 1 : aujourd'hui, 2 : faisable et ça a une fin, 3 : faisable et sans fin, 4 : pas encore
  const fort = t => !!t.imp || typeof Devine !== 'undefined' && !!Devine.supposer(t).imp; // dit, ou supposé
  function groupe(t, now) {
    if (t.r && t.r.but && t.q.j > iso(auj(now))) return groupe(vue(t), now); // pas le jour d'y penser : à sa vraie date
    if (!t.q) return fort(t) ? 2 : 3; // important et sans date : juste après aujourd'hui, avant le reste de la semaine
    // un moment qui dure : à venir tant qu'il n'a pas commencé, sauf s'il est tout proche ; s'il est long, il ne presse pas
    if (t.q.du) { const d = ecart(t.q.du, now), f = ecart(t.q.j, now); if (t.q.des || f > 8) return d > 0 ? 4 : fort(t) ? 2 : 3; }
    const k = ecart(t.q.j, now), dernier = fin(t.q) <= +plus(auj(now), 1);
    const bientot = t.q.h && fin(t.q) - now < 12 * H || t.q.ce && t.q.j <= iso(now);
    return k <= 0 || dernier || bientot ? 1 : t.r ? 4 : !ceJour(t) && k < (t.q.dici || t.q.du ? 9 : 7) ? 2 : 4;
  }
  // parmi les « sans fin », celles dont on ne sait rien passent avant celles où la personne a dit « pas de date »
  function trier(l, now) {
    return l.map((t, i) => [groupe(t, now), t.q ? fin(t.q) : t.sans ? 1 : 0, i, t]).sort((a, b) => a[0] - b[0] || (a[0] < 4 ? fort(b[3]) - fort(a[3]) : 0) || a[1] - b[1] || a[2] - b[2]).map(x => x[3]);
  }
  // la réponse à « pour quand ? » : une phrase qui ne dit qu'un moment. Sinon c'est une nouvelle chose à faire.
  const DEBUT = /^(?:(?:euh|heu|ben|bah|alors|non|oui|en fait|plutot|c'est|ce sera|ca serait|disons|pour|a faire)[\s,]+)+/;
  const JAMAIS = /^(?:sans date|pas de date|aucune(?: date)?|non|rien|peu importe|je (?:ne )?sais pas|je sais pas|on verra|quand je (?:peux|veux)|un jour|un de ces jours|plus tard|pas presse|rien ne presse|ca peut attendre)$/;
  function reponse(phrase, now, qui) {
    phrase = sansLe(phrase); const s = phrase.normalize('NFC').replace(/[’`´]/g, "'").replace(/\s+/g, ' ').replace(/[\s.!]+$/, '').trim(), n = sans(s); if (!n) return null;
    if (qui && qui.q) { const l = relance(s, now); if (l && !l.tete) { const x = avecRelance({ q: vue(qui).q, r: qui.r && !qui.r.but ? qui.r : null }, l, now); return { q: x.q, r: x.r, rappel: true, ...(x.al ? { al: x.al } : {}) }; } } // « rappelle-le-moi tous les jours », dit après
    { const m = /^(?:non,? |plutot )?(?:un )?(?:rappel|rappelle[- ]moi|previens[- ]moi)\s*:?\s+(.+)$/.exec(n); if (m && exact(m[1], { j: iso(auj(now)), h: '23:00' }, now)) return { alarme: m[1] }; } // le rappel seulement, pas la date
    const c = (DEBUT.exec(n) || [''])[0].length;
    if (JAMAIS.test(n) || JAMAIS.test(n.slice(c))) return { q: null };
    for (const x of [s, s.slice(c), 'à ' + s.slice(c)]) { const lu = lire(x, now), la = { ...('ou' in lu ? { ou: lu.ou } : {}), ...(lu.tps ? { tps: lu.tps, ...(lu.min ? { min: lu.min } : {}) } : {}), ...(lu.nrj ? { nrj: lu.nrj } : {}) }; if (lu.seulOu || lu.seulCran) return la; if (lu.seulImp) return { ...la, imp: lu.imp }; if (lu.seulRappel) return { ...la, rappel: lu.rappel, ...('imp' in lu ? { imp: lu.imp } : {}) }; if (lu.q && lu.seul) return { ...la, q: lu.q, r: lu.r || null, heureSeule: lu.heureSeule, ...('rappel' in lu ? { rappel: lu.rappel } : {}), ...('imp' in lu ? { imp: lu.imp } : {}) }; }
    return null;
  }
  // ---------- ce qui parle de la tâche, et pas la tâche ----------
  // « j'en ai pour 15 minutes », « il faut que je le fasse mardi », « c'est fatigant », « ça se fait à la maison » : on reconnaît la durée, l'énergie, le jour, le lieu, l'importance ou le rappel,
  // et s'il ne reste que des petits mots autour, ce bout de phrase n'est pas à faire : il ne va jamais dans le titre.
  const PETITS = new Set(("ca c' c c'est est cela ce il elle on je j' j y y' en ai a as avoir aura aurai aurais aurait y'en m' me te nous le la les l' l un une de du des d' d et mais ou au aux pour par sur dans mets mettre met mettons mets-le mets-la prend prends prendre prendra prendrait prenne dure durer durera durerait duree demande demander demandera necessite occupe occuper "
    + "faut faudra faudrait falloir compte compter comptez prevoir prevois prevu prevue besoin affaire question devrait va vais fais fait fasse faire ferai ferais fera font fais-le fais-la faut-il plutot finalement non oui alors euh heu bah ben bon donc sera serait etre soit suis serai peut peux pourrait pourrais doit dois devrais veux voudrais aimerais pense penser crois croire dirais dire suppose avis normalement logiquement gros surement "
    + "deplace deplace-la deplace-le decale decale-la decale-le reporte reporte-la reporte-le repousse avance change changer passe passer passe-la passe-le date jour moment heure lieu endroit temps energie duree environ peu pres plus moins max maximum minimum grand petit petite bonne tout toute mon pendant durant total peine chrono top casser grossierement tache chose truc note modifie modifier stp svp s'il plait genre juste bien tres super hyper vraiment trop assez aussi encore celle-la celui-la la-bas ici ceci y'a cette mieux ideal ideale possible si se s' ne n' pas que qu' qui quand sachant car parce depuis reste tenir vite fini finie").split(' '));
  const ADJ = /(?<![\wà-ÿ-])(?:petite|petit|bonne|bon|grosse|gros|grande|grand)s? (?=quarts? |demi|heure|minute)/gi;
  const PARLE = /(?<![\w-])(?:prend\w*|prenne|dur(?:e|er|era|erait|ee)|en (?:ai|a|aura|aurai|aurais|avoir)|y'en a|avoir|faut|faudra\w*|falloir|compte[rz]?|prevoi[rs]|besoin|temps|affaire|question|moins d|plus d|necessite|demand\w+|occupe\w*|pendant)(?![\w-])/;
  // ce qui a été dit se relit tel quel : « 15 min », « 1 h 30 » ; choisi au doigt : court, moyen, long
  const direTemps = t => t.min ? t.min < 60 ? t.min + ' min' : Math.floor(t.min / 60) + ' h' + (t.min % 60 ? ' ' + p2(t.min % 60) : '') : MOT_T[t.tps || 0];
  /** tout ce que dit ce bout de phrase d'une tâche, ou null s'il dit autre chose */
  function preciser(phrase, t, now) {
    phrase = sansLe(phrase); let s = phrase.normalize('NFC').replace(/[’`´]/g, "'").replace(/\s+/g, ' ').replace(/[\s.!;,]+$/, '').trim(), m; const adj = ADJ.test(s); ADJ.lastIndex = 0; s = s.replace(ADJ, '').replace(/(?:en |c'est |la |le )?(?:dernier délai|date limite|deadline|échéance)\s*:?\s*(?:pour |c'est )?/i, 'avant ').replace(/(?:depuis|de) (?=chez moi|la maison)/i, m => /depuis/i.test(m) ? 'à ' : m).replace(/à chez/i, 'chez').replace(/ de (?:travail|boulot|taf)$/i, '');
    const o = {}, oter = m => { s = propre_(s.slice(0, m.index) + ' ' + s.slice(m.index + m[0].length)); }, E = r => (m = new RegExp('(?<![\\w-])(?:' + r + ')(?![\\w-])').exec(sans(s))),
      // la première qui convienne : dans « à 15 h, ça prend une heure », c'est la seconde
      C = (r, bon) => { const n = sans(s); for (const x of n.matchAll(new RegExp('(?<![\\w-])(?:' + r + ')(?![\\w-])', 'g'))) if (bon(n.slice(0, x.index), n.slice(x.index + x[0].length), x)) return m = x; return null; };
    if (!s) return null;
    // le rappel
    if (E("(?:enleve|retire|coupe|supprime|sans|plus|pas)(?: de| le| les| la| du| besoin de)? (?:rappel|sonnerie|cloche)")) { o.rappel = false; oter(m); }
    else if ((m = /(?<![\w-])(?:mets[- ](?:moi )?|ajoute |avec )?(?:(?:un |le )?rappel|rappelle[- ]moi(?: ca|[- ]le|[- ]la)?|previens[- ]moi)\s*:?\s+(.+)$/.exec(sans(s)))) { const al = exact(m[1], t.q, now); if (al) { o.al = al; o.rappel = true; oter(m); } }
    // ce qu'on enlève
    if (E("(?:enleve|retire|supprime|sans|plus|pas)(?: de| la| du)? (?:date|jour)(?: precise?)?")) { o.q = null; oter(m); }
    if (E("(?:n'importe ou|partout|peu importe (?:ou|le lieu)|(?:enleve|retire|sans|pas de) (?:le )?lieu)")) { o.ou = null; oter(m); }
    if (E("(?:plus|pas) (?:si |tres |vraiment |super |hyper )?(?:important|urgent|presse|prioritaire)e?")) { o.imp = false; oter(m); } else if (E("(?:tres |super |vraiment |hyper |trop |assez )*(?:important|urgent|prioritaire)e?|en (?:toute )?urgence")) { o.imp = true; oter(m); }
    // « repousse d'une semaine » : à partir de sa date, ou d'aujourd'hui
    if (E("(?:(repousse|decale|reporte|recule)|avance)(?:[- ]l[ae])? (?:de |d')(" + nn + ") (jour|semaine|mois)s?")) { const k = nb(m[2]) * (m[1] ? 1 : -1), d = t.q ? de(t.q.j, '12:00') : auj(now); o.q = { ...(t.q || {}), j: iso(m[3] === 'mois' ? bout(d.getFullYear(), d.getMonth() + k, d.getDate()) : plus(d, k * (m[3] === 'semaine' ? 7 : 1))) }; o.r = t.r || null; oter(m); }
    // l'énergie, avant la durée : « ça demande une heure », « ça demande beaucoup d'énergie »
    const nrj = [[2, "energie moyenne|moyenne energie|(?:un peu|moyennement) (?:d'energie|fatigant|dur|difficile|complique)"], [1, "(?:tres )?(?:peu|pas(?: beaucoup| trop| tant| vraiment)?|aucune?|sans)(?: d'| )(?:energie|effort)|energie basse|basse energie|pas (?:tres |trop |si |bien |vraiment )?(?:fatigant|complique|dur|difficile|penible|epuisant)e?|facile|simple|tranquille|easy|sans effort|reposant"], [3, "(?:beaucoup |enormement |plein |pas mal |trop )(?:d'|de l')energie|(?<!d')(?:de l'|haute )energie|energie haute|(?:fatigant|complique|difficile|penible|epuisant|crevant)e?|c'est (?:tres |assez |super |bien )?physique|dur|en (?:pleine )?forme|(?:une |la )?galere|prise de tete"]].find(x => E(x[1]));
    if (nrj) { E(nrj[1]); o.nrj = nrj[0]; oter(m); }
    // la durée
    const u = '(?:' + nn + ')', n0 = sans(s); let k = 0;
    if (E("pas (?:tres |trop |bien |si |vraiment )?(?:etre )?(?:longtemps|long)|(?:deux|cinq|trente|\\d+) secondes|rapide(?:ment)?|vite(?: fait)?|en vitesse|court")) { k = 5; o.tps = 1; oter(m); }
    else if (C("(?:entre )?(?:(" + u + ") ?(?:a|et|ou|-) ?)?(" + u + ") ?(?:min|mn|minutes?)", (av, ap) => !/^ avant/.test(ap) && !/(?:(?:^|\s)(?:dans|d'ici|toutes les|tous les|il y a|avant|apres|de)|\dh?)\s*$/.test(av.replace(/(?:moins|plus|besoin|affaire|question) de $/, '')))) { k = nb(m[2]); oter(m); o.min = k; }
    else if (C("(?:(?:une )?demi[- ]?heure|((?:deux|trois) )?(?:un )?quarts? d'heure)", av => !/(?:^|\s)(?:dans|d'ici|avant|apres|toutes les|tous les|il y a)\s*$/.test(av))) { k = /demi/.test(m[0]) || /deux/.test(m[1] || '') ? 30 : m[1] ? 45 : 15; oter(m); o.min = k; }
    else if (C("(?:entre )?(?:(" + u + ") ?(?:a|et|ou|-) ?)?(" + u + ") ?(?:h|heures?)(?: ?(\\d\\d)|(?: et)? (demie?|quart))?", (av, ap, x) => !/(?:^|\s)(?:a|vers|dans|d'ici|avant|apres|toutes les|tous les|il y a)\s*$/.test(av) && (adj || PARLE.test(av) || /^(?:(?:une|deux|trois) heure|[1-4] ?h)/.test(x[0])))) { k = nb(m[2]) * 60 + (m[3] ? +m[3] : m[4] ? /demi/.test(m[4]) ? 30 : 15 : 0); oter(m); o.min = k; }
    else if ((PARLE.test(n0) || /^toute l|^une (?:journee|matinee|apres[- ]midi)$/.test(n0)) && E("(?:toute? )?(?:la |l'|une )?(?:journee|matinee|soiree|apres[- ]midi)|des heures|longtemps|un moment") || E("long(?:ue)?")) { k = 180; o.tps = 3; oter(m); }
    else if (E("(?:temps )?moyen")) { o.tps = 2; oter(m); }
    if (o.min) o.tps = o.min <= 15 ? 1 : o.min <= 60 ? 2 : 3;
    // le jour, l'heure, le lieu : ce qui reste, lu comme d'habitude
    let reste = s; o.dit = '';
    if (s && !sans(s).split(/[\s,]+/).every(petit)) { const lu = lire('zzz ' + s, now), virgule = lire('zzz, ' + s, now), seul = reponse(s, now), x = [virgule, lu].sort((a, b) => a.mot.length - b.mot.length)[0]; reste = x.mot.replace(/^zzz[\s,]*/, ''); let y = x;
      if (seul && !seul.alarme) { y = seul; reste = ''; } else if (/^zzz/.test(x.mot) === false) return null;
      if (y.r && t.q && y.q && y.q.j === iso(auj(now)) && !y.r.sem && !y.r.rang && !y.r.le) { o.r = { ...y.r, ...(y.r.mois ? { le: +t.q.j.slice(8) } : y.r.ans ? { le: t.q.j.slice(5) } : {}) }; o.q = { ...t.q, ...(y.q.h ? { h: y.q.h } : {}) }; o.dit = s; } // « tous les mois » : à partir de sa date
      else if (y.q) { o.q = y.q; o.r = y.r || null; if (y.heureSeule) o.heureSeule = true; o.dit = s; } else if (y.sans || seul && 'q' in seul && !seul.q) o.q = null;
      for (const k of ['ou', 'imp', 'rappel']) if (k in y && !(k in o)) o[k] = y[k]; for (const k of ['tps', 'nrj']) if (y[k] && !o[k]) o[k] = y[k]; }
    if (!sans(reste.replace(/[’`´]/g, "'")).split(/[\s,;:.!?]+/).filter(Boolean).every(petit)) return null; const dit = o.dit; delete o.dit; if (!Object.keys(o).length) return null; Object.defineProperty(o, 'dit', { value: dit }); return o;
  }
  const propre_ = s => s.replace(/\s+/g, ' ').replace(/^[\s,;]+|[\s,;]+$/g, '').trim(), petit = x => !x || PETITS.has(x) || x.replace(/([cdjlmnstyq]u?)'/g, "$1' ").split(' ').every(y => !y || PETITS.has(y));
  // là où un tel bout peut commencer sans virgule : la dictée n'en met pas toujours
  const DEBUTE = new RegExp("(?<![\\w'-])(?:(?:et|mais|puis|car|parce que|sachant que) )?(?:j'en (?:ai|aurais?)|j'(?:ai|aurais?) (?:juste )?besoin|j'aimerais|je (?:pense|crois|dirais|dois|devrais|vais|veux|voudrais|peux|le|la|les|l'|m'en|ferai|suis)|(?:il )?y(?: |')en a|il (?:me |en )?reste|(?:il )?(?:me |va |nous )?(?:faut|faudra|faudrait)|(?:ca|cela)(?: (?:ne|n'|me|m'|se|va|peut|pourrait|devrait|doit|risque))* ?(?:prend|dure|duree?r|demande|fait|faire|necessite|etre|pas|vite)|ca (?:va|se|sera|serait)|c'est|ce (?:sera|serait)|a faire|compter|prevoir|duree|environ|a peu pres|pas plus d|moins d|a mon avis|l'affaire|je m'en|tres (?:important|urgent)|(?:une? )?(?:petite?|bonne?|grosse?) (?:quart|demi|heure)|en (?:" + nn + ") ?(?:min|mn|minutes?|h|heures?) (?:c'est|ca|max|top|chrono)|(?:(?:pendant|durant) )?(?:" + nn + ") ?(?:min|mn|minutes?)(?![\\w-])|une demi[- ]heure|(?:un|trois) quarts? d'heure|toute (?:la (?:journee|matinee|soiree)|l'apres[- ]midi)|(?:une|deux|trois) heures?(?! (?:du|de l'))|[1-4] ?(?:h|heures?)(?: ?[0-5]\\d)?(?![\\w-])(?! (?:du|a|et|-)))", 'g');
  const PAS_AVANT = /(?:^|[\s'])(?:que|qu|si|quand|comment|pourquoi|dont|comme|ou|a|de|d|des|du|en|pour|dans|avant|apres|vers|toutes les|tous les|le|la|les|un|une|ce|mes|ma|mon|ses|sa|son)[\s']*$/;
  const memo = new Map();
  // La dictée écrit parfois les nombres en lettres : « vingt et une heures », « avant le trois février ». On les met en chiffres, mais seulement là où ils disent une heure ou une date.
  const EN_LETTRES = (() => { const u = ['', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize', 'dix-sept', 'dix-huit', 'dix-neuf'], o = {}; u.forEach((x, k) => { if (k) o[x] = k; }); o.une = 1; for (const [d, x] of [[20, 'vingt'], [30, 'trente'], [40, 'quarante'], [50, 'cinquante']]) { o[x] = d; for (let k = 1; k < 10; k++) { o[x + '-' + (k === 1 ? 'et-un' : u[k])] = d + k; if (k === 1) o[x + '-et-une'] = d + 1; } } return o; })();
  const NL = Object.keys(EN_LETTRES).sort((a, b) => b.length - a.length).map(x => x.replace(/-/g, '[- ]')).join('|'), nl = x => /^\d/.test(x) ? +x : EN_LETTRES[x.replace(/ /g, '-')];
  const surN = (s, r, f) => { const n = sans(s); let t = '', k = 0; for (const m of n.matchAll(r)) { const x = f(m, n); if (x == null) continue; t += s.slice(k, m.index) + x; k = m.index + m[0].length; } return t + s.slice(k); };
  const H_L = new RegExp("(?<![\\w-])(a|vers|avant|des|jusqu'a|entre|et|demain|matin|soir|aujourd'hui|" + nj + ') (' + NL + ') heures?(?: (et demie?|et quart|moins le quart)| (' + NL + '))?(?![\\w-])', 'g'), D_L = new RegExp('(?<![\\w-])(le|du|au|' + nj + ') (' + NL + ')(?= (?:' + nm + ')(?![\\w-]))', 'g'), J_L = new RegExp('(?<![\\w-])(le|du|au) (' + NL + ')(?=\\s*(?:$|,)| a (?:\\d|midi))', 'g');
  const JOUR_L = "(?:(?:le )?\\d{1,2}(?:er)? (?:" + nm + ")|(?:" + nj + ")(?: \\d{1,2}(?: (?:" + nm + "))?)?|demain|ce soir|le \\d{1,2})(?: (?:matin|midi|soir))?";
  const TARD_L = new RegExp("(?<![\\w-])(?<!(?:avant|d'ici|pour) )(" + JOUR_L + ") (?:au plus tard|grand maximum|maximum|maxi|dernier delai)(?![\\w-])", 'g'), PREMIERE_L = new RegExp('(?<![\\w-])(demain|' + nj + ") (?:a|des) la premiere heure(?![\\w-])", 'g');
  function chiffres(s) {
    s = surN(s, H_L, (m, n) => { let h = nl(m[2]), mi = m[4] ? nl(m[4]) : 0; if (h > 23 || m[1] === 'et' && !/(?<![\w-])entre (?:\S+ ){1,4}$/.test(n.slice(0, m.index)) || m[1] === 'a' && new RegExp('(?<![\\w-])(?<!(?:le|du|au|vingt|trente|' + nj + ') )(?:\\d+|' + NL + ') $').test(n.slice(0, m.index)) || h < 5 && !mi && !m[3] && !/^(?:a|vers|avant|des|jusqu'a|entre|et)$/.test(m[1])) return null; if (m[3]) { if (/demi/.test(m[3])) mi = 30; else if (/^et/.test(m[3])) mi = 15; else { mi = 45; h--; } } return s.slice(m.index, m.index + m[1].length) + ' ' + h + ' h' + (mi ? ' ' + p2(mi) : ''); });
    s = surN(s, new RegExp('(?<![\\w-])entre (\\d{1,2}|' + NL + ')(?: ?h(?:eures?)?)? et (\\d{1,2}) ?h(?:eures?)?(?![\\w])', 'g'), m => nl(m[1]) < 24 ? 'entre ' + nl(m[1]) + ' h et ' + m[2] + ' h' : null);
    s = surN(s, D_L, m => nl(m[2]) < 32 ? s.slice(m.index, m.index + m[1].length) + ' ' + nl(m[2]) : null);
    s = surN(s, J_L, (m, n) => { const k = nl(m[2]); return k < 32 && (k > 9 || /^ a /.test(n.slice(m.index + m[0].length))) ? m[1] + ' ' + k : null; });
    s = surN(s, TARD_L, m => "d'ici " + s.slice(m.index, m.index + m[1].length)); s = surN(s, PREMIERE_L, m => s.slice(m.index, m.index + m[1].length) + ' matin');
    s = surN(s, new RegExp('(?<![\\w-])(?<!(?:de|entre|vers|a|le|du|au|' + nj + ') )(une|deux|[1-3]) (?:a|ou) (deux|trois|quatre|[2-4]) ?h(?:eures?)?(?! ?\\d)(?![\\w-])', 'g'), m => nl(m[2]) > nl(m[1]) ? m[2] + ' heures' : null); // « une à deux heures » : on compte la plus longue
    if (!/rappel|previens/.test(sans(s))) s = surN(s, new RegExp("(?<![\\w-])(?<!(?:a|vers|des|de) )([1-9] ?h(?:eures?)?(?: ?[0-5]\\d)?|\\d{1,3} ?(?:min|mn|minutes?)) (?=avant (?:le \\d|" + nj + '|demain|la fin))', 'g'), m => s.slice(m.index, m.index + m[1].length) + ', ');
    return surN(s, new RegExp('(?<![\\w-])(' + NL + '|\\d) (?:bonnes|petites|grosses|grandes) heures(?![\\w-])', 'g'), m => m[1] + ' heures');
  }
  /** la même phrase, où chaque bout qui parle de la tâche est réduit à ce qu'il dit : « …, j'en ai pour 15 minutes » devient « …, 15 min » */
  function alleger(phrase, now) {
    const cle = phrase + '|' + Math.floor(now / 6e4); if (memo.has(cle)) return memo.get(cle); if (memo.size > 300) memo.clear();
    let s = phrase.normalize('NFC').replace(/[’`´]/g, "'").replace(/[ \t\u00a0\u202f]+/g, ' ').trim(); const depart = s, extra = {}; s = chiffres(s).replace(/([^.\s])\.$/, (x, a) => /(?:^|[\s,])(?:etc|cf|ex|mme|mr?|dr|st|bd|av|n|[a-z])$/i.test(s.slice(0, -1)) ? x : a);
    const court = o => { const l = []; if (o.quand) l.push((o.rappel === true && !o.al && /^(?:tous|toutes|chaque) /i.test(o.quand) ? 'rappelle-moi ' : '') + o.quand); if (o.min) l.push(o.min + ' min'); else if (o.tps) l.push(MOT_T[o.tps]); if (o.nrj) l.push('énergie ' + MOT_N[o.nrj]); if (o.ou) l.push({ maison: 'à la maison', travail: 'au travail', dehors: 'dehors' }[o.ou]); if (o.imp) l.push('important'); if (o.imp === false) l.push('pas important'); if (o.al) extra.al = o.al; if (o.rappel === true) extra.rappel = true; if (o.rappel === false) extra.rappel = false; return l.join(', '); };
    const dits = [], poser = o => ', \u0001' + (dits.push(o) - 1) + '\u0001'; let m;
    // « j'en ai pour 15 minutes à préparer le cadeau » : la durée d'abord, la chose ensuite
    m = /^(.+? (?:min|mn|minutes?|heures?|h|quart d'heure|demi[- ]heure|longtemps)) (?:a|de|pour|d'|avant de) ?(?=[a-z-]+(?:er|ir|re|oir)(?![\w-]))/.exec(sans(s));
    if (m && debute(m[1])) { const o = preciser(s.slice(0, m[1].length), {}, now); if (o && !o.q) s = s.slice(m[0].length) + poser(o); }
    for (let tour = 0, vu = 1; tour < 12 && vu; tour++) {
      vu = 0; const n = sans(s), coupes = [...n.matchAll(/(?:[,;\n]+ ?|\.(?=\s|$) ?|\s[-–(]\s?)/g)].map(x => [x.index, x.index + x[0].length]), debuts = [];
      for (const c of coupes) debuts.push([c[1], c[0], 1]); for (const x of n.matchAll(DEBUTE)) if (x.index && !debuts.some(d => d[0] === x.index) && (!PAS_AVANT.test(n.slice(0, x.index)) || /,\s*$/.test(n.slice(0, x.index)))) debuts.push([x.index, x.index, 0]);
      debuts.push([0, 0, 2]); debuts.sort((a, b) => (a[2] === 2) - (b[2] === 2) || a[0] - b[0]);
      for (const [d, couper, sur] of debuts) {
        const apres = coupes.find(c => c[0] > d), f = apres ? apres[0] : s.length, bout = s.slice(d, f).trim(); if (!bout || bout.includes('\u0001') || sur && bout.split(' ').length < 2 && !/^tranquille$/i.test(bout)) continue;
        if (!d && !/[a-zà-ÿ]/i.test(s.slice(f).replace(/\u0001\d+\u0001/g, ''))) continue; // toute la phrase : rien d'autre à faire
        if (sur && s.slice(couper, d).includes(',') && !debute(bout) && !DUREE.test(sans(bout)) && lire('zzz, ' + bout, now).mot === 'zzz') continue; // déjà compris tel quel
        const o = preciser(bout, {}, now); if (!o) continue; const avant = s.slice(0, couper).replace(/[\s,;.(–-]+$/, ''), suite = s.slice(f).replace(/^[\s,;.)]+/, '');
        s = sur === 2 ? suite + poser(o) : avant + poser(o) + (suite ? ', ' + suite : ''); vu = 1; break;
      }
    }
    s = nue(s); // puis « il faut que j'appelle… » : appeler
    // chaque bout devient ce qu'il dit, toujours dans le même ordre
    s = s.replace(/(?:, \u0001\d+\u0001)+/g, x => { const o = {}; for (const k of x.match(/\d+/g)) { const y = dits[k]; for (const c in y) if (!(c in o)) o[c] = y[c]; if (y.q && !o.quand) o.quand = essentiel(y, now); } const c = court(o); return c ? ', ' + c : ''; });
    const r = { s: s === depart ? phrase : s, extra }; memo.set(cle, r); return r;
  }
  const debute = x => { DEBUTE.lastIndex = 0; const m = DEBUTE.exec(sans(x)); DEBUTE.lastIndex = 0; return !!m && m.index === 0; };
  // « il faut que j'appelle maman », « je dois acheter du pain », « n'oublie pas de sortir le chien » : la chose à faire, sans ce qui la porte
  const PORTE = "(?:(?:alors|bon|euh|heu|ah|oui|donc|du coup|et),? )*(?:(?:il |y )?(?:me |m')?(?:faut|faudrait|faudra|va falloir)|je (?:dois|devrais|vais(?: devoir)?|veux|voudrais|peux)|j'aimerais|j'ai (?:juste |vraiment )?(?:(?:besoin|envie) (?:de|d')|a)|(?:il ne faut pas |il faut pas |faut pas |ne pas |pas )?(?:n'oublie(?:r|z)? pas|oublier|oublie pas) (?:de|d')|(?:il faut )?penser? (?:a|bien a))(?: absolument| vraiment| aussi| juste| bien| encore| surtout| vite| quand meme| d'abord)*";
  const PRON = "(?:(?:me|m'|te|se|s'|le|la|les|l'|lui|leur|y|en|nous) ?)*", INF = PRON + "(?!(?:hier|cher|mer|fer|hiver|diner|dejeuner|soir|noir|gouter)(?![\\w-]))[a-z-]+(?:er|ir|re|oir)(?![\\w'-])";
  const FINS = [['fasse', 'faire'], ['aille', 'aller', 1], ['aie', 'avoir', 1], ['sois', 'être', 1], ['sache', 'savoir', 1], ['puisse', 'pouvoir', 1], ['revoie', 'revoir'], ['prévoie', 'prévoir'], ['voie', 'voir', 1], ['envoie', 'envoyer'], ['prenne', 'prendre'], ['vienne', 'venir'], ['tienne', 'tenir'], ['mette', 'mettre'], ['batte', 'battre'], ['dise', 'dire', 1], ['redise', 'redire', 1], ['élise', 'élire', 1], ['lise', 'lire', 1], ['relise', 'relire', 1], ['crive', 'crire'], ['duise', 'duire'], ['truise', 'truire'], ['cuise', 'cuire'], ['boive', 'boire', 1], ['çoive', 'cevoir'], ['parte', 'partir', 1], ['reparte', 'repartir', 1], ['sorte', 'sortir'], ['dorme', 'dormir'], ['serve', 'servir', 1], ['resserve', 'resservir', 1], ['sente', 'sentir', 1], ['mente', 'mentir', 1], ['ouvre', 'ouvrir'], ['couvre', 'couvrir'], ['offre', 'offrir', 1], ['coure', 'courir'], ['suive', 'suivre'], ['vive', 'vivre', 1], ['peigne', 'peindre'], ['teigne', 'teindre'], ['joigne', 'joindre'], ['cueille', 'cueillir'], ['connaisse', 'connaître'], ['couse', 'coudre', 1], ['tonde', 'tondre', 1], ['réponde', 'répondre', 1], ['ende', 'endre'], ['perde', 'perdre'], ['appelle', 'appeler'], ['jette', 'jeter'], ['glisse', 'glisser', 1], ['visse', 'visser', 1], ['dévisse', 'dévisser', 1], ['isse', 'ir'], ['oie', 'oyer'], ['uie', 'uyer'], ['aie', 'ayer'], ['achète', 'acheter'], ['lève', 'lever'], ['mène', 'mener'], ['pèse', 'peser'], ['gèle', 'geler']];
  const infinitif = v => { const f = FINS.find(([a, , seul]) => seul ? v === a : v.endsWith(a)); if (f) return v.slice(0, v.length - f[0].length) + f[1]; const m = /^(.*)è([^aeiouy]{1,2})e$/.exec(v); return m ? m[1] + 'é' + m[2] + 'er' : /[^e]e$/.test(v) ? v + 'r' : null; };
  const DEBUTS_ = '(^|[,;\\n] ?|\\. | (?:et|puis|et puis|et aussi|et ensuite) )', AVEC_INF = new RegExp(DEBUTS_ + PORTE + ' ?(?=' + INF + ')', 'g'), AVEC_QUE = new RegExp(DEBUTS_ + '(' + PORTE + " (?:que|qu') ?|que |qu')(?:je |j'|on )(" + PRON + ')([a-z-]+)(?![\\w-])', 'g');
  function nue(s) {
    let n = sans(s), k = 0, r = '', m, porte = false; AVEC_QUE.lastIndex = 0;
    while ((m = AVEC_QUE.exec(n))) { const nu = /^qu/.test(m[2]); if (nu && !porte) continue; const fin = m.index + m[0].length, v = infinitif(s.slice(fin - m[4].length, fin).toLowerCase()); if (!v) continue; if (m.index && !porte) continue; porte = true; const a = m.index + m[1].length; r += s.slice(k, a) + s.slice(fin - m[4].length - m[3].length, fin - m[4].length) + v; k = fin; }
    s = r + s.slice(k); if (!porte && (m = /^(?:(?:il )?(?:me |nous |m')?(?:faut|faudrait|faudra|manque)|j'ai besoin|on a besoin)(?: aussi| juste| encore)? (?=(?:du|de la|de l'|des|d'|une?|\d+|deux|trois|quatre|cinq|six) ?)(?!.{1,30}(?:heure|min|quart|journee|matinee))/.exec(sans(s)))) { s = s.slice(m[0].length).replace(/^d'(?=une? )/, ''); }
    n = sans(s); k = 0; r = ''; AVEC_INF.lastIndex = 0;
    while ((m = AVEC_INF.exec(n))) { if (m.index && !porte) continue; porte = true; r += s.slice(k, m.index + m[1].length); k = m.index + m[0].length; }
    return (r + s.slice(k)).replace(/(^|\s)([mtsl])'([bcdfgjklmnpqrstvwxz])/g, (x, a, b, c) => a + { m: 'me ', t: 'te ', s: 'se ', l: 'le ' }[b] + c);
  }
  // dans « il faut que je le fasse mardi à 15 h », les seuls mots qui disent le moment
  function essentiel(o, now) {
    const mots = o.dit.split(' '), but = JSON.stringify([o.q, o.r]); let mieux = o.dit;
    for (let l = 1; l < mots.length; l++) for (let i = 0; i + l <= mots.length; i++) { const x = mots.slice(i, i + l).join(' ').replace(/^[,\s]+|[,\s]+$/g, ''), y = x && lire('zzz, ' + x, now); if (y && y.q && y.mot === 'zzz' && JSON.stringify([y.q, y.r || null]) === but) return x; }
    return mieux;
  }
  // un jour choisi dans le calendrier : l'heure dite reste, le reste est oublié
  function auJour(j, q) {
    if (!j) return null; const n = { j };
    if (q && q.h && (!q.dit || /^(matin|midi|après-midi|soir)$/.test(q.dit))) { n.h = q.h; if (q.dit) n.dit = q.dit; else if (q.avant) n.avant = 1; }
    return n;
  }
  // ---------- quand rappeler ----------
  // Rien ne sonne à une heure qu'on n'a pas dite ou choisie. Demandé sans heure, l'appli demande laquelle.
  let MATIN = '09:00'; // l'heure des rappels du matin, réglée dans les paramètres
  const regler = o => { if (o.matin) MATIN = o.matin; };
  const HEURES = { matin: '09:00', midi: '12:00', 'après-midi': '14:00', soir: '19:00' };
  function calcul(t, now, demande) {
    const q = t.q;
    if (q && q.h && !q.dit) {
      const a = +de(q.j, q.h); if (!q.avant) return new Date(a); // l'heure dite, exactement
      const neuf = +de(q.j, MATIN); return new Date(neuf > (t.depuis || +now) && a - neuf >= H / 2 ? neuf : a - H); // « avant 18 h » : à 18 h ce serait trop tard
    }
    if (q && q.avant) return de(iso(plus(de(q.j, '12:00'), -1)), MATIN);
    if (!demande) return null;
    if (!q) return de(iso(plus(auj(new Date(t.depuis || now)), 1)), MATIN); if (q.du) return de(q.du, MATIN); // le lendemain du jour où on l'a demandé
    if (q.dit === 'week-end') return de(iso(plus(de(q.j, '12:00'), -1)), '10:00');
    if (q.dit && HEURES[q.dit]) return de(q.j, HEURES[q.dit]);
    if (q.h) return new Date(+de(q.j, q.h) - H);
    return de(q.j, MATIN);
  }
  // une heure dite, et rien d'autre : ni « le matin », ni « avant 18 h »
  const pile = q => !!(q && q.h && !q.dit && !q.avant);
  // demandé sans dire l'heure : la cloche attend, rien n'est programmé
  const attend = t => !t.fait && t.rappel === true && (t.al ? !!t.al.flou : !pile(t.q));
  function rappel(t, now) {
    if (t.rappel === false || t.fait || t.al && t.al.flou) return null;
    if (!t.al && (!t.rappel || !pile(t.q))) return null;
    // ce qui revient sonne le jour où ça revient, jamais après
    const d = t.al ? de(t.r && t.q && (t.r.jours === 1 || t.al.j > t.q.j) ? t.q.j : t.al.j, t.al.h) : de(t.q.j, t.q.h); return +d > (t.depuis || 0) ? d : null;
  }
  // le moment proposé dans le calendrier du téléphone, jamais posé tout seul (et l'ancienne façon, pour ceux qui l'avaient)
  function ancien(t, now) {
    if (t.rappel === false || t.fait) return null;
    if (t.al) { const d = de(t.al.j, t.al.h); return +d > (t.depuis || 0) ? d : null; }
    if (!t.rappel) return null; // la cloche se tait tant qu'on ne l'a pas demandée
    const d = calcul(t, now, t.rappel), depuis = t.depuis || +now;
    if (!d || +d > depuis) return d;
    if (!t.fixe) { const soir = de(iso(new Date(depuis)), '18:00'); t.fixe = +soir - depuis > H ? +soir : Math.ceil((depuis + H) / 9e5) * 9e5; } // demandé, mais le bon moment est passé : ce soir, ou dans une heure
    return new Date(t.fixe);
  }
  const direRappel = (d, now) => { const x = dire({ j: iso(d), h: p2(d.getHours()) + ':' + p2(d.getMinutes()) }, now); return 'rappel ' + (/^\d+ h|^mi/.test(x) ? 'à ' : '') + x; };
  const auto = (t, now) => calcul(t, now, false); // l'ancienne façon, pour ceux qui l'avaient
  return { vue, changer, versLe, direLong, vague, evenement, attend, ancien, auto, regler, exact, decaler, preciser, alleger, direTemps, lire, MOT_T, MOT_N, direOu, dire, trier, groupe, reponse, renouveler, direJour, direDate, direDedans, rangee, direTout, direPreuve, direRegle, rappel, direRappel, auJour, fin, auj, iso };
})();
