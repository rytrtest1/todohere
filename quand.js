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
  // la journée finit à 5 h du matin, pas à minuit
  const auj = now => { const d = new Date(+now - 5 * H); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); };
  const ecart = (j, now) => Math.round((de(j, '12:00') - plus(auj(now), 0) - 12 * H) / (24 * H));
  // sans accents ni majuscules, mais de la même longueur que l'original
  const sans = s => Array.from(s, c => { const b = c.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); return b.length === c.length ? b : c; }).join('');
  const PARTIE = { matin: '12:00', midi: '14:00', 'apres-midi': '19:00', aprem: '19:00', soir: '23:30' };
  const partie = m => m && (m = m.replace(/^l'/, '').replace('apres midi', 'apres-midi')) in PARTIE ? { h: PARTIE[m], dit: m === 'apres-midi' || m === 'aprem' ? 'après-midi' : m } : {};
  const pa = "(?:\\s+(?:au\\s+|dans\\s+)?(l'apres[- ]midi|matin|midi|apres[- ]midi|aprem|soir))?";

  function jour(n, now) {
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
      || essai(av + "(?:a\\s+|le\\s+|la\\s+)?(noel|reveillon|nouvel an|jour de l'an|saint[- ]valentin|halloween|toussaint)", x => x[1] || /^(a|le|la) /.test(x[0]) ? ok(futur(...{ n: [11, 25], r: [11, 24], u: [11, 31], j: [0, 1], s: [1, 14], h: [9, 31], t: [10, 1] }[x[2] === 'nouvel an' ? 'u' : x[2][0]]), x[1]) : null)
      || essai(av + 'apres[- ]demain' + pa, x => ok(plus(a, 2), x[1], partie(x[2])))
      || essai(av + 'demain' + pa, x => ok(plus(a, 1), x[1], partie(x[2])))
      || essai(av + '(?:le\\s+|ce\\s+)?(' + nj + ')(?:\\s+(prochain|en huit))?' + pa, x => { let k = (JOURS.indexOf(x[2]) - a.getDay() + 7) % 7 || 7; if (x[3] === 'en huit') k += 7; return ok(plus(a, k), x[1], partie(x[4])); })
      || essai("(?:(d'ici|sous)|dans)\\s+(?:a\\s+)?(" + nn + ')\\s+(jour|semaine|mois)s?', x => { const k = nb(x[2]); return ok(x[3] === 'mois' ? new Date(a.getFullYear(), a.getMonth() + k, a.getDate()) : plus(a, k * (x[3] === 'semaine' ? 7 : 1)), x[1]); })
      || essai(av + '(?:ce |le )?(?:week-?end|we)(?: prochain)?', x => { const s = a.getDay() === 0 ? 0 : 7 - a.getDay(); return x[1] === 'avant' ? ok(plus(a, s - 1 > 0 ? s - 1 : 6), 'avant') : ok(plus(a, s), null, { dit: 'week-end' }); })
      || essai("(?:avant la |d'ici la |en |a la )?fin de (?:la )?semaine|cette semaine|dans la semaine", () => ok(plus(a, (7 - a.getDay()) % 7), "d'ici"))
      || essai(av + '(?:la )?semaine prochaine', x => ok(plus(a, ((1 - a.getDay() + 7) % 7 || 7) + (x[1] === 'avant' ? 0 : 6)), x[1] === 'avant' ? 'avant' : "d'ici"))
      || essai("(?:avant |d'ici |pour |a )?(?:la )?fin (?:du|de) mois|ce mois(?:[- ]ci)?|dans le mois", () => ok(new Date(a.getFullYear(), a.getMonth() + 1, 0), "d'ici"))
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
    t.al = { j: iso(d), h: p2(d.getHours()) + ':' + p2(d.getMinutes()) };
  };
  function renouveler(t, now) { const q = t.q && { ...t.q }; suivante(t, now); decaler(t, q); }
  function suivante(t, now) {
    if (!t.r || !t.q) return;
    if (t.fait) { if (iso(auj(new Date(t.fait))) === iso(auj(now))) return; const d = apres(t, t.fait); if (finie(t, d)) return; t.q = a(t, d); if (t.r.fois) t.r = { ...t.r, fois: t.r.fois - 1 }; t.fait = null; if (t.sous) t.sous.forEach(x => { x.f = 0; }); delete t.fixe; }
    if (t.r.jours > 1 || !t.r.jours && !t.r.sem && !t.r.le && !t.r.rang) return;
    const ce = iso(auj(now)); for (let k = 0; k < 400; k++) { const p = de(t.q.j, '00:00'), d = t.r.jours ? plus(p, 1) : t.r.sem && t.r.n > 1 ? plus(p, 7 * t.r.n) : depuis(t.r, plus(p, 1)); if (iso(d) > ce || finie(t, d)) break; t.q = a(t, d); if (t.r.fois) t.r = { ...t.r, fois: t.r.fois - 1 }; delete t.fixe; }
  }
  const liste = l => l.length > 1 ? l.slice(0, -1).join(', ') + ' et ' + l[l.length - 1] : l[0];
  const direRegle = (r, dit, h) => direSeule(r, dit) + (h ? ' ' + h : '') + (r.fin ? ', jusqu’au ' + (+r.fin.slice(8) === 1 ? '1er' : +r.fin.slice(8)) + ' ' + MOIS[+r.fin.slice(5, 7) - 1] : '');
  function direSeule(r, dit) {
    if (r.hj) return (r.fois ? '' : 'chaque ') + liste(r.sem.map(j => JOURS[j] + (r.hj[j] ? ' ' + lh(r.hj[j]) : '')));
    if (r.fois) return liste(r.sem.map(j => JOURS[j]));
    if (r.rang) return 'le ' + (r.rang < 0 ? 'dernier' : ['premier', 'deuxième', 'troisième', 'quatrième'][r.rang - 1]) + ' ' + JOURS[r.j] + ' du mois';
    if (r.sem) { const c = r.sem.join(); const sur = r.n > 1 ? ' sur ' + (['', '', 'deux', 'trois', 'quatre'][r.n] || r.n) : ''; return r.we ? (sur ? 'un week-end' + sur : 'chaque week-end') : sur ? 'un ' + liste(r.sem.map(j => JOURS[j])) + sur : c === '1,2,3,4,5' ? 'du lundi au vendredi' : r.sem.length === 6 ? 'chaque jour sauf ' + JOURS[[0, 1, 2, 3, 4, 5, 6].find(j => !r.sem.includes(j))] : 'chaque ' + liste(r.sem.map(j => JOURS[j])) + (dit ? ' ' + dit : ''); }
    if (r.jours) return r.jours === 1 ? 'chaque jour' : r.jours === 7 ? 'chaque semaine' : r.jours % 7 ? 'tous les ' + r.jours + ' jours' : 'toutes les ' + r.jours / 7 + ' semaines';
    if (r.mois) return r.le ? 'le ' + (r.le === 1 ? '1er' : r.le) + (r.mois > 1 ? ', tous les ' + r.mois + ' mois' : ' de chaque mois') : r.mois === 1 ? 'chaque mois' : 'tous les ' + r.mois + ' mois';
    return r.ans === 1 ? 'chaque année' : 'tous les ' + r.ans + ' ans';
  }
  const direJour = (t, now) => !t.q ? 'sans date' : dire(t.r && t.r.jours === 1 && t.q.dit ? { j: t.q.j } : t.q, now);
  // la vue des dates : le jour en titre, et sous la tâche seulement ce que le titre ne dit pas
  const direDate = (j, now) => { const d = de(j, '12:00'), k = ecart(j, now); return k === 0 ? 'aujourd’hui' : k === 1 ? 'demain' : JOURS[d.getDay()] + ' ' + (d.getDate() === 1 ? '1er' : d.getDate()) + ' ' + MOIS[d.getMonth()] + (Math.abs(k) > 330 ? ' ' + d.getFullYear() : ''); };
  function direDedans(t) {
    const q = t.q, h = q.h && !q.dit ? lh(q.h) : ''; if (t.r && !t.r.hj && !t.r.fois) return direRegle(t.r, q.dit === 'heure' ? null : q.dit, h);
    return q.avant && h ? 'avant ' + h : (q.avant || q.dici) && !h ? 'au plus tard' : h || (q.dit && q.dit !== 'heure' ? q.dit : '');
  }
  // ce qu'on lit sous la tâche
  function direTout(t, now) {
    if (!t.q) return ''; if (!t.r) return dire(t.q, now);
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
  const direPreuve = (t, now) => t.r && (t.r.hj || t.r.fois) && t.q ? direRegle(t.r, null, !t.r.hj && t.q.h && !t.q.dit ? lh(t.q.h) : t.r.jours ? '' : t.q.dit) : direTout(t, now); // au-dessus de la bulle : toute la règle
  function lireMoment(phrase, now) {
    const s = phrase.normalize('NFC').replace(/[’`´]/g, "'").replace(/[\s\u00a0\u202f]+/g, ' ').trim(), x = repete(sans(s));
    if (!x) return lireUne(phrase, now);
    let reste = propre((s.slice(0, x.a) + ' ' + s.slice(x.b)).replace(/[\s,]*(?:etc\.*|et cetera|ainsi de suite)\s*$/i, '')); const r = x.r, a = auj(now); let m;
    if (!r.fois && (m = new RegExp("(?<![\\w-])(?:pendant|durant) (" + nn + ') (jour|semaine|mois)s?(?![\\w-])').exec(sans(reste)))) { const k = nb(m[1]); r.fin = iso(m[2] === 'mois' ? plus(new Date(a.getFullYear(), a.getMonth() + k, a.getDate()), -1) : plus(a, k * (m[2] === 'semaine' ? 7 : 1) - 1)); reste = propre(reste.slice(0, m.index) + ' ' + reste.slice(m.index + m[0].length)); }
    else if (!r.fois && (m = /(?<![\w-])(?:jusqu'au|jusqu'a|jusqu'en) .+$/.exec(sans(reste)))) { const f = jour(sans(reste).slice(m.index).replace(/^jusqu'a (?=le )/, 'jusqu\'au '), now); if (f) { r.fin = f.j; reste = propre(reste.slice(0, m.index + f.a) + ' ' + reste.slice(m.index + f.b)); } }
    const lu = reste ? lireUne(reste, now) : { mot: '', q: null, seul: true }, q = { ...(lu.q || {}) }; if (x.h && !q.h) q.h = x.h;
    delete q.avant; delete q.dici; if (x.partie) { const p = partie(x.partie.replace(/s$/, '')); if (p.h && !q.h) { q.h = p.h; q.dit = p.dit; } else if (/nuit/.test(x.partie) && !q.h) { q.h = '23:00'; } }
    const dite = lu.q && !lu.heureSeule; // « tous les mois à partir du 5 », « chaque année le 14 mars »
    if (dite && r.mois) r.le = +q.j.slice(8); if (dite && r.ans) r.le = q.j.slice(5);
    let d = dite && !r.sem && !r.rang ? de(q.j, '00:00') : depuis(r, a);
    if (r.hj) { for (let k = 0; k < 8; k++) { const h = r.hj[d.getDay()]; if (h && +de(iso(d), h) < +now) { d = depuis(r, plus(d, 1)); continue; } delete q.dit; if (h) q.h = h; else delete q.h; break; } }
    if (!r.hj && !dite && q.h && !q.dit && +de(iso(d), q.h) < +now) d = r.jours ? plus(d, 1) : depuis(r, plus(d, 1)); // l'heure d'aujourd'hui est passée
    q.j = iso(d);
    return { mot: lu.mot.replace(/\s+(?:a partir|à partir)(?: du| de)?$/i, ''), q, r, seul: !reste || !!lu.seul };
  }
  function lireUne(phrase, now) {
    let s = phrase.normalize('NFC').replace(/[’`´]/g, "'").replace(/[\s\u00a0\u202f]+/g, ' ').trim(), n = sans(s);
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
    if (j) { if (tient(j)) garde = true; else coupes.push(j); }
    const reste = j ? n.slice(0, j.a) + ' '.repeat(j.b - j.a) + n.slice(j.b) : n;
    h = heure(reste); if (h) { if (tient(h)) garde = true; else coupes.push(h); }
    if (!j && !h) return rien;
    coupes.sort((a, b) => b.a - a.a).forEach(c => { s = s.slice(0, c.a) + ' ' + s.slice(c.b); });
    const q = { j: j ? j.j : null, h: h ? h.h : j.h || null };
    if (!q.j) { const d = de(iso(now), q.h); q.j = iso(+d < +now - 30 * 6e4 ? plus(now, 1) : now); }
    if (!h && j.dit) { q.dit = j.dit; if (j.ce) q.ce = 1; }
    if (j && j.avant || h && h.avant || garde) q.avant = 1; else if (j && j.dici && !h) q.dici = 1;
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
  const VERS = /(?<![\w-])(?:aller|etre|rentrer|retourner|arriver|partir|venir|revenir|ramener|rapporter|apporter|amener|emmener|porter|livrer|deposer|passer$|inviter|rester|laisser|oublie|r?appeler|telephoner|ecrire|prevenir)(?![\w-])/, VERS_DEHORS = /(?<![\w-])(?:manger|diner|dejeuner|jouer|dormir|mettre|etendre|sortir|courir)(?![\w-])/;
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
    let t = 0, e = 0, m;
    for (let tour = 0; tour < 3; tour++) {
      const n = sans(s), k = !e && NRJ.find(x => (m = x[1].exec(n)) && franc(n, m)); if (k) { e = k[0]; s = s.slice(0, m.index).trim(); continue; }
      const c = !t && TEMPS.find(x => (m = x[1].exec(n)) && franc(n, m)); if (c) { t = c[0]; s = s.slice(0, m.index).trim(); continue; }
      break;
    }
    const n = sans(s), d = DUREE.exec(n);
    if (!t && d && !PAS_DUREE.test(n.slice(0, d.index))) { t = +d[1] <= 15 ? 1 : +d[1] <= 60 ? 2 : 3; if (/(?:^|[,(])\s*(?:ca prend |environ )?$/.test(n.slice(0, d.index)) && !n.slice(d.index + d[0].length).trim()) s = s.slice(0, d.index).replace(/[\s,(]*(?:ça prend |environ )?$/i, ''); }
    return { s, la: { ...(t ? { tps: t } : {}), ...(e ? { nrj: e } : {}) } };
  }
  /** « jeudi 18 h », « la veille à 20 h », « 2 jours avant », « 30 min avant » -> { j, h } ; q : le moment de la tâche */
  function exact(txt, q, now) {
    const n = sans(txt.normalize('NFC').replace(/[’`´]/g, "'").replace(/\s+/g, ' ').trim()).replace(/[\s.!)]+$/, ''), a_ = q && q.j; let m;
    const heureDe = x => { if (!x) return MATIN; const lu = lireMoment(/^(?:a|vers) /.test(x) ? x : 'a ' + x, now), y = lu.q && lu.seul ? lu : lireMoment(x, now); return y.q && y.seul && y.heureSeule ? y.q.dit ? HEURES[y.q.dit] || MATIN : y.q.h : null; };
    if ((m = new RegExp("^(?:(la veille)|(le jour meme)|(" + nn + ") (jour|semaine)s? avant)(?:,? (.+))?$").exec(n))) { const h = a_ && heureDe(m[5]); return h ? { j: iso(plus(de(a_, '12:00'), m[1] ? -1 : m[2] ? 0 : -nb(m[3]) * (m[4] === 'semaine' ? 7 : 1))), h } : null; }
    if ((m = new RegExp("^(?:(une demi[- ]heure)|(un quart d'heure)|(" + nn + ") ?(min|mn|minutes?|h|heures?)) avant$").exec(n))) { if (!a_ || !q.h || q.dit) return null; const d = new Date(+de(a_, q.h) - 6e4 * (m[1] ? 30 : m[2] ? 15 : nb(m[3]) * (m[4][0] === 'h' ? 60 : 1))); return { j: iso(d), h: p2(d.getHours()) + ':' + p2(d.getMinutes()) }; }
    for (const x of [n, 'a ' + n]) { const lu = lireMoment(x, now); if (lu.q && lu.seul && !lu.r) return { j: lu.heureSeule && a_ ? a_ : lu.q.j, h: lu.q.dit ? HEURES[lu.q.dit] || MATIN : lu.q.h || MATIN }; } return null;
  }
  const PUIS = /^(.*\S)[\s,;:(–-]+(?:et |avec )?(?:(?:mets|mettre|ajoute) )?(?:un )?(?:rappel(?![\w-])|rappelle[- ]moi|previens[- ]moi)\s*:?\s+(.+)$/, PAS_PUIS = /(?:^|\s)(?:faire|envoyer|mettre|prendre|programmer|prevoir|vaccin|dose|un|le|mon|son|ce|du)$/;
  function lire(phrase, now) {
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
    else if ((m = FORT_APRES.exec(n)) && !NOMS.test(n.slice(0, m.index))) { x = s.slice(0, m.index); imp = true; }
    else if ((m = FORT_AVANT.exec(n))) { x = s.slice(m[0].length); imp = true; }
    else if ((m = /\s*!{2,}\s*$/.exec(n))) { x = s.slice(0, m.index); imp = true; }
    if (x === null) { // « …, important, rappel » ou « … important demain » : on regarde ce qui reste une fois le jour et le rappel enlevés
      const lu = lireRappel(phrase, now), k = lu.mot === s.replace(/'/g, '’') ? null : FORT_APRES.exec(sans(lu.mot)); if (!k || !k.index || NOMS.test(sans(lu.mot).slice(0, k.index))) return lu;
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
  const fin = q => q.avant && !q.h ? +de(q.j, '00:00') + 5 * H : +de(q.j, q.h) + (q.h ? 0 : 5 * H);
  const lh = h => { const [a, b] = h.split(':').map(Number); return a === 12 && !b ? 'midi' : a === 23 && b === 59 ? 'minuit' : a + ' h' + (b ? ' ' + p2(b) : ''); };
  function dire(q, now) {
    const k = ecart(q.j, now), d = de(q.j, '12:00');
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
  const ceJour = t => { const q = t.q, n = sans(t.mot); return !q.avant && !q.dici && (!!q.h && !q.dit || RDV.test(n) && !AVANT.test(n)); };
  // 1 : aujourd'hui, 2 : faisable et ça a une fin, 3 : faisable et sans fin, 4 : pas encore
  function groupe(t, now) {
    if (!t.q) return t.imp ? 2 : 3; // important et sans date : juste après aujourd'hui, avant le reste de la semaine
    const k = ecart(t.q.j, now), dernier = fin(t.q) <= +plus(auj(now), 1) + 5 * H;
    const bientot = t.q.h && fin(t.q) - now < 12 * H || t.q.ce && t.q.j <= iso(now);
    return k <= 0 || dernier || bientot ? 1 : t.r ? 4 : !ceJour(t) && k < (t.q.dici ? 9 : 7) ? 2 : 4;
  }
  // parmi les « sans fin », celles dont on ne sait rien passent avant celles où la personne a dit « pas de date »
  function trier(l, now) {
    return l.map((t, i) => [groupe(t, now), t.q ? fin(t.q) : t.sans ? 1 : 0, i, t]).sort((a, b) => a[0] - b[0] || (a[0] < 4 ? !!b[3].imp - !!a[3].imp : 0) || a[1] - b[1] || a[2] - b[2]).map(x => x[3]);
  }
  // la réponse à « pour quand ? » : une phrase qui ne dit qu'un moment. Sinon c'est une nouvelle chose à faire.
  const DEBUT = /^(?:(?:euh|heu|ben|bah|alors|non|oui|en fait|plutot|c'est|ce sera|ca serait|disons|pour|a faire)[\s,]+)+/;
  const JAMAIS = /^(?:sans date|pas de date|aucune(?: date)?|non|rien|peu importe|je (?:ne )?sais pas|je sais pas|on verra|quand je (?:peux|veux)|un jour|un de ces jours|plus tard|pas presse|rien ne presse|ca peut attendre)$/;
  function reponse(phrase, now) {
    const s = phrase.normalize('NFC').replace(/[’`´]/g, "'").replace(/\s+/g, ' ').replace(/[\s.!]+$/, '').trim(), n = sans(s); if (!n) return null;
    { const m = /^(?:non,? |plutot )?(?:un )?(?:rappel|rappelle[- ]moi|previens[- ]moi)\s*:?\s+(.+)$/.exec(n); if (m && exact(m[1], { j: iso(auj(now)), h: '23:00' }, now)) return { alarme: m[1] }; } // le rappel seulement, pas la date
    const c = (DEBUT.exec(n) || [''])[0].length;
    if (JAMAIS.test(n) || JAMAIS.test(n.slice(c))) return { q: null };
    for (const x of [s, s.slice(c), 'à ' + s.slice(c)]) { const lu = lire(x, now), la = { ...('ou' in lu ? { ou: lu.ou } : {}), ...(lu.tps ? { tps: lu.tps } : {}), ...(lu.nrj ? { nrj: lu.nrj } : {}) }; if (lu.seulOu || lu.seulCran) return la; if (lu.seulImp) return { ...la, imp: lu.imp }; if (lu.seulRappel) return { ...la, rappel: lu.rappel, ...('imp' in lu ? { imp: lu.imp } : {}) }; if (lu.q && lu.seul) return { ...la, q: lu.q, r: lu.r || null, heureSeule: lu.heureSeule, ...('rappel' in lu ? { rappel: lu.rappel } : {}), ...('imp' in lu ? { imp: lu.imp } : {}) }; }
    return null;
  }
  /** La note est ouverte : « ça prend 15 min », « mets-la vendredi, c'est dehors ». Tout ce qui est dit doit la concerner, sinon null : c'est autre chose. */
  const VERBE = "(?:(?:ca|cela|il|elle|on|j'en ai|j'ai|y) )?(?:(?:me|m'en|en|va|devrait|doit|peut|y|a) )*(?:prend|prends|prendre|prendra|dure|durer|durera|faut|faudra|faudrait|compte|compter|demande|ai) (?:(?:moi|environ|a peu pres|bien|max|au moins|moins d'|plus d'|pour|au|dans les|genre|en) ?)*";
  const PETITS = new Set("ca c' c est cela il elle on je j' j y le la les l' l un une de du des d' d et a au en pour par sur mets mettre met mets-le mets-la mettons prend prends prendre prendra dure faut faudra faudrait devrait va vais fais faire fais-le fais-la plutot finalement fait non oui alors euh heu bah ben bon donc sera serait deplace deplace-la deplace-le decale decale-la decale-le reporte reporte-la reporte-le repousse avance change changer passe passer passe-la passe-le date jour heure lieu temps energie duree environ moi me m' te plus tache chose truc note modifie modifier stp svp s'il plait etre peut doit dois genre demande beaucoup juste bien tres assez aussi celle-la celui-la la-bas ici y'a ce cette tout".split(' '));
  function preciser(phrase, t, now) {
    let s = phrase.normalize('NFC').replace(/[’`´]/g, "'").replace(/\s+/g, ' ').replace(/[\s.!]+$/, '').trim(), m; const o = {}, oter = m => { s = propre(s.slice(0, m.index) + ' ' + s.slice(m.index + m[0].length)); }, E = r => (m = new RegExp('(?<![\\w-])(?:' + r + ')(?![\\w-])').exec(sans(s)));
    if (!s) return null;
    if (E("(?:enleve|retire|coupe|supprime|sans|plus|pas)(?: de| le| les| la| du)? (?:rappel|sonnerie|cloche)")) { o.rappel = false; oter(m); }
    else if ((m = /(?<![\w-])(?:mets |ajoute )?(?:(?:un |le )?rappel|rappelle[- ]moi|previens[- ]moi)\s*:?\s+(.+)$/.exec(sans(s)))) { const al = exact(m[1], t.q, now); if (al) { o.al = al; o.rappel = true; oter(m); } }
    if (E("(?:enleve|retire|supprime|sans|plus|pas)(?: de| la| du)? (?:date|jour)")) { o.q = null; oter(m); }
    if (E("(?:n'importe ou|partout|peu importe (?:ou|le lieu)|(?:enleve|retire|sans|pas de) (?:le )?lieu)")) { o.ou = null; oter(m); }
    if (E("(?:c'est |ce n'est |n'est )?(?:plus|pas) (?:si |tres |vraiment )?(?:important|urgent)e?")) { o.imp = false; oter(m); }
    // « repousse d'une semaine » : à partir de sa date, ou d'aujourd'hui
    if (E("(?:(repousse|decale|reporte|recule)|avance)(?:[- ]l[ae])? (?:de |d')(" + nn + ") (jour|semaine|mois)s?")) { const k = nb(m[2]) * (m[1] ? 1 : -1), d = t.q ? de(t.q.j, '12:00') : auj(now); o.q = { ...(t.q || {}), j: iso(m[3] === 'mois' ? bout(d.getFullYear(), d.getMonth() + k, d.getDate()) : plus(d, k * (m[3] === 'semaine' ? 7 : 1))) }; o.r = t.r || null; oter(m); }
    const u = nn + '|\\d{1,3}', MIN = '(' + u + ') ?(?:min|mn|minutes?)|(une demi[- ]heure|(?:un |deux |trois )?quarts? d\'heure)', HEU = '(' + u + ') ?(?:h|heures?)(?: ?(?:\\d\\d|et demie?|et quart))?|(?:toute )?(?:la|une) (?:journee|matinee|soiree)|(des heures|longtemps)';
    if (E("(?:" + VERBE + ")?(?:pas (?:tres |bien )?longtemps|deux secondes|rapide|vite fait)")) { o.tps = 1; oter(m); }
    else if (E("(?:" + VERBE + ")?(?:" + MIN + ")") && !/^ avant/.test(sans(s).slice(m.index + m[0].length)) && !PAS_DUREE.test(sans(s).slice(0, m.index))) { const k = m[1] ? nb(m[1]) : /demi/.test(m[2]) ? 30 : /trois/.test(m[2]) ? 45 : /deux/.test(m[2]) ? 30 : 15; o.tps = k <= 15 ? 1 : k <= 60 ? 2 : 3; oter(m); }
    else if (E(VERBE + "(?:" + HEU + ")")) { o.tps = m[1] && nb(m[1]) === 1 && !/demi|quart|\d\d$/.test(m[0]) ? 2 : 3; oter(m); }
    if (E("(?:c'est |assez |tres |plutot )*(?:facile|pas fatigant|tranquille)")) { o.nrj = 1; oter(m); } else if (E("(?:c'est |assez |tres |plutot )*(?:difficile|dur|fatigant|penible)")) { o.nrj = 3; oter(m); }
    let reste = s;
    if (s) { const lu = lire('zzz ' + s, now), virgule = lire('zzz, ' + s, now), seul = reponse(s, now), x = [virgule, lu].sort((a, b) => a.mot.length - b.mot.length)[0]; reste = x.mot.replace(/^zzz[\s,]*/, ''); let y = x;
      if (seul && !seul.alarme) { y = seul; reste = ''; } else if (/^zzz/.test(x.mot) === false) return null;
      if (y.r && t.q && y.q && y.q.j === iso(auj(now)) && !y.r.sem && !y.r.rang && !y.r.le) { o.r = { ...y.r, ...(y.r.mois ? { le: +t.q.j.slice(8) } : y.r.ans ? { le: t.q.j.slice(5) } : {}) }; o.q = { ...t.q, ...(y.q.h ? { h: y.q.h } : {}) }; } // « tous les mois » : à partir de sa date
      else if (y.q) { o.q = y.q; o.r = y.r || null; if (y.heureSeule) o.heureSeule = true; } else if (y.sans || seul && 'q' in seul && !seul.q) o.q = null;
      for (const k of ['ou', 'imp', 'rappel']) if (k in y && !(k in o)) o[k] = y[k]; for (const k of ['tps', 'nrj']) if (y[k] && !o[k]) o[k] = y[k]; }
    const mots = sans(reste).replace(/([cdjlmsyt])'/g, "$1' ").split(/[\s,;:.!?]+/).filter(Boolean);
    return Object.keys(o).length && mots.every(x => PETITS.has(x)) ? o : null;
  }
  // un jour choisi dans le calendrier : l'heure dite reste, le reste est oublié
  function auJour(j, q) {
    if (!j) return null; const n = { j };
    if (q && q.h && (!q.dit || /^(matin|midi|après-midi|soir)$/.test(q.dit))) { n.h = q.h; if (q.dit) n.dit = q.dit; else if (q.avant) n.avant = 1; }
    return n;
  }
  // ---------- quand rappeler ----------
  // De lui-même quand la phrase donne une heure (à cette heure-là, exactement) ou une limite (« avant vendredi » : la veille, à 9 h).
  // Choisi (« rappel jeudi 18 h », ou dans la note ouverte) : ce jour-là, à cette heure-là, et rien d'autre.
  // Demandé (« rappelle-moi », ou la cloche), il trouve toujours un moment.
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
    if (!q) return de(iso(plus(auj(new Date(t.depuis || now)), 1)), MATIN); // le lendemain du jour où on l'a demandé
    if (q.dit === 'week-end') return de(iso(plus(de(q.j, '12:00'), -1)), '10:00');
    if (q.dit && HEURES[q.dit]) return de(q.j, HEURES[q.dit]);
    if (q.h) return new Date(+de(q.j, q.h) - H);
    return de(q.j, MATIN);
  }
  function rappel(t, now) {
    if (t.rappel === false || t.fait) return null;
    if (t.al) { const d = de(t.al.j, t.al.h); return +d > (t.depuis || 0) ? d : null; }
    const d = calcul(t, now, t.rappel), depuis = t.depuis || +now;
    if (!d || +d > depuis) return d;
    if (!t.rappel) return null; // trop tard pour prévenir de lui-même, et personne n'a rien demandé
    if (!t.fixe) { const soir = de(iso(new Date(depuis)), '18:00'); t.fixe = +soir - depuis > H ? +soir : Math.ceil((depuis + H) / 9e5) * 9e5; } // demandé, mais le bon moment est passé : ce soir, ou dans une heure
    return new Date(t.fixe);
  }
  const direRappel = (d, now) => { const x = dire({ j: iso(d), h: p2(d.getHours()) + ':' + p2(d.getMinutes()) }, now); return 'rappel ' + (/^\d+ h|^mi/.test(x) ? 'à ' : '') + x; };
  return { regler, exact, decaler, preciser, lire, MOT_T, MOT_N, direOu, dire, trier, groupe, reponse, renouveler, direJour, direDate, direDedans, direTout, direPreuve, direRegle, rappel, direRappel, auJour, fin, auj, iso };
})();
