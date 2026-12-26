/* Une liste venue d'ailleurs : un texte collé, ou une capture d'écran lue dans le téléphone (l'image n'en sort pas).
   Une ligne, une tâche. Un titre donne son lieu aux lignes du dessous, ou devient une liste. Ce qui est coché est mis de côté. */
(() => {
  const Q = Quand;
  const sans = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe').replace(/[’`´]/g, "'").toLowerCase().trim();
  // ce qui est devant une ligne : une case, un rond, un tiret… y compris tels qu'une capture les fait lire
  const FAIT = /^(?:\[\s?[xX✓✔vV]\s?\]|\((?:[xX✓✔vV])\)|[☑✅✔✓🗹●◉⦿]\uFE0F?|[@©®](?=\s))\s*/u, LIBRE = /^(?:\(\s?\)|\[\s?\]|[○◯⚪☐□❏❑▢]\uFE0F?|[-–—•·∙*‣◦▪➤→]+(?=\s|[^\s\d-])|\+(?=\s)|[oO0Q°»><«‹](?=\s+\S)|e(?=\s+\S)|\d{1,2}[.)](?=\s))\s*/u, APRES = /\s*[✓✔✅☑]\uFE0F?\s*$/u;
  // l'habillage des applis et du téléphone, qu'une capture lit aussi
  const BRUIT = /^(?:\W*(?:nouveau rappel|nouvelle (?:tache|liste|note)|ajouter (?:une |un |a la )?(?:tache|liste|element|rappel|note).*|new (?:reminder|list|task)|add (?:a )?(?:task|list|item).*|mes listes|my lists|termines?|completed?|\d+ termines?.*|\d+ completed.*|effacer|afficher(?: les termines)?|masquer.*|modifier|ok|edit|done|rechercher|search|partager|retour|toutes?|all|epinglee?s?|listes?|accueil|inbox|boite de reception)\W*|\W*|[‹<«] ?[\wà-ÿ']+(?: [\wà-ÿ']+)?|\W*\d{1,2}[:h.]\d\d(?:\W+(?:[2-5]g|lte|wi-?fi|\d{1,3}\s?%?|[a-z]{1,3}))*\W*|\d{1,3}\s?%|[2-5]g|\d{1,3}|(?:merci|bonjour|bonsoir|salut|coucou|hello|bisous?|bises?|a \+|a plus|a tout(?: a l'heure)?|ok|stp|svp|s'il te plait)(?: (?:beaucoup|a toi|maman|papa|d'avance))?\W*)$/;
  // la façon de demander, dans un message
  const DEMANDE = /^(?:(?:est-ce que )?tu (?:peux|pourrais|pourras|penses a|penseras a)|peux-tu|pourrais-tu|pense a|n'oublie pas (?:de |d')?|oublie pas (?:de |d')?|il faut(?:drait)?(?: que tu)?|faut) ?/;
  const LIEUX = [[/^(?:a la |la |chez moi|chez nous|dans l'?)?(?:maison|appart(?:ement)?|chez moi|chez nous|domicile|home)$/, 'maison'], [/^(?:au |le )?(?:travail|bureau|boulot|taf|job|pro|work|office)$/, 'travail'], [/^(?:dehors|exterieur|en ville|ville|sorties?|en deplacement|outside|errands)$/, 'dehors']];
  const VAGUE = /^(?:a faire|to ?-?do(?: list)?|todo|choses a faire|ma liste|liste|rappels?|reminders|notes?|taches?|tasks|divers|autres?|perso(?:nnel)?|aujourd'?hui|cette semaine|semaine|plus tard|un jour|en cours|general|vrac|idees?)$/, FORT = /^(?:important(?:es?|s)?|urgent(?:es?|s)?|priorites?|prioritaires?)$/;
  const nu = s => s.replace(/[\s:.\-–]+$/, '').trim();
  const petit = s => /^[A-ZÀ-ÖØ-Þ][a-zà-öø-ÿœ']/.test(s) && (Q.verbe(s) || /^(?:Le|La|Les|Un|Une|Des|Du|De|Mon|Ma|Mes|Faire|Courses|Commissions|Lessive|Ménage|Poubelles|Vaisselle)(?![\wà-ÿ])/.test(s)) ? s[0].toLowerCase() + s.slice(1) : s; // « Appeler Paul » devient « appeler Paul »

  /** texte -> [{ lu, fait, double }] ; deja : les tâches déjà dans l'appli */
  function lireListe(texte, now, deja = []) {
    const brutes = texte.normalize('NFC').replace(/\r/g, '').split('\n'), L = [];
    for (const b of brutes) {
      const x = b.replace(/[\t\u00a0\u202f ]+/g, ' ').trim(); if (!x) { if (L.length && !L[L.length - 1].vide) L.push({ vide: true }); continue; }
      let s = x.replace(/^\|\s*/, ''), fait = false, marque = false, m; if (BRUIT.test(sans(s)) && !LIEUX.some(l => l[0].test(sans(nu(s)))) && !(/^[‹<«]/.test(s) && Q.verbe(s.replace(/^[‹<«]\s?/, '')))) continue;
      for (let k = 0; k < 2; k++) if ((m = FAIT.exec(s))) { fait = marque = true; s = s.slice(m[0].length); } else if ((m = LIBRE.exec(s))) { marque = true; s = s.slice(m[0].length); }
      if (APRES.test(s)) { fait = true; s = s.replace(APRES, ''); } s = s.trim(); if (!/[a-zà-ÿ0-9]/i.test(s) || BRUIT.test(sans(s))) continue; L.push({ s, fait, marque });
    }
    const pleines = L.filter(x => !x.vide), marquees = pleines.filter(x => x.marque).length, puces = marquees >= 2 && marquees * 3 >= pleines.length, R = []; let titre = null;
    const suivante = k => { for (let i = k + 1; i < L.length; i++) if (!L[i].vide) return L[i]; return null; };
    L.forEach((x, k) => {
      if (x.vide) { const n = suivante(k); if (titre && titre.n && !(n && n.marque)) titre = null; return; }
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
      const seul = !x.marque && avant && !avant.titre && Q.lire(x.s.replace(/(\d{1,2}):(\d\d)/, '$1h$2'), now);
      if (seul && seul.q && seul.seul) { if (!avant.lu.q) { avant.lu.q = seul.q; if (seul.r) avant.lu.r = seul.r; } return; }
      let dit = x.s.replace(/(\d{1,2}):(\d\d)(?!\d)/g, '$1h$2'); if (titre && puces && !x.marque && /:/.test(dit)) titre = null; const t = titre, d = DEMANDE.exec(sans(dit)); if (d && dit.length > d[0].length + 3) dit = dit.slice(d[0].length).replace(/\s*\?+\s*$/, '');
      for (const lu of Q.couper(dit, now)) { if (!lu.mot) continue; const o = { ...lu, mot: petit(lu.mot) }; if (t && t.lieu && !o.ou) o.ou = t.lieu; if (t && t.imp) o.imp = true; if (t) t.n = 1; const r = { lu: o, dit, fait: x.fait, dans: t && t.l ? t : null }; if (r.dans) t.l.push(r); R.push(r); }
    });
    // un titre sans lieu : si ce sont des choses à faire, chacune est une tâche ; sinon (« valise »), c'est une liste
    const S = []; for (const r of R) {
      if (r.titre) { const { nom, l } = r.titre; r.titre.liste = l.length > 1 && l.filter(y => Q.verbe(y.lu.mot)).length * 2 < l.length; if (r.titre.liste) { const reste = l.filter(y => !y.fait); S.push({ lu: { mot: petit(nom).replace(/^[A-ZÀ-Þ](?=[a-zà-ÿ])/, c => c.toLowerCase()), q: null, sous: (reste.length ? reste : l).map(y => y.lu.mot) }, fait: !reste.length }); } }
      else if (!r.dans || !r.dans.liste) S.push(r);
    }
    const vu = new Set(), la = new Set(deja.filter(t => !t.fait).map(t => sans(t.mot)));
    return S.filter(r => { const c = sans(r.lu.mot) + (r.lu.sous || []).join(); if (vu.has(c)) return false; vu.add(c); return true; }).slice(0, 400).map(r => ({ lu: r.lu, dit: r.dit || r.lu.mot, fait: !!r.fait, double: !r.lu.sous && la.has(sans(r.lu.mot)) }));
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
  async function image(fichier) { // ni trop grande, ni trop petite, et en gris
    const b = await createImageBitmap(fichier), k = Math.min(2, 1500 / b.width, 9000 / b.height), c = document.createElement('canvas'); c.width = Math.round(b.width * k); c.height = Math.round(b.height * k);
    const x = c.getContext('2d'); x.filter = 'grayscale(1)'; x.drawImage(b, 0, 0, c.width, c.height); return c;
  }
  async function lireImages(fichiers, avance) { const w = await preparer(); let t = ''; for (let i = 0; i < fichiers.length; i++) { suivre = p => avance((i + p) / fichiers.length); t += (await w.recognize(await image(fichiers[i]))).data.text + '\n'; } suivre = null; return t; }
  Object.assign(Q, { lireListe, lireImages, preparer, ranger });
})();
