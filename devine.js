// Ce que l'appli suppose, avec les seuls mots de la tâche, sans rien envoyer. Elle ne parle que quand c'est net ; sinon elle se tait.
// Le gris peut faire monter une tâche. Il ne peut jamais la cacher, la faire descendre, ni sonner. Une date ne se devine pas.
const Devine = (() => {
  const plat = s => ' ' + s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe').replace(/[’`´]/g, "'").toLowerCase().replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
  const R = s => new RegExp('^ (?:' + s + ')(?= )'), M = s => new RegExp("[ '](?:" + s + ')(?= )');
  const PIECE = 'garage|cabanon|cave|grenier|cellier|dressing|debarras|appartement|appart|maison';
  const DUREE = [
    // long : plus d'une heure
    [3, R('(?:re)?peindre|demenager|emmenager|carreler|tapisser|poncer|desherber|reviser|vider (?:le|la|l\'|mon|ma) ?(?:' + PIECE + ')|ranger (?:le|la|l\'|mon|ma) ?(?:' + PIECE + ')|trier (?:les |mes |des )?(?:photos?|vetements|affaires|papiers|livres)|(?:ecrire|rediger|finir) (?:le|la|mon|ma|un|une) (?:memoire|these|rapport|livre|dissertation)|faire (?:le|un) grand menage')],
    // moyen : entre un quart d'heure et une heure
    [2, R('passer (?:l\'|un coup d\')aspirateur|repasser(?: (?:le|du) linge| (?:les|mes) chemises)?|tondre(?: (?:la|le) (?:pelouse|jardin|gazon))?|laver (?:la|ma) (?:voiture|moto)|(?:faire|aller faire) (?:les|des|quelques) courses|courses|(?:laver|nettoyer|faire) les (?:vitres|carreaux)|nettoyer (?:la|le|les) (?:cuisine|salle de bains?|sdb|frigo|four)|(?:faire|preparer) (?:le|un|des) (?:gateau|cookies|repas|diner|dejeuner)|cuisiner|aller (?:a la|au) (?:decheterie|dechetterie)')],
    // court : un quart d'heure au plus
    [1, R('appeler|rappeler|telephoner|passer un coup de fil|repondre|envoyer|relancer|prevenir|remercier|confirmer|annuler|payer|regler (?:la|le|les) (?:facture|loyer|factures|cotisation|amende)|faire (?:le|un) virement|virement|poster|prendre (?:un )?(?:rdv|rendez vous)|demander|dire(?! au revoir)|souhaiter|sortir (?:la|les) poubelles?|descendre (?:la|les) poubelles?|arroser|changer (?:l\'|une |les |la )?(?:ampoules?|piles?|draps)|lancer (?:une|la) (?:machine|lessive)|etendre (?:le|du) linge|vider (?:le|la) (?:lave vaisselle|machine)|imprimer|signer|scanner|recharger|decongeler|nourrir|prendre (?:mes|les|ses) (?:medicaments?|cachets?|vitamines)|commander')]];
  const LIEU = [
    ['maison', M('lessive|aspirateur|repasser|lave vaisselle|vaisselle|(?:etendre|plier|ranger) (?:le |du )?linge|(?:changer|laver) (?:les |mes )?draps|tondre|(?:sortir|descendre) (?:la|les) poubelles?|nettoyer (?:la|le) (?:cuisine|salle de bains?|frigo|four)|ranger (?:la |ma |le )?(?:chambre|cuisine|salon|cave|garage|cabanon|grenier)')],
    ['dehors', M('pharmacie|boulangerie|decheterie|dechetterie|poster|pressing|faire le plein|(?:faire|aller faire) (?:les|des|quelques) courses|(?:recuperer|chercher|retirer) (?:un |le |mon |les )?(?:colis|paquet)|acheter (?:du |le )?pain')]];
  const FORT = M('payer|rendre(?= (?:le|la|les|l\'|mon|ma|mes|un|une|des) ?(?:livres?|dossiers?|devoirs?|cles?|voiture|colis|papiers?|rapport|memoire|appartement|badge|carte))|loyer|impots?|declarer|declaration|amende|urssaf|resilier|renouveler|actualisation|decouvert|mise en demeure');
  const AILLEURS = M('en ligne|sur internet|au (?:travail|boulot|bureau)|chez');
  /** { tps, ou, imp } : seulement ce que la personne n'a ni dit, ni touché, ni refusé */
  function supposer(t) {
    const o = {}, non = t.non || {}; if (!t.mot) return o; const s = plat(t.mot), libre = !(t.sous && t.sous.length);
    if (!t.tps && !non.tps && libre) { const x = DUREE.find(x => x[1].test(s)); if (x) o.tps = x[0]; }
    if (!t.ou && !non.ou && !AILLEURS.test(s)) { const x = LIEU.filter(x => x[1].test(s)); if (x.length === 1) o.ou = x[0][0]; }
    if (!t.imp && !non.imp && FORT.test(s) && !/ payer (?:un|une) (?:verre|coup|resto|cafe) /.test(s)) o.imp = true;
    return o;
  }
  return { supposer };
})();
