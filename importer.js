/* Une liste venue d'ailleurs : un texte collé, ou une capture d'écran lue dans le téléphone (l'image n'en sort pas).
   Une ligne, une tâche. Un titre donne son lieu aux lignes du dessous, ou devient une liste. Ce qui est coché est mis de côté. */
(() => {
  const Q = Quand;
  const sans = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe').replace(/[’`´]/g, "'").toLowerCase().trim();
  // ce qui est devant une ligne : une case, un rond, un tiret… y compris tels qu'une capture les fait lire
  const FAIT = /^(?:\[\s?[xX✓✔vV]\s?\]|\((?:[xX✓✔vV])\)|[☑✅✔✓🗹●◉⦿]\uFE0F?|[@©®](?=\s))\s*/u, LIBRE = /^(?:\(\s?\)|\[\s?\]|[○◯⚪☐□❏❑▢]\uFE0F?|[-–—•·∙*‣◦▪➤→]+(?=\s|[^\s\d-])|\+(?=\s)|[oO0Q°»><«‹](?=\s+\S)|e(?=\s+\S)|\d{1,2}[.)](?=\s))\s*/u, APRES = /\s*[✓✔✅☑]\uFE0F?\s*$/u;
  // l'habillage des applis et du téléphone, qu'une capture lit aussi
  const BRUIT = /^(?:\W*(?:nouveau rappel|nouvelle (?:tache|liste|note)|ajouter (?:une |un |a la )?(?:tache|liste|element|rappel|note).*|new (?:reminder|list|task)|add (?:a )?(?:task|list|item).*|mes listes|my lists|termin(?:e|ee|es|ees)?(?: \(\d+\))?|completed?(?: \(\d+\))?|\d+ termines?.*|\d+ completed.*|effacer|afficher(?: les termines)?|masquer.*|modifier|ok|edit|done|rechercher|search|partager|retour|toutes?|all|epinglee?s?|listes?|accueil|inbox|boite de reception)\W*|\W*|[‹<«] ?[\wà-ÿ']+(?: [\wà-ÿ']+)?|\W*\d{1,2}[:h.]\d\d(?:\W+(?:[2-5]g|lte|wi-?fi|\d{1,3}\s?%?|[a-z]{1,3}))*\W*|\d{1,3}\s?%|[2-5]g|\d{1,3}|(?:merci|bonjour|bonsoir|salut|coucou|hello|bisous?|bises?|a \+|a plus|a tout(?: a l'heure)?|ok|stp|svp|s'il te plait)(?: (?:beaucoup|a toi|maman|papa|d'avance))?\W*)$/;
  // la façon de demander, dans un message
  const DEMANDE = /^(?:(?:est-ce que )?tu (?:peux|pourrais|pourras|penses a|penseras a)|peux-tu|pourrais-tu|pense a|n'oublie pas (?:de |d')?|oublie pas (?:de |d')?|il faut(?:drait)?(?: que tu)?|faut) ?/;
  const LIEUX = [[/^(?:a la |la |chez moi|chez nous|dans l'?)?(?:maison|appart(?:ement)?|chez moi|chez nous|domicile|home)$/, 'maison'], [/^(?:au |le )?(?:travail|bureau|boulot|taf|job|pro|work|office)$/, 'travail'], [/^(?:dehors|exterieur|en ville|ville|sorties?|en deplacement|outside|errands)$/, 'dehors']];
  const VAGUE = /^(?:a faire|to ?-?do(?: list)?|todo|choses a faire|ma liste|liste|rappels?|reminders|notes?|taches?|tasks|divers|autres?|perso(?:nnel)?|aujourd'?hui|cette semaine|semaine|plus tard|un jour|en cours|general|vrac|idees?)$/, FORT = /^(?:important(?:es?|s)?|urgent(?:es?|s)?|priorites?|prioritaires?)$/;
  // « lun. 4 janv. », « 9:30 » : tels que les applis les abrègent
  const MOIS = { janv: 'janvier', fevr: 'février', fev: 'février', avr: 'avril', juil: 'juillet', sept: 'septembre', oct: 'octobre', nov: 'novembre', dec: 'décembre' }, JOURS = { lun: 'lundi', mar: 'mardi', mer: 'mercredi', jeu: 'jeudi', ven: 'vendredi', sam: 'samedi', dim: 'dimanche' };
  const clair = s => s.replace(/(\d{1,2}):(\d\d)(?!\d)/g, '$1h$2').replace(/(\d{1,2}(?:er)?) (janv|f[ée]vr?|avr|juil|sept|oct|nov|d[ée]c)(?:\.|(?![\wà-ÿ]))/gi, (_, n, m) => n + ' ' + MOIS[sans(m)]).replace(/(^|[ ,(])(lun|mar|mer|jeu|ven|sam|dim)(?:\.,?|,)? (?=\d)/gi, (_, a, j) => a + JOURS[sans(j)] + ' ');
  // le titre dit un lieu, mais la tâche peut en dire un autre : « Maison », puis « rendre les livres à la bibliothèque »
  const ailleurs = (lu, lieu) => { const D = typeof Devine !== 'undefined' ? Devine : null, g = D && D.supposer({ mot: lu.mot, sous: (lu.sous || []).map(m => ({ m })) }, {}); return !!g && !!g.ou && g.ou !== lieu; };
  const nu = s => s.replace(/[\s:.\-–]+$/, '').trim();
  const petit = s => /^[A-ZÀ-ÖØ-Þ][a-zà-öø-ÿœ']/.test(s) && (Q.verbe(s) || /^(?:Le|La|Les|Un|Une|Des|Du|De|Mon|Ma|Mes|Faire|Courses|Commissions|Lessive|Ménage|Poubelles|Vaisselle)(?![\wà-ÿ])/.test(s)) ? s[0].toLowerCase() + s.slice(1) : s; // « Appeler Paul » devient « appeler Paul »

  // les sous-tâches des deux, chacune une fois, sous la même mère
  function reunir(a, b) {
    const L = (a.sous || []).map((m, k) => [m, a.d && a.d[k] ? 1 : 0]), d = b.d || []; let ou = L.length; const trouve = (m, p) => L.findIndex(x => sans(x[0]) === sans(m) && x[1] === p), finDe = i => { let j = i + 1; while (j < L.length && L[j][1]) j++; return j; };
    (b.sous || []).forEach((m, k) => { const p = d[k] ? 1 : 0; if (!p) { const i = trouve(m, 0); if (i < 0) { L.push([m, 0]); ou = L.length; } else ou = finDe(i); } else if (trouve(m, 1) < 0) L.splice(ou++, 0, [m, 1]); });
    if (L.some(x => x[1])) a.d = L.map(x => x[1]); return L.map(x => x[0]);
  }

  /** texte -> [{ lu, fait, double }] ; deja : les tâches déjà dans l'appli */
  function lireListe(texte, now, deja = []) {
    const brutes = texte.normalize('NFC').replace(/\r/g, '').split('\n'), L = [];
    for (const b of brutes) {
      const cran = /^[\t\u00a0 ]*/.exec(b)[0].replace(/\t/g, '    ').length;
      const x = b.replace(/[\t\u00a0\u202f ]+/g, ' ').trim(); if (!x) { if (L.length && !L[L.length - 1].vide) L.push({ vide: true }); continue; }
      let s = x.replace(/^\|\s*/, ''), fait = false, marque = false, m; if (BRUIT.test(sans(s)) && !LIEUX.some(l => l[0].test(sans(nu(s)))) && !(/^[‹<«]/.test(s) && Q.verbe(s.replace(/^[‹<«]\s?/, '')))) continue;
      for (let k = 0; k < 2; k++) if ((m = FAIT.exec(s))) { fait = marque = true; s = s.slice(m[0].length); } else if ((m = LIBRE.exec(s))) { marque = true; s = s.slice(m[0].length); }
      if (APRES.test(s)) { fait = true; s = s.replace(APRES, ''); } s = s.trim(); if (!/[a-zà-ÿ0-9]/i.test(s) || BRUIT.test(sans(s))) continue; L.push({ s, fait, marque, cran });
    }
    // une ligne à puce décalée appartient à celle du dessus qui l'est moins
    // et à la troisième profondeur, à la sous-tâche du dessus. Plus profond, on reste là
    let tete = null, mere = null; for (const x of L) if (x.marque) { if (tete && x.cran >= tete.cran + 2) { x.dans = tete; if (mere && x.cran >= mere.cran + 2) x.d = 1; else mere = x; (tete.sous ||= []).push(x); } else { tete = x; mere = null; } }
    // « demain, 10:00 » écrit sous une sous-tâche : c'est son moment à elle
    { let u = null; for (const x of L) { if (x.vide) continue; if (x.dans) { u = x; continue; } if (x.marque) { u = null; continue; } if (u) { const s = Q.lire(clair(x.s), now); if (s.q && s.seul) { u.s += ', ' + x.s; x.pris = 1; } u = null; } } }
    const pleines = L.filter(x => !x.vide), marquees = pleines.filter(x => x.marque).length, puces = marquees >= 2 && marquees * 3 >= pleines.length, R = []; let titre = null;
    const suivante = k => { for (let i = k + 1; i < L.length; i++) if (!L[i].vide) return L[i]; return null; };
    const une = s => { const lu = Q.lire(clair(s), now); return { ...lu, mot: petit(lu.mot) }; };
    // « courses » et ce qui est décalé dessous : une tâche et sa liste. Ce qui a son propre jour (« rdv » : « dentiste, 12/03 9h ») devient une tâche à part, qui garde le nom du dessus
    const bas = s => s.replace(/^[A-ZÀ-Þ](?=[a-zà-ÿ])/, c => c.toLowerCase());
    function famille(x, T) {
      const n = sans(nu(x.s)), lieu = (LIEUX.find(l => l[0].test(n)) || [])[1], fort = FORT.test(n), range = lieu || fort || VAGUE.test(n), a = une(nu(x.s)), ajoute = (lu, dit, fait) => { if (T && T.lieu && !lu.ou && !ailleurs(lu, T.lieu)) lu.ou = T.lieu; if (T && T.imp) lu.imp = true; R.push({ lu, dit, fait }); };
      // chaque sous-tâche avec ce qu'elle contient
      const G = []; for (const y of x.sous) { const o = { y, lu: une(y.s), fait: x.fait || y.fait, l: [] }; if (!o.lu.mot) continue; if (y.d && G.length) G[G.length - 1].l.push(o); else G.push(o); }
      const S = [], D = [], seules = []; const pose = (o, d) => { S.push(o.lu.mot); D.push(d); };
      for (const g of G) {
        const l = g.l.filter(o => { if (!o.lu.q && !o.lu.r) return true; seules.push([o, g.lu.mot]); return false; }), reste = l.filter(o => !o.fait);
        if (range || g.lu.q || g.lu.r) { if (reste.length) { g.lu.sous = reste.map(o => o.lu.mot); } seules.push([g, range ? '' : a.mot]); } else { if (g.fait && !x.fait) continue; pose(g, 0); (x.fait ? l : reste).forEach(o => pose(o, 1)); }
      }
      if (!range && (S.length || Q.verbe(a.mot) || a.q || a.r)) ajoute(S.length ? { ...a, mot: bas(a.mot), sous: S, d: D } : a, x.s, x.fait);
      for (const [{ y, lu, fait }, nom] of seules) { if (lieu && !lu.ou) lu.ou = lieu; if (fort) lu.imp = true; if (nom && !Q.verbe(lu.mot)) lu.mot = /^(?:rdv|rendez-?vous)$/.test(sans(nom)) ? nom + ' ' + lu.mot : lu.mot + ' (' + bas(nom) + ')'; ajoute(lu, y.s, fait); }
    }
    L.forEach((x, k) => {
      if (x.pris) return; if (x.vide) { const n = suivante(k); if (titre && titre.n && !(n && n.marque)) titre = null; return; }
      if (x.dans) return; if (x.sous) { const T = titre && !titre.l ? titre : null; if (!T) titre = null; else T.n = 1; return famille(x, T); }
      const n = sans(nu(x.s)), avant = R[R.length - 1], apres = suivante(k);
      // la suite d'une ligne trop longue
      if (puces && !x.marque && avant && avant.lu && (L[k - 1] || {}).s && L[k - 1].s.length > 27 && /^[a-zà-ÿ(]/.test(x.s) && !/:/.test(x.s) && !Q.verbe(x.s)) { avant.dit += ' ' + x.s; const lu = Q.couper(avant.dit, now)[0]; avant.lu = { ...avant.lu, ...lu, mot: petit(lu.mot) }; return; }
      // un titre
      if (!x.fait) {
        const lieu = (LIEUX.find(l => l[0].test(n)) || [])[1]; if (lieu && (!x.marque || !puces)) { titre = { lieu }; return; }
        if (!x.marque && VAGUE.test(n)) { titre = null; return; } if (!x.marque && FORT.test(n)) { titre = { imp: true }; return; }
        if (!x.marque && apres && (/:\s*$/.test(x.s) || puces && apres.marque && !Q.verbe(x.s) && n.split(' ').length <= 4 && !Q.lire(x.s, now).q)) { titre = { nom: nu(x.s), l: [] }; R.push({ titre }); return; }
      }
      // « demain, 10:00 » tout seul sous une tâche : c'est son moment
      const seul = !x.marque && avant && !avant.titre && Q.lire(clair(x.s), now);
      if (!avant && !x.marque && apres && apres.marque && Q.lire(x.s, now).seul) return; // « week-end », en tête : le nom de la page
      if (seul && seul.q && seul.seul) { if (!avant.lu.q) { avant.lu.q = seul.q; if (seul.r) avant.lu.r = seul.r; } return; }
      let dit = clair(x.s); if (titre && puces && !x.marque && /:/.test(dit)) titre = null; const t = titre, d = DEMANDE.exec(sans(dit)); if (d && dit.length > d[0].length + 3) dit = dit.slice(d[0].length).replace(/\s*\?+\s*$/, '');
      for (const lu of Q.couper(dit, now)) { if (!lu.mot) continue; const o = { ...lu, mot: petit(lu.mot) }; if (t && t.lieu && !o.ou && !ailleurs(o, t.lieu)) o.ou = t.lieu; if (t && t.imp) o.imp = true; if (t) t.n = 1; const r = { lu: o, dit, fait: x.fait, dans: t && t.l ? t : null }; if (r.dans) t.l.push(r); R.push(r); }
    });
    // un titre sans lieu : si ce sont des choses à faire, chacune est une tâche ; sinon (« valise »), c'est une liste
    const S = []; for (const r of R) {
      if (r.titre) { const { nom, l } = r.titre; r.titre.liste = l.length > 1 && l.filter(y => Q.verbe(y.lu.mot)).length * 2 < l.length; if (r.titre.liste) { const reste = l.filter(y => !y.fait); S.push({ lu: { mot: petit(nom).replace(/^[A-ZÀ-Þ](?=[a-zà-ÿ])/, c => c.toLowerCase()), q: null, sous: (reste.length ? reste : l).map(y => y.lu.mot) }, fait: !reste.length }); } }
      else if (!r.dans || !r.dans.liste) S.push(r);
    }
    const jour_ = l => JSON.stringify([l.q || null, l.r || null]), noms = new Map(); for (let k = 0; k < S.length; k++) {
      const { lu, fait } = S[k], c = sans(lu.mot) + jour_(lu), un = noms.get(c); if (!un) { noms.set(c, S[k]); continue; } if (!lu.sous && !un.lu.sous) continue; // seules, elles sont comparées plus bas
      un.lu.sous = reunir(un.lu, lu); S.splice(k--, 1); un.fait = un.fait && fait; for (const y of ['ou', 'tps', 'min', 'nrj', 'imp']) if (un.lu[y] === undefined && lu[y] !== undefined) un.lu[y] = lu[y];
    }
    const complete = lu => { const t = lu.sous && !lu.q && !lu.r && deja.find(t => !t.fait && !t.tuto && t.sous && sans(t.mot) === sans(lu.mot)); if (!t) return {}; const a = new Set(t.sous.map(y => sans(y.m))); return lu.sous.every(m => a.has(sans(m))) ? { double: true } : { dans: t.le }; };
    const vu = new Set(), la = new Set(deja.filter(t => !t.fait).map(t => sans(t.mot)));
    return S.filter(r => { const c = sans(r.lu.mot) + (r.lu.sous || []).join() + jour_(r.lu); if (r.lu.d && !r.lu.d.some(Boolean)) delete r.lu.d; if (vu.has(c)) return false; vu.add(c); return true; }).slice(0, 400).map(r => ({ lu: r.lu, dit: r.dit || r.lu.mot, fait: !!r.fait, double: !r.lu.sous && la.has(sans(r.lu.mot)), ...complete(r.lu) }));
  }

  // ---------- lire une image, ici, dans le téléphone ----------
  let ouvrier = null, suivre = null;
  // une seule fois, même demandé deux fois de suite ; un échec se retente
  const preparer = () => ouvrier ||= charger().catch(e => { ouvrier = null; throw e; });
  async function charger() {
    if (!window.Tesseract) await new Promise((oui, non) => { const s = document.createElement('script'); s.src = 'lecture/tesseract.min.js'; s.onload = oui; s.onerror = non; document.head.append(s); });
    const ici = new URL('lecture/', location.href).href; return Tesseract.createWorker('fra', 1, { workerPath: ici + 'worker.min.js', corePath: ici + 'tesseract-core-simd-lstm.wasm.js', langPath: ici.replace(/\/$/, ''), gzip: true, cacheMethod: 'none', workerBlobURL: false, logger: m => suivre && m.status === 'recognizing text' && suivre(m.progress) });
  }
  // la liste est importée : le lecteur rend sa mémoire au téléphone
  function ranger() { const o = ouvrier; ouvrier = null; if (o) o.then(w => w.terminate()).catch(() => {}); }
  async function image(fichier) { // ni trop grande, ni trop petite
    const b = await createImageBitmap(fichier), k = Math.min(2, 1500 / b.width, 9000 / b.height), c = document.createElement('canvas'); c.width = Math.round(b.width * k); c.height = Math.round(b.height * k);
    const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(b, 0, 0, c.width, c.height); return { c, x, cases: effacerCases(c, x) };
  }
  /* Les cases à cocher se lisent comme des lettres. On les repère avant : des carrés ou des ronds de même taille, alignés, avec du vide à droite.
     On les efface de l'image, avec ce qui est à leur gauche, et on garde leur place (le décalage fait la sous-tâche) et leur état. */
  function effacerCases(c, x) {
    const W = c.width, H = c.height, d = x.getImageData(0, 0, W, H).data, f = new Uint8Array(W * H), g = new Uint8Array(W * H);
    for (let i = 0; i < g.length; i++) g[i] = (d[i * 4] * 77 + d[i * 4 + 1] * 150 + d[i * 4 + 2] * 29) >> 8;
    // le fond, carreau par carreau : la teinte la plus fréquente alentour. Puis ce qui en tranche
    const T = Math.round(W / 31), nx = Math.ceil(W / T), ny = Math.ceil(H / T), h = new Uint32Array(nx * ny * 64);
    for (let y = 0; y < H; y++) for (let u = 0, l = (y / T | 0) * nx; u < W; u++) h[(l + (u / T | 0)) * 64 + (g[y * W + u] >> 2)]++;
    for (let ty = 0; ty < ny; ty++) for (let tx = 0; tx < nx; tx++) {
      let m = 0, k = 0; for (let v = 0; v < 64; v++) { let n = 0; for (let j = Math.max(0, ty - 1); j <= Math.min(ny - 1, ty + 1); j++) for (let i = Math.max(0, tx - 1); i <= Math.min(nx - 1, tx + 1); i++) n += h[(j * nx + i) * 64 + v]; if (n > m) { m = n; k = v; } }
      for (let y = ty * T; y < Math.min(H, (ty + 1) * T); y++) for (let u = tx * T; u < Math.min(W, (tx + 1) * T); u++) if (Math.abs(g[y * W + u] - k * 4 - 2) > 24) f[y * W + u] = 1;
    }
    // les morceaux d'un seul tenant
    const P = [], B = [], tete = i => { while (P[i] !== i) i = P[i] = P[P[i]]; return i; }; let avant = [];
    for (let y = 0; y < H; y++) { const ici = []; let j = 0; for (let u = 0; u < W; u++) if (f[y * W + u]) { const u0 = u; while (u < W && f[y * W + u]) u++; let n = -1; while (j < avant.length && avant[j][1] < u0) j++; for (let q = j; q < avant.length && avant[q][0] <= u; q++) { const t = tete(avant[q][2]); if (n < 0) n = t; else if (t !== n) { const a = B[n], b = B[t]; P[t] = n; a[0] = Math.min(a[0], b[0]); a[1] = Math.min(a[1], b[1]); a[2] = Math.max(a[2], b[2]); a[3] = Math.max(a[3], b[3]); } } if (n < 0) { n = P.length; P.push(n); B.push([u0, y, u, y + 1]); } else { const a = B[n]; a[0] = Math.min(a[0], u0); a[2] = Math.max(a[2], u); a[3] = y + 1; } ici.push([u0, u, n]); } avant = ici; }
    const pt = W / 390, plein = (u0, y0, u1, y1) => { let n = 0; for (let y = y0; y < y1; y++) for (let u = u0; u < u1; u++) n += f[y * W + u]; return n / Math.max(1, (u1 - u0) * (y1 - y0)); };
    let C = B.filter((b, i) => P[i] === i).map(([u0, y0, u1, y1]) => ({ u0, y0, u1, y1, w: u1 - u0, h: y1 - y0 })).filter(b => b.w > 11 * pt && b.w < 34 * pt && b.h > b.w * .8 && b.h < b.w * 1.25 && b.u0 < W * .4);
    C = C.filter(b => plein(b.u1 + 2, b.y0, Math.min(W, Math.round(b.u1 + 5 * pt)), b.y1) < .02 && plein(Math.max(0, Math.round(b.u0 - 4 * pt)), b.y0, b.u0 - 1, b.y1) < .02); // rien de collé : ce n'est pas une lettre dans un mot
    const pareil = (a, b) => Math.abs(a.w - b.w) < 1.8 * pt, aligne = (a, b) => Math.abs(a.u0 - b.u0) < 2 * pt; // la plus grande famille, même taille
    let F = []; for (const a of C) { const l = C.filter(b => pareil(a, b)); if (l.length > F.length) F = l; } const col = F.filter(a => F.filter(b => aligne(a, b)).length > 1), bord = Math.min(...col.map(a => a.u0)); F = F.filter(a => col.includes(a) || a.u0 > bord).sort((a, b) => a.y0 - b.y0).filter((a, i, l) => !i || a.y0 >= l[i - 1].y1 - 2);
    if (F.length < 2) return [];
    for (const b of F) { const m = Math.round(b.w * .27); b.fait = plein(b.u0 + m, b.y0 + m, b.u1 - m, b.y1 - m) > .1; const v = Math.round(1.5 * pt), o = (Math.max(0, b.y0 - v - 1) * W + Math.min(W - 1, b.u1 + v)) * 4; x.fillStyle = `rgb(${d[o]},${d[o + 1]},${d[o + 2]})`; x.fillRect(0, b.y0 - v, b.u1 + v, b.h + 2 * v); }
    return F;
  }
  // les lignes lues, remises à côté de leur case ; une case sans rien est un blanc
  function remettre(blocs, cases, H) {
    const L = []; for (const b of blocs || []) for (const p of b.paragraphs) for (const l of p.lines) { const m = l.words.filter(w => w.text.trim()), rien = w => !/[a-zà-ÿ0-9]/i.test(w.text); while (m.length && rien(m[0])) m.shift(); while (m.length && rien(m[m.length - 1]) && !/[?!)]/.test(m[m.length - 1].text)) m.pop(); if (m.length) L.push({ m, y0: Math.min(...m.map(w => w.bbox.y0)), y1: Math.max(...m.map(w => w.bbox.y1)) }); }
    const cols = []; for (const c of cases.slice().sort((a, b) => a.u0 - b.u0)) if (!cols.length || c.u0 - cols[cols.length - 1] > c.w * .4) cols.push(c.u0); const cran = c => cols.filter(u => u <= c.u0 + c.w * .4).length - 1, S = cases.map(c => ({ y: (c.y0 + c.y1) / 2, c, m: [] }));
    for (const l of L) { const y = (l.y0 + l.y1) / 2, s = S.find(s => s.c && y > s.c.y0 && y < s.c.y1); if (s) { s.m.push(...l.m); continue; }
      const mots = l.m.filter(w => w.confidence > 45 && /[a-zà-ÿ0-9]{3}/i.test(w.text)); if (!mots.length || y < H * .05 && /^\d{1,2}[:.h]\d\d/.test(l.m[0].text)) continue; S.push({ y, m: l.m }); }
    return S.sort((a, b) => a.y - b.y).map(({ c, m }) => { const t = m.sort((a, b) => a.bbox.x0 - b.bbox.x0).map(w => w.text).join(' ').replace(/^[!|_—–\-.,;:'’"“”()[\]{}\s]+(?=[\wà-ÿ])/i, '').trim(), barre = c && c.fait && !/ /.test(t) ? t.replace(/-/g, ' ') : t; return c ? /[a-zà-ÿ0-9]/i.test(t) ? '    '.repeat(cran(c)) + (c.fait ? '[x] ' : '- ') + barre : '' : t; }).join('\n');
  }
  // sans case à cocher : le début de chaque ligne dit sa profondeur
  function retrait(blocs, W) {
    const L = []; let bas_ = 0; for (const b of blocs || []) for (const p of b.paragraphs) for (const l of p.lines) { const m = l.words.filter(w => w.text.trim()); if (m.length) L.push({ x: m[0].bbox.x0, y0: l.bbox.y0, y1: l.bbox.y1, t: m.map(w => w.text).join(' ') }); }
    if (!L.length) return ''; L.sort((a, b) => a.y0 - b.y0); const cols = [], pas = W * .035, P = L.filter(l => LIBRE.test(l.t) || FAIT.test(l.t)); for (const x of P.map(l => l.x).sort((a, b) => a - b)) if (!cols.length || x - cols[cols.length - 1] > pas) cols.push(x);
    return L.map(l => { const n = cols.filter(u => u <= l.x + pas * .6).length - 1, trou = bas_ && l.y0 - bas_ > (l.y1 - l.y0) * 1.3; bas_ = l.y1; return (trou ? '\n' : '') + '    '.repeat(Math.max(0, n)) + l.t; }).join('\n');
  }
  // un mot court tout seul se lit mal dans une grande image : on le relit, seul
  async function relire(w, c, cases, blocs) {
    const f = []; for (const b of blocs || []) for (const p of b.paragraphs) for (const l of p.lines) { const m = l.words.filter(x => x.text.trim()), y = (l.bbox.y0 + l.bbox.y1) / 2, k = cases.find(k => y > k.y0 && y < k.y1); if (m.length && k && Math.max(...m.map(x => x.confidence)) < 60) f.push(m); }
    if (!f.length) return; await w.setParameters({ tessedit_pageseg_mode: '7' });
    for (const m of f.slice(0, 12)) {
      const v = 24, x0 = Math.max(0, Math.min(...m.map(x => x.bbox.x0)) - v), y0 = Math.max(0, Math.min(...m.map(x => x.bbox.y0)) - v), x1 = Math.min(c.width, Math.max(...m.map(x => x.bbox.x1)) + v), y1 = Math.min(c.height, Math.max(...m.map(x => x.bbox.y1)) + v), d = document.createElement('canvas'); d.width = x1 - x0; d.height = y1 - y0; d.getContext('2d').drawImage(c, x0, y0, d.width, d.height, 0, 0, d.width, d.height);
      const { data } = await w.recognize(d), t = data.text.trim(); if (t && data.confidence > 70) { m[0].text = t; m[0].confidence = data.confidence; m.slice(1).forEach(x => { x.text = ''; }); }
    }
    await w.setParameters({ tessedit_pageseg_mode: '3' });
  }
  /* Plusieurs captures d'une même liste se recouvrent : le bas de l'une est le haut de l'autre. On retrouve ces lignes, et on ne les garde qu'une fois.
     Une ligne coupée au bord se lit mal : elle ne compte pas. */
  const nue = x => sans(x).replace(/^\s*(?:- |\[x\] )?/, '').replace(/[^a-z0-9]/g, ''), proche = (a, b) => {
    if (a === b) return true; if (Math.min(a.length, b.length) < 5 || Math.abs(a.length - b.length) > 2 || a.replace(/\D/g, '') !== b.replace(/\D/g, '')) return false;
    let l = Array.from({ length: b.length + 1 }, (_, j) => j); for (let i = 1; i <= a.length; i++) { const n = [i]; for (let j = 1; j <= b.length; j++) n[j] = Math.min(l[j] + 1, n[j - 1] + 1, l[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); l = n; } return l[b.length] <= Math.max(1, Math.floor(a.length / 8)); };
  function raccord(A, B) { // [ce que vaut le raccord, où couper A, où reprendre B]
    const a = A.map((x, i) => [nue(x), i]).filter(x => x[0]), b = B.map((x, i) => [nue(x), i]).filter(x => x[0]); let m = [0];
    for (let p = 0; p <= 1; p++) for (let q = 0; q <= 3; q++) for (let k = Math.min(a.length - p, b.length - q); k > 0; k--) {
      const d = a.length - p - k, vaut = k * 10 - 3 * (p + q); if (vaut <= m[0]) break; if (k < 2 && (p + q > 1 || a[d][0].length < 4)) break;
      if (p && !b[q + k]) continue; // la ligne coupée en bas doit se retrouver entière en haut de la suivante
      let ok = true; for (let i = 0; i < k && ok; i++) ok = proche(a[d + i][0], b[q + i][0]);
      for (let i = 0; i < q && ok; i++) ok = a.some(y => proche(y[0], b[i][0])) || q === 1 && d > 0; // un titre répété, ou une ligne coupée en haut : rien d'autre ne se perd
      if (ok) { m = [vaut, a[a.length - p - 1][1] + 1, b[q + k - 1][1] + 1]; break; } }
    return m;
  }
  function recoudre(textes) {
    const T = textes.map(t => t.replace(/\s+$/, '').split('\n'));
    for (;;) { let m = [0]; for (let i = 0; i < T.length; i++) for (let j = 0; j < T.length; j++) if (i !== j) { const r = raccord(T[i], T[j]); if (r[0] > (j === i + 1 ? 0 : 10) && r[0] > m[0]) m = [...r, i, j]; } if (!m[0]) break; const [, fin, debut, i, j] = m; T[i] = [...T[i].slice(0, fin), ...T[j].slice(debut)]; T.splice(j, 1); }
    return T.map(l => l.join('\n')).join('\n') + '\n';
  }
  async function lireImages(fichiers, avance) {
    const w = await preparer(), t = [];
    for (let i = 0; i < fichiers.length; i++) { suivre = p => avance((i + p) / fichiers.length); const { c, cases } = await image(fichiers[i]), { data } = await w.recognize(c, {}, { text: true, blocks: true }); if (cases.length) { const s = suivre; suivre = null; await relire(w, c, cases, data.blocks); suivre = s; } t.push(cases.length ? remettre(data.blocks, cases, c.height) : retrait(data.blocks, c.width) || data.text); }
    suivre = null; return recoudre(t);
  }
  Object.assign(Q, { lireListe, lireImages, preparer, ranger, recoudre, reunir });
})();
