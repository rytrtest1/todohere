// Ce que l'appli suppose, avec les seuls mots de la tâche, sans rien envoyer. Pas de réseau, pas de serveur : un dictionnaire et une grammaire de poche.
// Le gris peut faire monter une tâche. Il ne peut jamais la cacher, la faire descendre, ni sonner. Une date ne se devine pas.
const Devine = (() => {
  const plat = s => ' ' + s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[œŒ]/g, 'oe').replace(/[’`´]/g, "'").toLowerCase().replace(/[^a-z0-9' ]+/g, ' ').replace(/boite mails?|boite de reception/g, 'mails').replace(/boite aux lettres/g, 'courrier').replace(/papier peint/g, 'tapisserie').replace(/pommes? de terre/g, 'patates').replace(/vide[ -]greniers?/g, 'brocante').replace(/comptes?[ -]rendus?/g, 'rapport').replace(/mettre a jour|mise a jour/g, 'actualiser').replace(/rendez[ -]vous/g, 'rdv').replace(/baby[ -]sitt(?:er|ing)/g, m => m.replace(/[ -]/, '')).replace(/chez (?:le |la )?veto\b/g, 'chez le veterinaire').replace(/maison de retraite/g, 'ehpad').replace(/faire part/g, 'invitation').replace(/pique[ -]nique/g, 'piquenique').replace(/don du sang|prise de sang/g, 'sang').replace(/lave[ -](linge|vaisselle)/g, 'lave$1').replace(/salle de sport/g, 'gym').replace(/point p\b/g, 'castorama').replace(/check[ -]in/g, 'enregistrement').replace(/([ldjmtnsc]|qu)'/g, "$1' ").replace(/\s+/g, ' ').trim() + ' ';

  // ---------- le dictionnaire ----------
  // Trois réponses par ligne : la durée (1 un quart d'heure au plus, 2 jusqu'à une heure, 3 davantage), le lieu (m maison, t travail, d dehors), l'énergie (1 basse, 2 moyenne, 3 haute). « - » : on ne sait pas. « ? » : pas assez sûr pour le dire seul.

  // les familles de choses
  const FAMILLES = {
    PIECE: 'chambre cuisine salon bureau entree couloir buanderie bain toilettes wc sdb salle sejour veranda terrasse balcon',
    GRAND: 'garage cave grenier cabanon appartement appart maison jardin atelier abri remise dependance studio debarras cellier dressing',
    MEUBLE: 'placard armoire tiroir etagere frigo refrigerateur congelateur bibliotheque commode penderie buffet bureau sac cartable coffre boite casier rangement',
    AMONTER: 'meuble armoire lit etagere bibliotheque table bureau commode berceau canape cuisine buffet placard',
    LINGE: 'linge machine lessive chaussette chemise drap serviette vetement habit pull pantalon manteau blouse maillot jean robe tenue chemisier torchon couverture couette rideau tapis doudou fringue affaires',
    SALE: 'four hotte evier douche baignoire vitre fenetre carreau sol plancher parquet moquette canape matelas frigo plaque micro machine lavabo toilettes wc mur aquarium barbecue terrasse balcon litiere cage terrarium',
    VEHICULE: 'voiture auto moto scooter camion camionnette tracteur caravane bateau remorque',
    LONG: 'memoire these dissertation dissert roman scenario portfolio diaporama powerpoint bilan', MOYEN: 'rapport dossier discours livre expose article presentation cv site maquette synthese conclusions projet cours nouvelle chapitre etude business conference reponse',
    COURT: 'lettre carte mail email message sms formulaire attestation cheque bulletin courrier mot annonce post story avis commentaire note reponse invitation ordonnance recommande colis rib justificatif devis document papier photo billet facture contrat liste etiquette',
    PAPIERS: 'papier papiers document facture courrier photo note classeur archive dossier fichier mail',
    PLAT: 'gateau cookie crepe tarte quiche soupe pain lasagne ratatouille blanquette couscous curry pizza gratin confiture yaourt bouillon sauce puree salade compote mafe tajine muffin brownie galette biscuit poulet roti chili paella houmous granola risotto',
    REPAS: 'repas diner dejeuner souper bouffe manger gouter gamelle lunch tupperware tupperwares menu',
    PLANTE: 'plante fleur orchidee cactus tomate potager semis basilic jardin pelouse rosier haie arbre pothos geranium bonsai salade poireau carotte lentille',
    MEDOC: 'medicament cachet pilule vitamine comprime sirop goutte gelule antibiotique doliprane traitement tension temperature cachet insuline pommade antihistaminique magnesium fer ventoline',
    ANIMAL: 'chien chat cheval lapin hamster poule poisson tortue perruche oiseau chiot chaton ane vache mouton cochon chevre',
    ENFANT: 'enfant fils fille bebe petit petite jumeau gosse gamin bambin ado',
    SOIN: 'dentiste medecin docteur kine osteo osteopathe gyneco gynecologue ophtalmo ophtalmologue dermato dermatologue psy psychologue orthophoniste pediatre cardiologue veto veterinaire podologue sage orthodontiste coiffeur coiffeuse esthéticienne estheticienne generaliste radiologue allergologue opticien irm scanner radio echo echographie mammographie analyse labo laboratoire hopital clinique visite controleur',
    BOUTIQUE: 'pharmacie boulangerie boucherie epicerie superette supermarche hypermarche magasin maroquinier traiteur bijoutier horloger armurerie droguerie friperie concessionnaire imprimeur photographe distributeur marche poste banque mairie prefecture pressing cordonnier garage garagiste decheterie dechetterie librairie bibliotheque mediatheque fleuriste caviste fromager tabac quincaillerie jardinerie animalerie gare aeroport ecole creche college lycee fac commissariat tribunal notaire ikea leroy castorama lidl leclerc auchan carrefour monoprix decathlon action picard zara fnac darty cimetiere eglise temple mosquee station pompe laverie ehpad',
    SORTIE: 'cinema cine musee theatre concert zoo parc restaurant resto bar plage piscine expo exposition spectacle opera stade festival foire brocante bowling patinoire match kebab cafe pique randonnee rando balade foret montagne mer campagne kermesse soiree',
    SPORT: 'sport yoga pilates footing jogging musculation muscu gym fitness tennis foot football basket natation velo crossfit handball rugby volley badminton padel squash aquagym zumba spinning surf ski kayak golf equitation gymnastique marathon danse boxe judo escalade renforcement abdos gainage stretching course entrainement seance fractionne',
    ECRAN: 'film serie match documentaire episode concert emission jt replay',
    PAYER: 'loyer facture amende cotisation cantine impot taxe assurance abonnement forfait electricite gaz eau edf urssaf inscription licence acompte caution credit mutuelle ticket adhesion',
    ADMIN: 'impot declaration caf cpam ameli urssaf ants passeport permis naturalisation titre visa retraite chomage pole sejour bourse logement aide allocation succession assurance carte grise procuration',
    TRAVAIL: 'client patient prospect fournisseur stagiaire collegue patron patronne chef cheffe manager boss equipe chantier compte reunion planning entrepot atelier conges paie paye salarie apprenti brancard bloc caisse stock inventaire commande livraison production deploiement ticket sprint branche timesheet reporting brief devis consuel ronde transmission garde service eleves copies bulletin conseil',
  };

  // les verbes, seuls : ce qu'ils disent sans regarder la suite
  const VERBES = `
regarder renouveler enregistrer composer classer : 2? - 1
aider dessiner depanner decorer rediger : 2? - 2
planter demonter recolter : 2 m 2
ramasser : 2? - 2
epiler : 1 m 1
becher elaguer : 3 m 3
tailler traduire coder modeliser developper bachoter potasser : 3? - 3
configurer parametrer : 2 - 2
echanger accrocher suspendre : 1? - 1
percer : 1 m 2
rincer egoutter saler beurrer assaisonner congeler : 1 m 1
vitrifier crepir maconner terrasser defricher bitumer : 3 m 3
biner arracher : 2 m 3
sarcler fertiliser tuteurer pailler : 2 m -
secouer aerer ventiler : 1 m 1
degivrer encaustiquer : 2 m 2
debarrasser desencombrer : 2 m 2
reunir : - - 1
recharger : 1 - 1
seduire : - - -
plaisanter : - - -
resumer synthetiser : 2 - 2
concevoir : - - 3
debugger deboguer : - - -
deployer : - - 2
tester : 2? - 2
chronometrer : 1 - 1
zapper : - - -
parrainer : 1 - 1
certifier authentifier : 1 - 1
retweeter commenter liker : 1 - 1
vidanger : 2 - 2
stationner garer : 1 d 1
covoiturer : - d 1
patienter : - - 1
appeler rappeler telephoner contacter joindre repondre relancer prevenir remercier confirmer annuler decaler demander redire souhaiter informer signaler inviter proposer convoquer texter recontacter solliciter avertir feliciter excuser reclamer rassurer briefer : 1 - 1
envoyer renvoyer transferer faxer scanner imprimer photocopier signer tamponner valider approuver partager publier poster : 1 - 1
payer rembourser virer encaisser : 1 - 1
reserver booker inscrire resilier abonner desabonner desinscrire precommander : 1 - 1
postuler : 2 - 2
vendre revendre : 2? - 1
redonner preter : 1 - 1
rendre : 1? - 1
deposer amener conduire ramener raccompagner : - d 1?
arroser vaporiser : 1 m 1
tondre debroussailler : 2 m 3
ratisser : 2 m -
jardiner becher : - m 3
elaguer : - m -
semer rempoter repiquer : 2 m 2
bouturer : 1 m 1
frotter lustrer astiquer desinfecter shampouiner : - m? 2
detartrer depoussierer balayer essuyer : 1 m 1
aspirer lessiver serpiller : 2 m 2
plier etendre : 1 m 1
recoudre raccommoder repriser : 2 m 1
cuisiner mijoter patisser petrir : 2 m 2
eplucher enfourner rechauffer mariner tremper : 1 m 1
poncer tapisser isoler renover retaper lambrisser : 3 m 3
vernir lasurer : - m -
enduire platrer decaper : - m 3
devisser : 1 m 1
bricoler : - m 2
deboucher : 2 m 2
ramoner : 3 m 3
regonfler : 1 - 1
doucher maquiller demaquiller brosser coiffer raser : 1 m 1
mediter etirer respirer relaxer : 1 - 1
courir nager pedaler sprinter : 2 d 3
marcher : 2 d 2
randonner skier : 3 d 3
grimper : - d 3
muscler : 2 - 3
potasser bachoter : - - -
coder modeliser : - - -
rediger : - - -
relire : 2 - 2
bouquiner feuilleter : 2 - 1
memoriser reciter : 2 - 2
sculpter : - - 2
budgetiser : 2 - 2
telecharger sauvegarder synchroniser recharger brancher debrancher eteindre activer desactiver deverrouiller supprimer effacer : 1 - 1
installer : 2? - 2?
verifier controler consulter checker : 1 - 1
noter inscrire afficher programmer : 1 - 1
nourrir abreuver vermifuger : 1 m 1
promener balader : 2 d 2
babysitter : - - 2
emmenager : - m -
recoucher : - m 1
endormir reveiller habiller deshabiller langer : 1? m 1
retirer : 1? - 1
brancher : 1 - 1
ouvrir fermer refermer : 1 - 1
couper decouper : 1? m? 1
retourner : 1? - 1
feter celebrer : 3 - 2
negocier contester : 2 - 2
charger decharger : - - 2?
soulever porter transporter deplacer : - - -
compter peser mesurer : 1 - 1
prendre : - - 1?
discuter : - - 1
manger boire gouter : - - 1
poncer : 3 m 3
reparer : 2? - 2
depanner : - - 2
poser : 2? - -
placer : 1 - 1
purger : 1 m 1
planter : - m 2
commander : 1? - 1
trier : 2? m? 2
apprendre : 2? - 2
planifier : 2? - 2
demonter : - m 2
coudre : 2? - 1
tricoter : 3 - 1
crocheter : 3 - 1
broder : 3 - 1
ourler : - - 1
affuter : 1 - 1
aiguiser : 1 - 1
lire : 2 - 1
repasser : 2? m? 1?
renouveler : 1? - 1
declarer : 1? - 1
regarder : 1? - 1?
developper : - - -
gonfler : 1? - 1
coucher : - - 1
actualiser : 2? - -
facturer : 2 - 2
comparer : 2 - 2
retoucher : 3 - 2
encadrer : 2 m 2
cuire : 2 m 2
accorder : 1 - 1
prolonger : 1 - 1
bloquer : 1 - 1
debloquer : 1 - 1
liker : 1 - 1
saluer : 1 - 1
enregistrer : 1? - 1?
voter : 2 d 1
teindre : 2 m 1
carreler : 3 - 3
livrer : - d 2
recevoir : - - 1
ficher : 2 - 2
repeter : 2 - 2
rapporter : 2? d 1
echanger : - - 1
emmener : 2? d 1
organiser : 2? - 2
preparer : 2? - 2?
former : 3? - 2
ecouter : 2? - 1
restituer : 1? - 1
acheter : 2? - 1
racheter : 2? - 1
graisser : 1 - 1
huiler : 1 - 1
laisser : 1? - 1
changer : 1? - 1
fixer : 1? m? 2
mettre : 1? - 1?
remettre : 1? - 1
emballer : - - -
deballer : - m -
peindre : 3? - -
repeindre : 3 m 3
accrocher : - m -
percer : - m -
suspendre : - m -
visser : 1 m 1
dessiner : - - -
analyser : 2 - 2
etudier : 2? - 2
traduire : - - 2
cirer : 1 m 1
cueillir : 1 m 1
recolter : - m -
epiler : - m 1
ramasser : - - -
surveiller : - - 1?
laver : 2? m? -
recuperer : 2? d? 1
accompagner : 2? d 1
jouer : 2? - 1?
demenager : 3 - 3
corriger : 2? - -
monter : 2? - 2?
dire : 1 - 1
gratter : 1 - 1
resserrer : 1 m 1
cotiser : 1 - 1
allumer : 1 - 1
redemarrer : 1 - 1
choisir : 1? - 1
essayer : 1? - 1
attendre : - - 1
couvrir : - - 1
obtenir : - - -
louer : 1? - 1
remplacer : 2? - -
nettoyer : 2? m? -
ecrire : 1? - -
garder : 2? - -
mixer : - - -
regler : 1? - 1?
configurer : - - 2
parametrer : - - 2
reposer : - - 1
dormir : - - 1
decorer : - - 2
degraisser : 1 m 1
steriliser : 1 - 1
jeter : 1 - 1
traire : 1 - 1
suivre : - - 1
rassembler : - - -
parler : 1? - -
tailler : 2? m -
reviser : 2? - 3?
visiter : 2? d -
retrouver : 1? - 1
rejoindre : - d 1
desherber : 2 m -
decongeler : 1 m 1
`;

  // un verbe et ce à quoi il s'applique : c'est là qu'on en sait le plus
  const COUPLES = `
regarder film match concert finale spectacle : 3 - 1
preparer demo : 3 - 3
vider gouttiere gouttieres : 3 m 3
repondre offre : 2 - 2
donner canape meuble : 2 - 2
nettoyer evier micro plan lavabo : 1 m 1
lancer machine lavevaisselle lavelinge : 1 m 1
ranger vaisselle courses course : 1 m 1
faire ongle ongles salade capture sauvegarde virement cheque : 1 - 1
monter courrier : 1 - 1
vendre table meuble : 1 - 1
actualiser appli application logiciel telephone : 1 - 1
repasser chemise pantalon robe : 1 m 1
recoudre bouton : 1 m 1
preparer affaire affaires cartable : 1 m 1
coucher enfant enfants petit petits : 1 m 1
faire puzzle coloriage : 2 m 1
prendre bain : 2 m 1
faire boutique boutiques : 2 d 1
remplir frigo placard : 2 - 1
faire point : 2 - 1
repondre mails : 2 - 1
faire photo photos : 2 - 1
coiffer enfant fille : 2 m 1
faire presentation cv : 2 - 2
corriger copie copies : 2 - 2
changer assurance mutuelle : 2 - 2
accrocher cadre cadres miroir tableau : 2 m 2
changer robinet joint serrure roue pneu pneus batterie : 2 - 2
remplacer joint serrure robinet : 2 m 2
balayer cour terrasse : 2 m 2
faire yoga pilates gym : 2 - 2
jouer foot football tennis basket : 2 d 3
rentrer bois : 2 m 3
porter meuble meubles carton cartons : 2 - 3
gratter peinture : 2 - 3
passer voir : 2? d 1
jouer jeu societe : 2 m 1
preparer noel : 3 - 2
coudre robe rideau rideaux costume : 3 m 2
faire menage jardinage : 3 m 3
poser tapisserie parquet carrelage : 3 m 3
reparer VEHICULE : 3 - 3
refaire PIECE salle peinture : 3 m 3
ecrire discours : 3 - 3
regarder documentaire serie episode emission replay : 2 - 1
regarder meteo recette horaire prix notice video mail message courrier compte resultat : 1 - 1
renouveler abonnement ordonnance ventoline traitement : 1 - 1
sauvegarder disque ordinateur telephone photo : 2 - 1
rendre VEHICULE : 2 d 1
ecrire carte mot post message mail : 1 - 1
ecrire motivation discours : 2 - 3
rediger motivation discours cv : 2 - 3
monter meuble armoire commode bibliotheque lit cuisine penderie placard buffet canape berceau : 3 m 3
monter etagere table chaise : 2 m 2
visiter musee chateau exposition expo zoo ville : 3 d 1
relire LONG : 3 - 3
reviser partiel examen concours bac brevet oral : 3 - 3
finir LONG : 3 - 3
finir expose rapport presentation dossier maquette site plan : 3 - 3
preparer presentation expose soutenance examen concours partiel oral : 3 - 3
trier photo photos : 3 - 1
nettoyer gouttiere gouttieres toit : 3 m 3
reparer cloture portail toit moteur : 3 - 3
repondre appel : 3 - 3
actualiser site portfolio : 3 - 2
couper cheveux cheveu : 2 m 1
couper haie arbre branche bois : 3 m 3
faire etirement etirements signer : 1 - 1
faire sieste : 2 m 1
ramasser feuilles feuille : 2 m 3
coudre bouton : 1 m 1
tailler barbe moustache ongle crayon : 1 m 1
tailler rosier rosiers : 2 m 2
aider devoirs devoir lecon : 2 m 2
relire memoire these : 3 - 3
trouver cadeau : 2 d 1
chercher cadeau : 2 d 1
laver vaisselle main mains cheveux dent dents : 1 m 1
acheter billet billets place places ticket abonnement : 1 - 1
acheter VEHICULE maison appartement : - - -
enregistrer podcast chanson : 2 - 2
ecrire LONG : 3 - 3
ecrire MOYEN : 2? - 2
rediger MOYEN : - - -
rediger rapport reponse : 2? - 2?
preparer LONG : 3 - 3
preparer MOYEN : - - 2
finir MOYEN terminer avancer : - - -
terminer MOYEN : - - 2
bosser MOYEN : - - 3
travailler MOYEN : - - 2
faire MOYEN : - - 2
lire MOYEN : - - 1
lire roman : - - 1
relire MOYEN : 2 - 2
finir LONG : - - 3
preparer rando : - - 1
faire liste : 1? - 1
preparer gouter cafe the biberon : 1 m 1
preparer affaire affaires : - - 1
prendre baguette : 1? d 1
couper griffe griffes : 1 m 1
nettoyer pinceau pinceaux table tables : 1 - 1
changer robinet chasse serrure : - m 2
envoyer recommande : - d 1
ranger placard papiers : - m 2
nettoyer VEHICULE : - - 2
cours SPORT : 2 d 3
faire garder cuire signer : - - 1
faire opposition : 1 - 1
rentrer ANIMAL : 1 m 1
rentrer velo : 1 m 1
ramasser oeufs crotte crottes jouet jouets : 1 m 1
ramasser feuilles : - m 3
regarder serie : 2 - 1
finir serie : - - 1
finir module : - - 2
lire notice consigne consignes : 1 - 1
lire contrat bail : - - 2
repasser robe : 1? m 1
travailler piano guitare violon chant : 2 - 2
enregistrer podcast voix : 3 - 3
enregistrer video message : 1 - 1
refaire site : 3 - 3
refaire pansement : 1 - 1
refaire cafe the : 1 - 1
poser conge conges vendredi lundi mardi mercredi jeudi semaine jour jours rtt : 1 - 1
regarder expo exposition : 2 d 1
prendre parapluie cle cles badge chargeur : 1 - 1
louer voiture velo : 1 - 1
rentrer valise valises : 1 m 1
demander pret credit : - - 2
passer nuit week : - - 1
passer journee : 3 - 1
passer soiree : 3 - 1
deposer dossier : - d 1
installer box imprimante : - - 2
installer whatsapp : 1 - 1
gonfler ballon ballons pneu pneus : 1 - 1
preparer facture factures questions : 2 - 2
corriger faute fautes : - - 2
faire garde : - - -
laver biberon biberons gamelle tasse assiette casserole : 1 m 1
nettoyer filtre lunettes ecran clavier : 1 - 1
repasser chemise robe pantalon : - m? 1
donner ANIMAL : 1 m 1
donner bain : - m 1
donner sang : 2 d 1
donner vetement vetements habits jouet jouets livre livres : - - 1
apprendre langue italien espagnol anglais allemand code python arabe chinois : 3 - 3
relire contrat rapport memoire : 2 - 2
relire cours : 2 - -
ecrire motivation discours : 2 - 2
ecrire couplet refrain : 2 - 2
remplir bulletin bulletins : 2 - 2
poser conge conges question vacances : 1 - 1
poser etagere tringle cadre rideau rideaux miroir : - m 2
poser parquet carrelage lino placo : 3 - 3
poser cle cles : - - 1
preparer papiers dossier documents : - - 2
preparer commande commandes : 2 - 2
lire chapitre chapitres page pages : 2 - 1
finir livre roman : - - 1
developper photo photos : 1 - 1
faire inventaire : 3 t 2
desencombrer GRAND : 3 m 3
faire ski : 3 d 3
preparer noel : - - 2
remplir bulletin inscription : 1? - 1?
faire planning : 2 - 2
faire transmissions : 1 t 1
faire exercice exercices gammes itineraire tableau excel : 2 - 2
faire album : 3 - 2
faire duolingo don : 1 - 1
faire compte comptes compta budget comptabilite : 2 - 2
faire plan : - - 2
monter video film : 3 - 3
monter sapin : 2 m 2
refaire vitrine : 2 t 2
refaire cv : 2 - 2
vider memoire telephone : - - 1
visiter ami famille mamie mami papi parents : 3 d 1
sortir decos sapin : - m 2
charger meuble meubles cartons : - - 3
porter reparer : - d 1
couper eau : 1 - 1
apporter vin gateau dessert : - - 1
ranger PIECE : 2 m 2
ranger GRAND : 3 m 3
ranger MEUBLE : 2 m 2
ranger LINGE : 1 m 1
ranger courses : 1 m 1
nettoyer PIECE : 2 m 2
nettoyer GRAND : 3 m 3
nettoyer SALE : 2 m 2
laver PIECE : 2 m 2
laver SALE : 2 m 2
laver VEHICULE : 2? - 2
laver LINGE : 1? m? 1
laver ANIMAL : 2 m 2
laver cheveux main dent mains cheveu gamelle : 1 m 1
vider MEUBLE : 2 m 2
vider GRAND : 3 m 3
vider lave poubelle machine evier litiere cendrier boite : 1 m 1
vider mail mails messagerie : 2 - 1
trier LINGE : - m 2
trier PAPIERS : 2 - 2
trier photo photos : - - 1
faire tri mails : 2 - 1
trier jouet jouets livre livres : 2 m 2
trier GRAND : - m -
sortir poubelle poubelles : 1 m 1
sortir ANIMAL : 2 d 2
sortir poulet viande poisson plante plantes linge verre : 1 m 1
descendre poubelle poubelles verre carton cartons : 1 m 1
rentrer poubelle poubelles linge plante plantes : 1 m 1
rentrer bois : 2 m -
rendre visite : 2 d 1
promener ANIMAL : 2 d 2
nourrir ANIMAL : 1 m 1
soigner ANIMAL : 1? m? 1
brosser ANIMAL : 1 m 1
coiffer ENFANT : 1 m 1
changer pile filtre bouteille : 1 - 1
changer ampoule litiere drap draps couche joint housse couette : 1 m 1
changer pneu roue huile chaine : - - 2
changer passe photo mot forfait : 1 - 1
monter AMONTER : - m -
demonter AMONTER : 2 m 2
faire ANNIV : - - 2
faire course courses : 2 d 2
nettoyer lunette clavier ecran telephone chaussure chaussures basket baskets : 1 - 1
nettoyer litiere : 1 m 1
nettoyer aquarium cage clapier poulailler : 2 m 2
nettoyer gouttiere gouttieres toit : - m 3
laver chaussure chaussures basket baskets : 1 m 1
laver salade fruit legume legumes : 1 m 1
laver rideau rideaux couette tapis : 2 m 2
vider grille cafetiere aspirateur sac cartable : 1 m 1
vider valise valises carton cartons : 2 m 2
vider lave : 1 m 1
defaire valise valises carton cartons : 2 m 2
rincer salade linge : 1 m 1
sortir lessive machine : 1 m 1
rentrer courses : 1 m 1
debarrasser table : 1 m 1
debarrasser GRAND PIECE : 3 m 3
changer lit drap draps : 1 m 1
faire joint joints : 2 m 2
faire carreau : 2 m 2
faire poussiere : 2 m 2
faire chambre salon salle cuisine : 2 m 2
faire cafe the biberon : 1 m 1
faire trou trous : 1 m 1
faire bouture boutures : 1 m 1
faire confiture confitures conserve conserves bocaux : 2 m 2
faire chaussure chaussures : - - 1
faire recherche recherches : 2 - 2
faire etude enquete sondage : - - 2
faire resume synthese fiche fiches : 2 - 2
faire traduction : 3 - 3
faire montage : 3 - 3
faire dictee lecture : 1 - 1
faire playlist : 2 - 1
faire tableau : 2 - 2
faire facture factures : 2 - 2
faire relance relances : 2 - 2
faire signer : - - 1
faire constat : 1 - 1
faire procuration : 2 - 1
faire assurer : 1 - 1
faire photo photos identite : - - 1
faire marche : 2 d 2
faire gateau : 2 m 2
faire peinture : 3 m 3
faire haie pelouse gazon : 2 m 3
faire jardin : 3 m 3
faire bain : - m 1
faire soin soins : - - 1
faire test : 1 - 1
faire prise : - d 1
faire vaccin rappel : 2 d 1
faire pause : 1 - 1
faire bilan : 2 - 2
faire mise : - - -
faire commande commandes : 1 - 1
faire reservation reservations : 1 - 1
faire echange retour : - - 1
faire remboursement : 1 - 1
faire mail mails email : 1 - 1
faire carte cartes : - - 1
faire boite : - - -
faire album diaporama : 3 - 2
faire tarte crepes : 2 m 2
passer balayette plumeau : 1 m 1
passer karcher tondeuse : 2 m 3
passer couche vernis : 2 m 2
passer controle test : - - 2
prendre petit : 1 m 1
prendre temperature tension poids : 1 - 1
prendre air : 2 d 1
prendre place places billet billets : 1 - 1
donner reponse avis accord nouvelle nouvelles : 1 - 1
donner cle cles : 1? - 1
mettre linge table : 1 m 1
mettre annonce : 1 - 1
mettre creme : 1 - 1
mettre alarme reveil minuteur : 1 - 1
mettre argent : 1 - 1
mettre lentille lentilles : 1 m 1
installer etagere rideau : 2 m 2
installer windows logiciel mise : - - 1
creer facture devis : 1? - 2
creer groupe playlist evenement : 1 - 1
relire mail : 1 - 1
finir rapport presentation : - - -
finir repassage vaisselle menage : - m 2
finir devoir : 2 m 2
finir dossier : - - -
terminer dossier rapport : - - -
rendre dossier devoir : 1? - 1
chercher recommande : - d 1
chercher PLAT : - - 1
chercher appart appartement maison studio colocation coloc : 3 - 2
chercher solution info infos : 2? - 1
visiter appart appartement maison studio : 2 d 2
organiser reunion : 2 - 2
organiser anniv : 3 - 2
prevoir repas menu menus : 2? - 1
prevoir vacances : 3 - 2
jouer jeu societe carte cartes : 2 - 1
regarder devoirs : 1 m 1
couper pain tomate salade : 1 m 1
couper herbe gazon pelouse : 2 m 3
ouvrir courrier : 1 m 1
retourner colis article : - d 1
renvoyer colis paquet pull chaussures : - d 1
envoyer colis paquet : - d 1
poster colis paquet : - d 1
porter plainte : 2 d 2
prendre cours : - - 2
faire marche : 2 d 2
faire menage : 2 m 2
faire vaisselle : 1 m 1
faire lit lits : 1 m 1
faire LINGE : 1 m 1
faire repassage : 2 m 2
faire yoga stretching etirements meditation : - - 1
faire vitre vitres carreaux poussiere poussieres sols sol : 2 m 2
faire PLAT : 2 m 2
faire REPAS : 2 m 2
faire valise valises bagage bagages sac : 2 m 2
percer trou trous : - m -
corriger copie copies bac examen dictee controle : 3 - 3
emballer cadeau cadeaux : - - 1
preparer fete anniversaire : 3 - 3
emballer vaisselle : - m -
dire : 1? - 1
faire carton cartons : 3 m 3
faire SPORT : 2 - 3
faire velo footing jogging natation escalade foot football tennis : 2 d 3
faire balade promenade marche : 2 d 2
faire rando randonnee : 3 d 3
faire devoir devoirs : 2 m 2
faire virement cheque : 1 - 1
faire sieste : 2 m 1
faire douche toilette masque : 1 m 1
faire ongles racines : 2 - 1
faire demande dossier reclamation inscription declaration : 2 - 2
faire plein essence : 1 d 1
faire vidange revision : 2 - 2
faire soldes shopping boutiques magasins : 3 d 2
faire photocopie photocopies copie : 1 - 1
faire double : 2 d 1
faire cv lettre : - - -
faire LONG : 3 - 3
faire feu : 1 m 1
faire tri : - - 2
faire devis : 2 - 2
faire inventaire ronde caisse planning : 2 t 2
faire appel : 1 - 1
faire travaux : 3 m 3
faire puzzle : 3 m 1
faire bisou calin coucou : 1 - 1
faire point liste : 1 - 1
faire tatouage couleur : - - 1
passer aspirateur serpilliere : 2 m 2
passer coup balai eponge chiffon : 1 m? 1
passer examen partiel permis concours entretien : - d 3
passer commande : 1 - 1
prendre MEDOC : 1 - 1
prendre rdv : 1 - 1
prendre douche bain : 1 m 1
prendre cafe verre apero the : 2 d 1
prendre nouvelle nouvelles : 1 - 1
prendre train bus avion metro tram autocar car taxi : - d 1
prendre pain billet essence : 1 d 1
prendre photo photos : 1 - 1
preparer PLAT : 2 m 2
preparer REPAS : 2 m 2
preparer sac cartable tenue vetements : 1 m 1
preparer LONG : - - -
preparer examen partiel concours oral controle bac brevet : - - 3
preparer entretien reunion : 2 - 2
preparer mariage soiree noel vacances voyage bapteme : 3 - 2
preparer cadeau cadeaux surprise : 2 - 1
preparer cours lecon : 2? - 2?
ecrire lettre : 2 - 2
ecrire COURT : 1 - 1
ecrire carte cartes voeux : 2 - 1
ecrire livre roman these memoire rapport scenario : 3 - 3
ecrire nouvelle page pages chapitre texte : 2 - 2
ecrire chanson poeme texte journal : 2 - 2
rediger COURT : 1 - 2
rediger LONG : 3 - 3
finir LONG : - - -
finir peinture tableau : - - 2
finir devoir devoirs copies : 2 m 2
terminer LONG : - - -
avancer LONG : - - -
travailler LONG : 3 - 3
bosser LONG : 3 - 3
relire COURT : 1 - 1
corriger copie copies : 3 - 3
lire LONG : - - 1
lire COURT : 1 - 1
lire histoire : 1 m 1
regarder film match : 3 - 1
regarder episode ECRAN : - - 1
regarder offre offres annonce annonces prix vol vols : 2? - 1
regarder devoir devoirs : 1 m 1
remplir COURT ADMIN : 1 - 1
remplir declaration dossier : 2 - 2
apprendre poesie lecon mot mots : 2 - 2
jouer ENFANT : 2 m 1
jouer foot football basket tennis : 3 d 3
jouer guitare piano : 2 m 1
donner MEDOC : 1 - 1
donner bain : 2 m 2
donner manger ANIMAL foin graine : 1 - 1
donner sang : 2 d 1
donner cours : 2 - 2
mettre machine table lave linge couvert : 1 m 1
lancer machine lessive lave : 1 m 1
installer appli application logiciel jeu : 1 - 1
installer etagere rideau lampe machine meuble : 2 m 2
poser rideau etagere tringle cadre : 2 m 2
poser parquet carrelage papier lino : 3 m 3
poser conge conges question : 1 - 1
retirer argent liquide sous especes : 1 d 1
retirer colis paquet recommande dossard : - d 1
recuperer colis paquet recommande ENFANT : - d 1
chercher ENFANT colis paquet pain : - d 1
chercher LOGEMENT appartement appart logement stage emploi travail boulot job : 3 - 2
trouver appartement appart logement stage emploi travail boulot job : 3 - 2
organiser anniversaire mariage fete soiree noel vacances voyage bapteme covoiturage : 3 - 2
aller course courses : 2 d 2
aller BOUTIQUE : 2? d 1
aller SOIN : 2 d 1
aller kebab cafe bar : 2 d 1
aller SORTIE : 3 d 1
aller SPORT : 2 d 3
aller salle : 2 d 3
aller voir : 2 d 1
aller marcher : 2 d 2
aller courir nager : 2 d 3
voir SOIN : 2 d 1
voir film serie match : 3 - 1
voir SORTIE : 3 d 1
voir ami amis copain copine famille mamie mami papi parents grand mere : 3 d 1
manger SORTIE : - d 1
boire verre cafe : 2 d 1
boire eau : 1 - 1
sortir ENFANT : 3 d 2
couper LEGUMES oignon citron legume legumes : 1 m 1
couper cheveux frange ongle ongles : 1 m 1
couper haie arbre bois : - m 3
couper gaz electricite : 1 m 1
gerer mail mails : 2 - 1
repondre mail mails : - - 1
classer PAPIERS : 2 - 2
archiver PAPIERS : 2 - 2
declarer impot impots revenu revenus : 2 - 2
remplacer ampoule pile joint filtre : 1 m 1
garder ENFANT : 3 m 2
aider ENFANT devoirs : 2 m 2
habiller laver coucher ENFANT : 1 m 1
creer compte : 1 - 1
ouvrir compte assurance livret : 2 - 2
demander aide bourse logement : 2 - 2
surveiller devoirs : 2 m 1
refaire joint joints : - m -
refaire peinture tapisserie parquet deco : 3 m 3
refaire carte passeport papiers badge : 2 - 2
refaire lit : 1 m 1
poser tapisserie : - m -
creer site logo appli application : 3 - 3
suivre cours formation : - - 2
rattraper cours : - - -
charger telephone tel portable batterie montre ordi ordinateur perceuse tablette casque : 1 - 1
charger voiture camion : 2 - -
porter VEHICULE garage : - d 2
porter lettre courrier colis : 1 d 1
`;

  // les choses, seules (« dentiste mardi », « loyer », « lessive ») ou après « faire »
  const CHOSES = `
vidange : 2 - 2
call : 1 - 1
bilan : 3 - 3
croises sudoku : 2 - 1
timbre lait doliprane couche pile ampoule fromage beurre oeuf legume fruit shampoing dentifrice terreau essence farine sucre huile cafe riz cadeau : 2? - 1
appel : - - 1
interview : 2 - 2
conseil : 2 - -
seance : 2 - -
marathon semi trail triathlon : 3 d 3
abdos gainage : 1? - 3
vernis epilation : - m 1
monopoly scrabble belote : 2 - 1
permanence : - - -
debarras : 3 m 3
couture : 2 - 1
tricot : 2 - 1
compost : 1 m 1
serrurier plombier electricien chauffagiste : - m 1
ramoneur : - m 1
visio visioconference webinaire webinar : 2 - 2
oral concours : - - 3
musee : 3 d 1
manucure pedicure massage tatoueur barbier : 2 d 1
ikea leroy castorama : 2? d 1
fleuriste boucherie boulangerie : 1? d 1
course courses : 2 d 2
menage : 2 m 2
vaisselle : 1 m 1
lessive linge machine : 1 m 1
poubelle poubelles : 1 m 1
aspirateur aspi serpilliere : 2 m? 2
repassage : 2 m 2
lit : 1 m 1
litiere croquettes vermifuge : 1 m 1
SOIN : 2 d 1
cafe bar : - - -
campagne : - - -
SORTIE : 3 d 1
SPORT : 2 - 3
footing jogging natation velo fractionne : 2 d 3
rando randonnee : 3 d 3
PAYER : 1 - 1
repas diner dejeuner : 2 m 2
devoir devoirs : 2 m 2
revision revisions partiel examen : - - 3
compta comptabilite comptes : 2 - 2
demenagement : - - -
travaux : 3 - 3
essence plein : 1 d 1
pain baguette : 1? d? 1
pharmacie poste pressing mairie decheterie dechetterie : 1? d 1
tri : 2 m 2
photocopie photocopies scan : 1 - 1
competition tournoi : - d -
reunion : 2 - 1
entretien : 2 - 2
timesheet reporting : 1 - 1
ronde transmissions transmission astreinte : - t 2
devis : 2 - 2
douche : 1 m 1
bain : 2 m 1
sieste : 2 m 1
meditation : 1 - 1
anniversaire anniv : - - 1
impot impots declaration : 2 - 2
virement cheque : 1 - 1
mail mails : 1 - 1
messe culte ceremonie enterrement : 3 d 1
rdv : 2 d 1?
sang : 2 d 1
apero soiree : 3 - 1
assemblee : 2 d 1
repetition : 2 - 2
exercices exercice : 2 - 2
presentation : - - -
gym : 2 d 3
piscine : 2 d -
match : 3 - -
yoga pilates stretching : 2 - 2
rapport : 2 - 2
mise prod : - - -
marche : 2 d 1
brocante : 3 d -
cours : 2 - 2
formation : - - 2
babysitting : - - 2
bricolage : - m 2
jardinage : - m 3
cuisine : 2 m 2
train avion : - d 1
coupe : 2 - 1
lecon : 2 - 2
audience : 2 d 2
vernissage : 3 d 1
covoit covoiturage : - d 1
promenade balade : 2 d 1
croquettes : - - 1
`;

  // ---------- la lecture du dictionnaire ----------
  const nu = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, ''), seul = x => x === 'courses' ? x : x.length > 3 ? x.replace(/(?:aux|eaux)$/, x.endsWith('eaux') ? 'eau' : 'al').replace(/[sx]$/, '') : x;
  const DE = {}, FAM = {}, V = new Map(), C = new Map(), N = new Map();
  for (const k in FAMILLES) for (const m of FAMILLES[k].split(' ')) (FAM[seul(nu(m))] ??= []).push(k);
  const lire = (txt, fait) => { for (const l of txt.trim().split('\n')) { const [g, d] = l.split(' : '), [a, b, c] = d.trim().split(' '), v = x => { const f = x.endsWith('?'), y = x.replace('?', ''); return y === '-' ? null : [/\d/.test(y) ? +y : { m: 'maison', t: 'travail', d: 'dehors' }[y], f ? .55 : 1]; }; fait(g.trim().split(' ').map(nu), { tps: v(a), ou: v(b), nrj: v(c) }); } };
  lire(VERBES, (g, r) => { for (const m of g) if (!V.has(m)) V.set(m, r); });
  lire(COUPLES, ([v, ...o], r) => { if (!o.length) V.set(v, r); for (const m of o) { const k = v + ' ' + (/^[A-Z]+$/.test(m) ? m : seul(m)); if (!C.has(k)) C.set(k, r); } });
  lire(CHOSES, (g, r) => { for (const m of g) { const k = /^[A-Z]+$/.test(m) ? m : seul(m); if (!N.has(k)) N.set(k, r); } });
  const VERBE = new Set([...V.keys(), ...[...C.keys()].map(k => k.split(' ')[0])]);
  // la durée la plus probable d'un verbe dont on ne sait rien d'autre
  const PROBABLE = { 1: 'donner sortir vider remplir descendre montrer expliquer noter scanner verser porter ramener remettre declarer signer jeter poster brancher prevenir', 2: 'trouver finir passer chercher deposer refaire manger ranger apporter terminer prevoir aider cuisiner aller amener rapporter decorer mesurer emballer' };
  for (const k in PROBABLE) for (const m of PROBABLE[k].split(' ')) if (VERBE.has(m)) { const r = V.get(m); if (!r || !r.tps) V.set(m, { ...(r || { ou: null, nrj: null }), tps: [+k, .55] }); }
  const EFFORT = { 1: 'donner sortir vider remplir descendre montrer expliquer noter ecrire passer chercher trouver manger jouer apporter aller amener deposer ramener porter prevoir parler garder', 2: 'nettoyer laver ranger tailler finir refaire aider terminer cuisiner corriger remplacer decorer poser' };
  for (const k in EFFORT) for (const m of EFFORT[k].split(' ')) if (VERBE.has(m)) { const r = V.get(m); if (!r || !r.nrj) V.set(m, { ...(r || { ou: null, tps: null }), nrj: [+k, .55] }); }

  // ---------- la phrase ----------
  const PORTE = new Set('penser essayer commencer continuer devoir falloir vouloir pouvoir oublier aider arreter eviter falloir songer reussir tenter prevoir'.split(' '));
  const OUTIL = new Set("le la les l' un une des du de d' au aux a en et ou mon ma mes ton ta tes son sa ses notre nos votre vos leur leurs ce cet cette ces pour avec sans sur sous dans par chez vers se s' me m' te t' y ne n' pas plus que qu' qui je j' tu il on nous vous ils bien aussi encore juste un peu".split(' '));
  const PARLE = new Set('appeler rappeler telephoner contacter joindre repondre relancer prevenir demander dire redire envoyer transferer remercier informer signaler proposer convoquer texter avertir feliciter ecrire commander reserver postuler payer regler rembourser resilier annuler confirmer inviter souhaiter parler discuter vendre inscrire abonner vérifier verifier reclamer solliciter recontacter briefer rassurer excuser prendre_rdv'.split(' '));
  // une faute d'une lettre dans un mot long ne doit pas tout perdre : « repasage », « decheterie »
  const TOUS = [...new Set([...VERBE, ...Object.keys(FAM), ...[...N.keys()].filter(k => !/^[A-Z]/.test(k)), ...[...C.keys()].map(k => k.split(' ')[1]).filter(k => !/^[A-Z]/.test(k))])], CONNU = new Set(TOUS), vus = new Map();
  const proche = (a, b) => { if (a[0] !== b[0] || /(?:er|ir|re)$/.test(a) !== /(?:er|ir|re)$/.test(b)) return false; const [c, l] = a.length < b.length ? [a, b] : [b, a]; if (l.length === c.length + 1) { let i = 0; while (i < c.length && c[i] === l[i]) i++; return c.slice(i) === l.slice(i + 1); } if (l.length !== c.length) return false; let i = 0; while (i < a.length && a[i] === b[i]) i++; return i < a.length - 1 && a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2); };
  function mot(x) { // le mot du dictionnaire que c'est, s'il y est
    if (vus.has(x)) return vus.get(x); let r = null; const s = seul(x);
    if (CONNU.has(x)) r = x; else if (CONNU.has(s)) r = s; else if (x.length > 6) r = TOUS.find(y => y.length > 6 && proche(x, y)) || null;
    vus.set(x, r); return r;
  }
  function analyser(s) {
    const T = s.trim().split(' ').map(x => ({ x, m: OUTIL.has(x) ? null : mot(x), outil: OUTIL.has(x) }));
    // le verbe : le premier, en sautant ceux qui en portent un autre ; ou, à la fin, « les joints à refaire »
    let v = null, i = -1; const plein = T.map((t, k) => [t, k]).filter(([t]) => !t.outil);
    for (const [t, k] of plein.slice(0, 3)) { if (PORTE.has(t.x)) continue; if (!t.m && /e$/.test(t.x) && VERBE.has(t.x + 'r')) t.m = t.x + 'r'; // « acheté du pain » pour « acheter »
      if (t.m && VERBE.has(t.m) && !(T[k - 1] && /^(?:le|la|l'|les|du|un|une|mon|ma|mes|des)$/.test(T[k - 1].x))) { v = t.m; i = k; } break; }
    if (v === 'aller' || v === 'venir') { const [n, k] = plein.find(([t, k]) => k > i) || []; if (n && n.m && VERBE.has(n.m) && n.m !== 'voir') { v = n.m; i = k; var va = true; } }
    let fin = false; if (!v) for (let k = T.length - 1; k > 0; k--) if (T[k].m && VERBE.has(T[k].m) && T[k - 1].x === 'a') { v = T[k].m; i = k; fin = true; break; }
    // « faire goûter », « faire réparer » : c'est l'autre verbe qui compte, et on ne le connaît pas assez
    if (v === 'faire' && T[i + 1] && T[i + 1].m && V.has(T[i + 1].m) && !N.has(T[i + 1].m)) return { v: 'faire faire', O: [], va: false, T, tete: null };
    // « un devis à refaire » : le verbe de la fin est inconnu, on ne dit rien du nom
    if (!v && T.some((t, k) => k && T[k - 1].x === 'a' && /(?:er|ir|re)$/.test(t.x) && t.x.length > 4)) return { v: null, O: [], va: false, T, tete: null };
    let suite = fin ? T.slice(0, i) : T.slice(i + 1); const c = suite.findIndex((t, k) => k > (v ? 0 : 1) && /^(?:pour|chez|avec|avant|apres|sur|depuis|jusqu)$/.test(t.x)); if (c > 0) suite = suite.slice(0, c);
    // « faire un cake pour le pique-nique » : l'objet est inconnu, on ne prend pas un autre mot à sa place
    const un = suite.find(t => !t.outil && !/^(?:grande?s?|gros(?:se)?s?|petite?s?|bon(?:ne)?s?|nouve(?:au|lle)s?|derniere?s?|premiere?s?|\d+|tout|toute?s?|deux|trois|quelques|autres?)$/.test(t.x)); const perdu = v && /^(?:faire|refaire|prendre|mettre|passer|donner|finir|terminer|preparer)$/.test(v) && un && !un.m;
    const O = perdu ? [] : suite.filter(t => !t.outil && t.m).map(t => t.m);
    return { v, O, perdu: !!perdu, va: !!va, T, tete: plein[0] && plein[0][0].m };
  }

  // ---------- où ----------
  const M = s => new RegExp("[ '](?:" + s + ')(?= )');
  // écrit en toutes lettres (« manger dehors », « inviter Paul à la maison »), sauf l'endroit où l'on ne fait que se rendre
  const ICI = [['maison', M("a la maison|chez (?:moi|nous)|a l' appart(?:ement)?|dans (?:la|ma) (?:cuisine|chambre|salle de bains?|cave)|dans (?:le|mon) (?:salon|jardin|garage)|au grenier")], ['travail', M('au (?:travail|boulot|taf|bureau|job)|dans mon bureau')], ['dehors', M('dehors|en ville|en sortant|en rentrant|sur le chemin')]];
  const RENTRER = /^ (?:rentrer|retourner|revenir|arriver|partir|quitter|repasser|ramener|rapporter|emmener|deposer|apporter|amener|livrer|porter) /;
  const LOIN = M("en ligne|sur internet|sur (?:l' appli|le site|vinted|leboncoin|le bon coin)|par (?:mail|telephone)|en drive|livraison|livrer|mon cv");
  const ALLER = /^ (?:aller|passer|filer|courir) (?:chez|a la|au|a l'|aux) /, CHEZ = / chez (?!moi |nous )/;
  // la maison des autres n'est pas la maison
  const AUTRUI = / (?:de|d'|du|des|chez|pour) (?:la |l' |le |les |ma |mon |mes )?(?:voisine?s?|classe|bureau|magasin|mme|mr|m|dr|madame|monsieur|studio|refectoire|hall|accueil|pause|ecole|creche|travail|boulot|maman|papa|mamie|papi|papy|parents?|mere|pere|copine?|copain|soeur|frere|club|asso|association|cabinet|bar|resto|restaurant|camion|atelier|entrepot|partage|partagee?) /;
  const FORT = M("payer|rendre(?= (?:le|la|les|l'|mon|ma|mes|un|une|des) ?(?:livres?|dossiers?|devoirs?|cles?|voiture|colis|papiers?|rapport|memoire|appartement|badge|carte))|loyer|impots?|declarer|declaration|amende|urssaf|resilier|renouveler|actualisation|decouvert|mise en demeure|recommande|passeport|titre de sejour|tribunal|juge|date limite|dernier jour|dossier de|convocation");

  const mots_ = (...f) => f.flatMap(k => FAMILLES[k].split(' ')).map(nu).join('|');
  const BOUT = new RegExp(" (?:a la|au|a l'|chez(?: le| la)?) (?:" + mots_('BOUTIQUE', 'SORTIE', 'SOIN') + '|laverie|gymnase|emmaus|relais|labo)(?= )');
  const SOCIAL = / (?:dejeuner|diner|cafe|verre|apero|resto|restaurant|brunch|cine|soiree|repas|visite) (?:avec|chez(?! moi| nous)|a (?!emporter|la maison)) /;
  // « voir pour la mutuelle », « s'occuper du dossier » : ça peut être un coup de fil ou une journée
  const VAGUE = / (?:voir|regarder) (?:pour|avec|si|comment|ce)|^ (?:gerer|s' occuper|penser a|avancer sur|m' occuper|finir ce) /;
  // des lieux et des gens de travail : ce n'est pas à la maison
  const METIER = / (?:bar|cabinet|atelier|entrepot|refectoire|magasin|boutique|hall|accueil|local|pause|labo|gymnase|club|friteuse|brancard|classe|mme|mr|dr|monsieur|patient|patiente|client|cliente|eleves?|residents?|chantier|bureau|vitrine|caisse|stock) /;
  // chaque indice parle avec sa force ; au-dessous du seuil, on se tait
  const SEUIL = { tps: .45, ou: .7, nrj: .45 }; // se tromper de lieu cache une tâche ; ne pas connaître sa durée la cache aussi, alors là on ose plus
  const TOURNURES = [[/ a fond /, 3, 3], [/^ (?:faire tourner|faire rechauffer|faire chauffer|faire secher|mettre de cote|essorer|faire griller du pain|faire decongeler) /, 1, 1], [/^ (?:prendre des nouvelles|relever (?:le|la|les|mon|ma|l' ?)|demarrer|prier) /, 1, 1], [/^ faire (?:\S+ )?pompes /, 1, 1],
    [/^ faire (?:un|le) (?:petit )?tour /, 2, 1], [/^ (?:discuter|parler longuement|dejeuner|diner|boire un (?:cafe|verre|coup)|prendre un (?:cafe|verre)) (?:avec|chez) /, 2, 1], [/^ souscrire /, 2, 2], [/^ mettre (?:les|la|des) (?:decorations?|guirlandes?) /, 2, 2], [/^ (?:manger|passer la (?:journee|soiree|matinee)) chez /, 3, 1],
    [/^ (?:aller voir|aller chez|rendre visite a|passer voir) (?:mon|ma|mes|papa|papi|papy|maman|mamie|mami|tata|tonton) /, 3, 1], [/^ (?:faire un )?(?:piquenique|shooting) /, 3, 1], [/^ bricoler /, 3, 2], [/^ (?:jardiner|emmenager|demenager|fendre|coller (?:le |du |les |la )?tapisserie) /, 3, 3]];
  function indices(s) {
    const { v, O, va, T, tete, perdu } = VAGUE.test(s) ? { v: null, O: [], T: [], tete: null } : analyser(s), I = { tps: [], ou: [], nrj: [] }, dire = (r, f, d) => { if (r) for (const k in I) if (r[k]) I[k].push([r[k][0], f * r[k][1], d]); };
    if (v) {
      let trouve = false; for (const o of O.slice(0, 3)) { const r = C.get(v + ' ' + o); if (r) { dire(r, .95, 'couple'); trouve = true; break; } } // le mot exact d'abord, où qu'il soit : « le mail de motivation »
      if (!trouve) for (const o of O.slice(0, 3)) { const f = (FAM[o] || []).find(f => C.has(v + ' ' + f)); if (f) { dire(C.get(v + ' ' + f), .9, 'famille'); trouve = true; break; } }
      if (!trouve) dire(V.get(v), .85, 'verbe'); else { const r = V.get(v); if (r) for (const k of ['tps', 'nrj']) if (!I[k].length && r[k]) I[k].push([r[k][0], .85 * r[k][1], 'verbe']); } // le verbe complète ce que le couple ne dit pas
      if (!trouve && /^(?:faire|aller|prendre|avoir)$/.test(v)) for (const o of O.slice(0, 2)) { const r = N.get(o) || (FAM[o] || []).map(f => N.get(f)).find(Boolean); if (r) { dire(r, .8, 'chose'); break; } }
      if (va) I.ou.push(['dehors', .8, 'aller']);
    } else if (tete && !(FAM[tete]?.includes('SPORT') && T.some((t, k) => k && !t.outil && !t.m && !/\d/.test(t.x)) && !/ (?:avec|contre|a|au) /.test(s))) { const r = N.get(tete) || (FAM[tete] || []).map(f => N.get(f)).find(Boolean); if (r) dire(r, .85, 'nom'); } // « réunion labo » : c'est le premier mot qui dit ce que c'est
    if (SOCIAL.test(s) && !O.some(o => FAM[o]?.includes('SOIN') && o !== 'visite')) { I.tps = [[/ (?:cafe|verre|apero|the) /.test(s) ? 2 : 3, .9, 'avec']]; I.ou = [['dehors', .72, 'avec']]; I.nrj = [[1, .9, 'avec']]; }
    if (!(v && PARLE.has(v))) { if (BOUT.test(s) && (!v || /^(?:aller|venir|deposer|recuperer|chercher|acheter|racheter|retirer|prendre|visiter|manger|dejeuner|voir|rendre|rapporter|ramener|echanger|essayer|choisir|accompagner|emmener|amener|conduire|jeter|porter|donner|voter|retrouver|rejoindre|boire|sortir|retourner|promener|lire|reviser)$/.test(v) || v === 'passer' && /^ passer (?:chez|au|a|aux) /.test(s)) && !/ est (?:a|au) | rdv | billets? | devis |^ (?:ranger|nettoyer|vider|rentrer|sortir) /.test(s)) I.ou = [['dehors', .92, 'endroit']]; if (ALLER.test(s) || (!v || /^(?:aller|venir|deposer|recuperer|chercher|rendre|rapporter|amener|emmener|accompagner)$/.test(v)) && / chez (?:le|la) /.test(s) && !/ rdv /.test(s)) I.ou.push(['dehors', .85, 'chez']); }
    // « rappeler le plombier et voir pour le devis » : deux choses à faire, on prend la plus longue, ou rien si on ne connaît pas la seconde
    const deux = s.split(/ (?:et|puis) (?=\S+(?:er|ir|re) )/); if (v && deux.length > 1) { const J = deux.map(x => indices(' ' + x.trim() + ' ').I); for (const k of ['tps', 'nrj']) { const w = J.map(j => j[k].reduce((b, z) => !b || z[1] > b[1] ? z : b, null)); I[k] = w.every(Boolean) ? [w.reduce((b, z) => z[0] > b[0] ? z : b)] : []; } }
    // des tournures que verbe et chose ne disent pas
    for (const [x, t, e] of TOURNURES) if (x.test(s)) { I.tps = [[t, .9, 'tournure']]; I.nrj = [[e, .9, 'tournure']]; break; }
    if (/^ aider /.test(s) && !I.tps.length) { I.tps = [[2, .6, 'aider']]; if (!I.nrj.length) I.nrj = [[2, .6, 'aider']]; } if (/^ faire signer /.test(s)) { I.tps = [[1, .9, 'signer']]; I.nrj = [[1, .9, 'signer']]; }
    if (/ grand (?:menage|nettoyage|rangement|tri) /.test(s)) { const p = O.some(o => FAM[o]?.includes('PIECE')); I.tps = [[p ? 2 : 3, .9, 'grand']]; I.nrj = [[3, .9, 'grand']]; I.ou = [['maison', .9, 'grand']]; }
    return { I, v, O };
  }
  // ---------- ce qu'on lui a appris ----------
  // Une correction vaut pour la même tâche, dite pareil ou presque : « faire la vaisselle », « vaisselle ». Puis pour la même chose dite plus longuement : « arroser les plantes » vaut pour « arroser les plantes du salon ».
  // L'inverse demande deux fois la même réponse : une seule tâche précise ne dit rien des autres.
  const VIDE = new Set([...PORTE, 'faire', 'aller']), FORTE = / (?:fond|grande?s?|tout|toute?s?|complete?|completement|entier|entiere|vite|rapide|rapidement|petite?s?|coup|gros(?:se)?) /, sues = new Map();
  function noms(m) { // la clé de la tâche, et celle de son cœur : le verbe et sa chose
    if (sues.has(m)) return sues.get(m); if (sues.size > 3000) sues.clear();
    const s = plat(m), net = l => { const p = l.filter(x => !VIDE.has(x)); return (p.length ? p : l).sort().join(' '); };
    const l = s.trim().split(' ').filter(x => x && !OUTIL.has(x)).map(x => mot(x) || (VERBE.has(x + 'r') ? x + 'r' : seul(x))), { v, O, tete } = analyser(s);
    const c = FORTE.test(s) || / (?:et|puis) \S+(?:er|ir|re) /.test(s) ? null : v ? O[0] ? net([v, O[0]]) : null : tete ? net([tete]) : null, r = { cle: l.length ? net(l) : '', coeur: c, dit: ICI.some(x => x[1].test(s)) || LOIN.test(s) };
    sues.set(m, r); return r;
  }
  function appris(savoir, m) {
    const o = {}, { cle, coeur, dit } = noms(m), e = savoir[cle]; if (e) for (const k of ['tps', 'min', 'nrj', 'ou', 'imp']) if (k in e) o[k] = e[k];
    if (coeur) { const c = coeur !== cle && savoir[coeur], freres = c ? [] : Object.values(savoir).filter(x => x.c === coeur);
      for (const k of ['tps', 'nrj', 'ou']) { if (k in o || k === 'ou' && dit) continue; if (c && c[k]) { o[k] = c[k]; continue; } const l = freres.filter(x => k in x); if (l.length > 1 && l[0][k] && l.every(x => x[k] === l[0][k])) o[k] = l[0][k]; } }
    return o;
  }
  /** retient ce que la personne a choisi pour cette tâche. 0 ou rien : elle ne veut pas qu'on propose. */
  function apprendre(savoir, t, ks) {
    const { cle, coeur } = noms(t.mot || ''); if (!cle) return; const e = savoir[cle] ??= {}; if (coeur && coeur !== cle) e.c = coeur; e.le = Date.now();
    for (const k of ks) { e[k] = t[k] || 0; if (k === 'tps') { if (t.tps && t.min) e.min = t.min; else delete e.min; } }
    const l = Object.keys(savoir); if (l.length > 600) l.sort((a, b) => savoir[a].le - savoir[b].le).slice(0, 100).forEach(k => { delete savoir[k]; });
  }
  // Le cadre : est-ce que deux personnes qui lisent la tâche diraient la même chose ? Sinon, on se tait sur la durée et l'énergie.
  // Un rendez-vous a son heure ; une envie, une habitude, un projet sans taille n'ont pas de durée ; faire faire par quelqu'un dépend de lui.
  const ENVIE = new RegExp('^ (?:(?:il faut |je dois |je veux |je voudrais |essayer d(?:e |\' ?))?(?:etre|devenir|arreter|eviter|perdre (?:du|\\d+|un|deux|trois|quatre|cinq|dix)|gagner|dormir|partir|voyager|vivre|commencer|reflechir|lancer|idee|changer de (?:' +
    'banque|voiture|boulot|travail|metier|vie|logement|appart\\S*|telephone|operateur|medecin|fournisseur)|(?:trouver|chercher) (?:un |une |du |des |mon )?(?:nouve\\S+ |autre |petit )?(?:appart\\S*|logement|maison|boulot|travail|taf|emploi|job|stage|alternance|apprentissage|nounou|colocs?|colocation|copine|copain|mec|terrain|local)|apprendre (?:l\' ?|le |la |a |les )?(?:langue|italien|espagnol|anglais|allemand|arabe|chinois|japonais|portugais|russe|piano|guitare|basse|violon|batterie|chant|code|coder|conduire|nager|cuisiner|dessin|dessiner|danser|jouer|parler)|' +
    'creer|monter (?:ma |une |mon )(?:boite|entreprise|asso\\S*|societe)|organiser(?! (?:la |une |le |un )?(?:reunion|rdv|appel))|faire (?:reparer|reviser|garder|controler|vacciner|verifier|refaire|changer|installer|livrer)|\\S+(?:er|ir|re) (?:moins|plus|mieux)))(?= |$)'), UN_JOUR = / un jour $/;
  const SOIN_SEUL = new RegExp('^ (?:rdv|(?:le |la |l\' ?|chez (?:le |la |l\' ?)?)?(?:' + FAMILLES.SOIN.replace(/ (?:laboratoire|labo|visite|analyse|hopital|clinique|controleur|sage|scanner|echo|radio)(?= |$)/g, '').split(' ').join('|') + '|vaccins?|anniv|anniversaire|train|tgv|avion|vol|mariage|bapteme|brocante|kermesse|concert|spectacle|partiel|td|tp))(?= |$)');
  const flou = t => { const s = plat(t.mot || ''); return ENVIE.test(s) || UN_JOUR.test(s) || SOIN_SEUL.test(s) || typeof Quand !== 'undefined' && !!Quand.evenement && !!t.q && Quand.evenement(t); };
  function supposer(t, savoir) {
    const o = deviner(t), non = t.non || {}; if (flou(t)) { delete o.tps; delete o.nrj; } else parDedans(t, o); if (!savoir || !t.mot) return o; const a = appris(savoir, t.mot);
    for (const k of ['tps', 'nrj', 'ou', 'imp']) if (k in a && !t[k] && !non[k]) { if (a[k]) { o[k] = a[k]; if (k === 'tps' && a.min) o.min = a.min; } else delete o[k]; }
    return o;
  }
  // une tâche dont on ne sait rien, mais dont on connaît les sous-tâches : leur temps mis bout à bout, le plus gros effort, le lieu s'il est le même pour toutes
  function parDedans(t, o) {
    const l = (t.sous || []).map(x => typeof x === 'string' ? { m: x } : x).filter(x => !x.f); if (l.length < 2) return; const non = t.non || {}, g = l.map(x => deviner({ mot: x.m })), a = k => g.map(x => x[k]).filter(Boolean);
    if (!t.tps && !o.tps && !non.tps) { const v = a('tps'); if (v.length * 2 >= l.length) { const mn = v.reduce((s, x) => s + [0, 10, 35, 90][x], 0); o.tps = mn <= 15 ? 1 : mn <= 60 ? 2 : 3; } }
    if (!t.nrj && !o.nrj && !non.nrj) { const v = a('nrj'); if (v.length * 2 >= l.length) o.nrj = Math.max(...v); }
    if (!t.ou && !o.ou && !non.ou) { const v = a('ou'); if (v.length > 1 && v.length * 2 > l.length && v.every(x => x === v[0])) o.ou = v[0]; }
  }
  function deviner(t) {
    const o = {}, non = t.non || {}; if (!t.mot) return o; const s = plat(t.mot), { I, v } = indices(s);
    const mieux = k => { let b = null; for (const x of I[k]) if (!b || x[1] > b[1]) b = x; return b && b[1] >= SEUIL[k] ? b[0] : null; };
    if (!t.tps && !non.tps) { const x = mieux('tps'); if (x) o.tps = x; }
    if (!t.nrj && !non.nrj) { const x = mieux('nrj'); if (x) o.nrj = x; }
    if (!t.ou && !non.ou) {
      const dit = ICI.filter(x => x[1].test(s));
      if (dit.length === 1 && !(RENTRER.test(s) && dit[0][0] !== 'dehors')) o.ou = dit[0][0];
      else if (!dit.length && !LOIN.test(s) && !(v && PARLE.has(v))) { const x = mieux('ou'); if (x && !(x === 'maison' && (AUTRUI.test(s) || METIER.test(s) || CHEZ.test(s)))) o.ou = x; }
    }
    if (!t.imp && !non.imp && FORT.test(s) && !/ payer (?:un|une) (?:verre|coup|resto|cafe) /.test(s)) o.imp = true;
    return o;
  }
  return { supposer, apprendre, noms, indices: m => indices(plat(m)) };
})();
