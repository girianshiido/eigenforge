# EIGENFORGE

Forgez un espace vectoriel dans un jeu incrémental consacré à l’algèbre
linéaire des classes préparatoires MPSI et MP.

## Contenu actuel

- production manuelle et automatique de coordonnées ;
- bouton d’émission animé avec impulsion, onde et réponse tactile ;
- carte mathématique progressive : ressource brute en dimension 0, puis base
  \(B=(e_1,\ldots,e_n)\) enrichie à chaque atelier dimensionnel ;
- animations lentes des directions, du plan et des grilles, avec un champ
  circulaire conservant ses proportions sur ordinateur et téléphone ;
- projection distincte des quatre vecteurs de la base, avec e₄ représenté en
  pointillés pour rappeler la limite d’une projection plane ;
- direction et longueur du vecteur forgé renouvelées à chaque émission, puis
  image animée selon une nouvelle direction lorsque l’application est active ;
- soixante-huit ateliers répartis en dix-sept cycles pédagogiques de quatre
  ateliers ;
- cinq modules achetables aux niveaux 5, 10, 25, 50 et 100, puis maîtrises
  successives aux niveaux 200, 400, 800… et achats groupés 1, 10, 25 ou Max ;
- résonance, maîtrise et changement de base avec aperçu des pertes, éléments
  conservés et multiplicateur obtenu ;
- neuf principes permanents : émission, production, prix, résonance, anomalies,
  héritage, reconstruction et deux automatismes ;
- gain garanti entre deux changements de base, remise d’entrée après trois
  types d’exercices réussis, réserve et reconstruction groupée dans les ateliers ;
  voir [les règles et simulations du troisième chantier](REEQUILIBRAGE.md) ;
- onze cycles MPSI : construction de l’espace, familles et bases, sous-espaces,
  applications linéaires, endomorphismes, formes et affine, représentations
  matricielles, systèmes et Gauss, changements de bases, déterminants puis
  fondations euclidiennes ;
- six cycles MP placés après ce socle : sous-espaces stables et blocs, éléments
  propres, réduction matricielle, calcul polynomial, matrices orthogonales et
  isométries, puis réduction euclidienne ;
- matrices 2×2 à 5×5 rendues comme de vraies grilles responsives dans les
  énoncés, les réponses et les corrections ;
- notation contextuelle des vecteurs : tuples compacts pour les coordonnées,
  vecteurs-colonnes dès qu’une matrice agit ou que les colonnes d’une
  représentation sont explicitées, y compris pour le résultat d’un produit
  matrice-vecteur ;
- perturbations sur l’image, le noyau, le rang et les trois inconnues du
  théorème du rang ;
- perturbations sur le produit matrice-vecteur, le produit de matrices 2×2, la
  matrice d’une application, l’inversibilité et les déterminants 2×2 ou 3×3
  calculables de tête ;
- progression conforme aux deux années : le socle MPSI précède les matrices
  par blocs et les valeurs propres, débloquées avec la Chambre spectrale MP ;
- déblocage progressif des exercices de réduction : chaque atelier MP ajoute
  sa propre famille au générateur au lieu d’ouvrir tout le chapitre d’un coup ;
- 340 tâches de base (cinq par atelier), 68 défis facultatifs et des
  entraînements transversaux. Dans l’exerciceur, choisir « Approfondissements
  du domaine » ou la tâche « Approfondir » d’un atelier ;
- bilan dans l’Atlas : ouverture des ateliers, réussites et confirmations
  distinctes. Les séances ciblées proposent jusqu’à cinq tâches inédites,
  à revoir ou prêtes à confirmer, globalement ou par cycle. Un clic sur
  une tâche permet aussi de la reprendre seule. Le bilan évolue sans
  récompense économique, consommation d’anomalie ni validation de frontière ;
- parcours mathématique validé quand les 340 tâches sont confirmées. Après
  construction du dernier atelier, une épreuve facultative en trois étapes
  (symétrie, base propre orthonormée, positivité) reste rejouable, y compris
  après un changement de base. Le meilleur score et les défis réussis sont
  enregistrés dans la partie ; l’exerciceur reste indépendant ;
- variantes de diagonalisation et trigonalisation fondées sur les bases
  propres, le corps de base et les formes triangulaires, sans dépendre
  systématiquement du seul polynôme caractéristique ;
- anomalies mathématiques générées sur les vecteurs, les bases et les
  applications linéaires ;
- rappels mathématiques affichés seulement lorsqu’ils apportent une information
  utile à la question ;
- composition typographique des expressions linéaires, sans coefficients 1
  inutiles ni doubles signes ;
- corrections avec méthode, interprétation géométrique et erreur fréquente ;
- navigation par onglets Réseau, Instruments, Anomalies et Atlas, avec barre
  inférieure sur téléphone et tablette en portrait ;
- sauvegarde locale versionnée et gains hors ligne plafonnés à deux heures ;
- [simulations jusqu’au 68ᵉ atelier](REEQUILIBRAGE.md), dont 16 h 09
  pour le profil régulier (graine 42), sans présumer du temps nécessaire
  pour maîtriser les exercices ;
- installation comme application sur Android et iOS, avec icônes dédiées et
  cache hors ligne ;
- huit bruitages synthétisés : émission, construction, amélioration, réussite,
  série de réussites, erreur, nouveau cycle et changement de base. Sons actifs
  à faible volume par défaut, déclenchés uniquement par une action du joueur ;
  aucune musique, production et achats automatiques silencieux ;
- menu « Son » dans le jeu et l’exerciceur : coupure, volume et exemple sonore.
  Préférence locale commune aux deux pages, indépendante des sauvegardes.
  Aucun fichier audio à télécharger ; les bruitages fonctionnent hors ligne.
  Les notes s’arrêtent quand la page est masquée ;
- interface responsive pour ordinateur et téléphone.

## Version GitHub Pages

La commande `pnpm run build:pages` produit la version statique dans `docs/`.
Le site public est servi depuis la branche `main` et le dossier `/docs`.

## Développement local

```bash
pnpm install
pnpm run dev
```

## Vérification

```bash
pnpm run build
node --test tests/*.test.mjs
```
