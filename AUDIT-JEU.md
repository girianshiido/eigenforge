# EIGENFORGE — Audit du jeu et de l’exerciseur

Version locale, économie V2, branche main, base `ec2b791` avec modifications locales déjà présentes dans le rendu et les exercices d’applications linéaires. L’audit porte sur les sources et l’aperçu local de `docs/`, pas sur une version distante. Aucune règle du jeu n’a été modifiée.

## Décision proposée

**Conserver les 17 cycles et corriger d’abord ce qui permet de progresser sans faire d’algèbre.** Les 68 ateliers disposent bien de cinq tâches chacun. Le défaut principal vient de la fabrication des réponses, partagée entre de nombreux exercices. Ajouter des tâches ou augmenter les prix maintenant amplifierait ce défaut. Deuxième priorité indépendante, protéger la progression locale.

| Ordre | Intervention | Effet attendu | Effort relatif |
|---|---|---|---|
| P0 | Refaire les mauvaises réponses, en priorité aux frontières | Ne plus valider un cycle en triant les choix | Élevé, socle commun puis cas particuliers |
| P0 | Lever les ambiguïtés et fiabiliser les corrections | Un énoncé autonome et une seule réponse défendable | Faible pour les exemples, élevé pour la revue des 340 tâches |
| P0 | Sauvegarde de secours et temps d’absence cohérent | Éviter la perte de progression | Moyen |
| P1 | Corriger le tirage, la maîtrise et « Plus tard » | Récompenser le travail sur des compétences variées | Moyen à élevé |
| P1 | Sécuriser le gain annoncé, réduire les rachats | Conserver les changements de base sans corvée | Moyen |
| P1 | Revoir la lisibilité et la navigation au clavier | Rendre la partie confortable sur petit écran et au clavier | Moyen |
| P2 | Compléter les tâches de raisonnement et la fin de partie | Distinguer déblocage, entraînement et maîtrise | Élevé |
| P2 | Rapprocher simulation et jeu, fiabiliser les livraisons | Repérer les régressions avant publication | Moyen |

Les observations ci-dessous distinguent les tirages, les essais d’interface, les déductions à partir du code et les projections du simulateur. Les objectifs proposés ne sont pas des mesures acquises.

## 1. Ce que mesure réellement le QCM

### Expérience sans lire l’énoncé

200 tirages par tâche, soit 68 000 questions d’atelier, à poids égal. Pour quatre nombres, prendre la deuxième plus petite valeur. Pour quatre vecteurs, couples ou matrices d’entiers, additionner les composantes de chaque choix et prendre la deuxième plus petite somme si elle est unique. S’abstenir dans tous les autres cas.

| Type reconnu | Tentatives | Bonnes réponses | Réussite |
|---|---:|---:|---:|
| Nombres seuls | 26 612 | 26 400 | 99,2 % |
| Sommes des composantes | 19 255 | 18 636 | 96,8 % |
| Ensemble de ces tentatives | 45 867 | 45 036 | 98,2 % |
| Tout le corpus d’ateliers, abstentions comptées fausses | 68 000 | 45 036 | 66,2 % |

**223 tâches sur 340** sont réussies 200 fois sur 200 par ces deux règles, dont 132 purement numériques. Au cycle 10, c’est 19 tâches sur 20. Sur les 35 familles transversales testées séparément, la règle numérique seule donne 1 893 succès sur 2 560 tentatives. Ce n’est pas le taux d’un joueur en partie, où la fréquence des exercices dépend de sa progression.

Dans [core.ts](app/workshop-exercises/core.ts#L71), si la solution est n, les trois autres valeurs sont n + 1, n − 1 et n + 2. Pour une matrice de somme S, les mauvaises sommes sont S + 1, S − 1 et S + nombre de cases. Pour un vecteur de taille d, elles valent S + 1, S + 1 et S − d. Mélanger les boutons A à D n’y change rien. Le générateur [transversal](app/question-generator.ts#L3150) réutilise notamment le schéma numérique.

**Conséquence sur les frontières.** Pour entrer au cycle 8, les tâches « colonnes », « image d’un vecteur de base », « image par une matrice » et « matrice sur les polynômes » du premier atelier du cycle 7 sont toutes résolues par la règle des sommes. Trois types suffisent. Les premiers ateliers des cycles 11, 14 et 16 offrent eux aussi au moins trois tâches prévisibles. Les exigences économiques demeurent, mais la validation pédagogique peut être contournée.

### Comment remplacer les distracteurs

- **Dimension, rang, multiplicité.** Partir des erreurs plausibles, par exemple confondre dimension de départ, d’arrivée, rang, nullité et nombre d’équations. Écarter les valeurs impossibles quand elles ne constituent pas le sujet. Si le domaine ne contient que deux valeurs, poser une vraie question à deux choix ou demander une justification.
- **Signature.** Aujourd’hui, pour une signature positive, les valeurs proposées sont 0, 1, 2 et 3. Une seule est même admissible. Demander le couple « nombre d’inversions, signature » ou faire choisir la justification de la parité.
- **Vecteurs et matrices.** Proposer des résultats issus d’un produit dans le mauvais ordre, d’un changement de base inversé, d’une transposition ou d’un oubli de terme. Vérifier les dimensions, l’égalité exacte et les cas où deux méthodes donnent le même résultat. Ne pas modifier toujours la même case.
- **Questions de décision.** 6 600 tirages ont « Oui. » ou « Non. » comme solution. L’aide commune ajoute deux réponses qui ne peuvent jamais gagner. Soit proposer deux réponses et un motif, soit générer de vrais cas où les données ne suffisent pas.
- **Variation de format.** Proposer une saisie numérique courte avec pavé adapté, une coordonnée manquante ou une étape de Gauss à sélectionner. Garder le QCM pour les raisonnements qui mettent des hypothèses en concurrence.

**Test d’acceptation.** Mesurer avant publication la position triée, les sommes, les signes, la longueur et la fréquence des réponses. Sur un lot équilibré de QCM à quatre valeurs comparables, viser au plus 35 % pour une même règle aveugle et examiner chaque tâche dépassant durablement 50 %. Isoler les cas à domaine contraint. Une distribution équilibrée ne remplace jamais une vérification mathématique.

### Variété réelle

36 tâches ne donnent que cinq couples énoncé–données distincts au plus sur 200 tirages, dont quatre totalement fixes. Pour 31 tâches, le texte de la bonne réponse est constant, dont 25 sans espacement spécifique par clé de rappel. Ces groupes se recouvrent. Une identité de cours constante n’est pas une erreur. La reconnaître dix fois ne valide pas dix compétences.

Le rang d’une famille toujours colinéaire, les deux tests de similitude toujours négatifs et le vecteur propre toujours égal à e₁ méritent une refonte avant d’ajouter une sixième tâche. Garder la définition de l’adjoint, mais la faire suivre d’une application en base non orthonormée. En partie, afficher le thème avant réponse et l’intitulé détaillé après, car « Exclure la similitude par la trace » donne déjà la méthode et la conclusion. Dans l’exerciseur, conserver le choix explicite de la tâche.

## 2. Énoncés et corrections à reprendre

| Repère | Problème constaté | Modification conseillée |
|---|---|---|
| [Bases](app/workshop-exercises/foundations.ts#L51) | « a = 3 » est inutile et la correction dit « le premier couple » alors que la réponse a été observée en C. | Supprimer le paramètre déjà substitué. Citer le couple et calculer son déterminant, ici égal à 1. |
| [Extraction](app/workshop-exercises/foundations.ts#L40) | (u,u) et (v,v) ne sont pas des extractions de (u,v,w) à indices distincts. (v,w) conviendrait aussi mais n’est pas proposé. | Donner quatre vecteurs, proposer uniquement de vraies extractions et vérifier leur rang. |
| [Double orthogonal](app/workshop-exercises/euclidean.ts#L25) | En dimension 3, le patron « 1, a, 0, …, 0 » affiche déjà quatre coordonnées. La réponse est toujours 1. | Construire exactement n composantes et varier la dimension de F. |
| [Cycles](app/workshop-exercises/matrices.ts#L101) | Le cycle de longueur deux peut apparaître sous la forme « (1 2 … 2) ». Le tri par comparateur aléatoire ne mélange pas uniformément les permutations. | Énumérer les entrées des petits cycles et utiliser un mélange de Fisher–Yates. |
| [Multiplicité](app/workshop-exercises/reduction.ts#L58) | Le spectre n’indique pas le corps et la trace n’est pas toujours la somme des seules valeurs propres réelles avec leurs multiplicités. | Préciser que le polynôme caractéristique est scindé sur ℝ ou donner le spectre complexe complet. |
| [Spectre polynomial](app/workshop-exercises/reduction.ts#L35) | Même ambiguïté pour le spectre de A² + cI. | Travailler sur ℂ ou supposer le polynôme caractéristique scindé. |
| [Noyau et image](app/workshop-exercises/maps.ts#L19) | Les coordonnées sont désormais explicites dans l’énoncé local. La correction peut encore dire « Les 1 premières coordonnées » ou « Les 1 premiers vecteurs ». | Accorder au singulier, y compris « la seule autre coordonnée ». |
| [Applications](app/workshop-exercises/maps.ts#L26), [coordonnées](app/workshop-exercises/matrices.ts#L84), [espaces propres](app/workshop-exercises/reduction.ts#L43) | Des lettres a, b ou k apparaissent dans le corrigé alors que l’énoncé a déjà substitué des entiers. | Afficher d’abord le calcul numérique correspondant au tirage, puis la règle générale en définissant les lettres. |
| [Cofacteurs](app/workshop-exercises/matrices.ts#L119), [polynômes](app/workshop-exercises/reduction.ts#L90) | « Augmente » est trompeur pour une variation négative. « Annulatice » est une coquille. | Écrire « varie de » et « relation annulatrice ». |

**Contre-exemples à garder en tests.** En dimension 4, la matrice diagonale de diagonale (1, 1, 2, 2) et la matrice diagonale par blocs de blocs 1, 2 et B = [[3/2, −1], [1, 3/2]] ont même spectre réel {1, 2} et même trace 6. La multiplicité de 1 vaut respectivement 2 et 1. Pour le second problème, ajouter à diag(1, 2) un bloc de rotation d’un quart de tour ne change pas le spectre réel, mais fait apparaître c − 1 dans celui de A² + cI.

### Corrigés et couverture du programme

Les [340 tâches](app/workshop-exercises/index.ts#L44) renvoient toutes des rubriques de géométrie et de piège vides. Les compléter seulement si elles expliquent quelque chose. Pour chaque erreur fréquente, viser une ligne de calcul, une explication liée au choix et une prochaine tentative avec d’autres données. Expliquer par exemple pourquoi un vecteur directeur et son opposé engendrent la même droite. Un corrigé générique ne doit pas introduire des objets absents de l’énoncé.

La couverture thématique est large, mais le nombre d’ateliers ne suffit pas à établir une couverture intégrale. Repères consultés dans les programmes officiels de [MPSI](https://www.education.gouv.fr/sites/default/files/document/BOSPE1_MENJS_1378829.pdf-293097.pdf#page=232) et de [MP](https://www.enseignementsup-recherche.gouv.fr/sites/default/files/imported_files/documents/BO_31_MENJS_1417446.pdf#page=22). Il manque notamment une tâche dédiée clairement identifiable pour chacun des objectifs suivants.

- **Calcul par blocs.** Choisir une transvection par blocs qui annule un bloc sans supposer la commutation des matrices. Tester les dimensions rectangulaires.
- **Restriction à un sous-espace stable.** Déduire la divisibilité du polynôme caractéristique de l’endomorphisme induit, puis distinguer ce que la réciproque ne garantit pas.
- **Polynôme minimal et restriction.** Utiliser la divisibilité du minimal de l’induit pour justifier la diagonalisabilité de la restriction. Donner un contre-exemple à la réciproque avec une droite propre d’un bloc non diagonalisable.

Pour un approfondissement MP*, ajouter des problèmes courts mêlant plusieurs notions, des espaces de fonctions, le choix d’un contre-exemple et la critique d’une preuve. Construire une table « capacité officielle → tâche → niveau de raisonnement → test ». Ce relevé d’écarts n’est pas une certification ligne à ligne du programme.

## 3. Tirage, apprentissage et fin de partie

**La maîtrise mesure un cumul.** Dans [economy-state.ts](app/economy-state.ts#L121), une réussite rapporte 6 points au secteur, une erreur n’en retire pas. Dix-sept réussites sur un même type suffisent à atteindre 100, sans vérifier les autres notions. Conserver cette jauge comme expérience économique. Construire séparément un suivi par tâche avec les états « inédit », « à revoir », « réussi » et « confirmé sur une variante différée ». Une erreur doit proposer une révision, pas retirer de production.

**Les égalités favorisent les vecteurs.** Hors frontière, [le tirage](app/page.tsx#L328) privilégie à 55 % le premier secteur le moins avancé. Une fois les quatre à 100, le premier est toujours Vecteurs. Avec 103 familles accessibles, la probabilité théorique de Vecteurs est 55 % + 45 % × 13/103, soit 60,7 %. Les quatre derniers ateliers réunis ne reçoivent que 1,75 %. Tirer uniformément entre ex æquo et réserver une part aux tâches inédites. Point de départ à tester, 50 % sur le cycle étudié, 30 % sur les erreurs à revoir et 20 % sur les acquis anciens. Redistribuer les catégories vides.

**« Plus tard » permet de remplacer gratuitement une question.** Reproduit sur mobile simulé avec une seule anomalie. La combinaison u − 3v est remplacée par une question sur Vect(u), sans dépense ni rupture de série. Conserver la question en attente après fermeture et rechargement. Proposer séparément « Passer » sans perte de point, avec remise en révision et sans validation. En entraînement libre, conserver le renouvellement à volonté.

**Frontières 4, 8, 12, 15 et 17.** Les trois clés distinctes peuvent provenir du seul premier atelier du cycle précédent. Une tâche déjà validée peut être reproposée. Afficher trois objectifs explicites, tirer les types manquants d’abord et réserver le troisième à une application d’un second atelier dès qu’il est construit. Ne jamais bloquer sur un contenu encore inaccessible. Conserver les validations après changement de base et proposer une remédiation sans chronomètre.

**Fin de partie.** Construire le 68ᵉ atelier n’impose aucune question du cycle 17. La [mission suivante](app/page.tsx#L442) propose encore un changement de base. Distinguer « réseau achevé » et « parcours mathématique validé ». Offrir un bilan par cycle et une épreuve finale facultative en trois étapes, par exemple établir la symétrie d’une matrice, choisir une base orthonormée propre puis conclure sur la positivité. Garder la partie jouable et la reprise ciblée après le bilan.

## 4. Économie et rythme de jeu

### Comparaisons contrôlées

Simulateur [V2](scripts/simulate-candidate-economy.mjs#L300), graine 42, probabilité de réussite 70 %, une réponse toutes les 75 secondes, une émission manuelle toutes les quatre secondes, délai minimal d’action d’achat d’une seconde, achats optimisés, un changement de base par frontière économique. Arrêt à la première unité du 68ᵉ atelier, sauf scénario de collection. Chaque ligne modifie le réglage indiqué.

| Variante | Durée simulée | Lecture |
|---|---:|---|
| Référence | 13 h 34 | 651 réponses dont 447 justes, 91 boosts, 16 changements, 68 invariants gagnés, 67 dépensés |
| Deux autres graines, 7 et 2026 | 13 h 30 et 13 h 22 | Peu de variation dans ces essais |
| 25 % de réussite | 16 h 31 | Un taux comparable au hasard suffit pour finir à cadence soutenue |
| 95 % de réussite | 11 h 56 | Gain d’environ 4 h 35 par rapport à 25 % |
| Une réponse toutes les 3 min | 15 h 45 | Évaluer le temps de raisonnement sur les tâches MP |
| Délai d’achat de 8 s | 17 h 16 | 5 412 décisions d’achat manuelles |
| Délai d’achat de 30 s | 27 h 37 | 3 096 décisions manuelles |
| Sans automatisation | 13 h 36 | 8 751 achats manuels au lieu de 7 218, effet surtout sur le confort |
| Aucun changement de base | 66 h 29 | Les changements sont pratiquement structurants |
| Quatre changements au maximum | 31 h 42 | Expliquer leur intérêt dès le premier |
| Aucune réponse, sans redémarrage, cadence manuelle réduite | Bloqué après 12 ateliers | Première frontière pédagogique effective |
| 1 h de jeu puis 11 h d’absence | 120 h 42 écoulées | Environ 10 h 42 actives, modèle à confirmer sur téléphone |

La référence compte aussi 1 943 achats automatiques. Les 7 218 décisions manuelles représentent environ neuf par minute, pas nécessairement neuf pressions si les achats sont groupés. **Le délai des achats pèse plus que la justesse des réponses dans ces scénarios.** Ce n’est pas une durée prédite pour un élève. Le simulateur ne lit pas les énoncés. Il simplifie le choix du secteur et des tâches, la gestion des anomalies et la stratégie d’achat. Une probabilité de 25 % n’est pas un test de réponses aléatoires dans l’interface.

### Rythme des cycles

Minutes simulées en scénario de référence. « Entrée » mesure le délai entre le dernier atelier précédent et le premier du cycle. « Suite » mesure celui du premier au quatrième atelier. Une étoile signale une validation pédagogique. La dernière colonne indique le nombre de tâches sur vingt réussies à 100 % par les deux raccourcis du §1.

| Cycle | Entrée | Suite | Tâches prévisibles |
|---|---:|---:|---:|
| 1 | — | 18,4 | 16 |
| 2 | 15,5 | 29,4 | 12 |
| 3 | 13,0 | 27,2 | 11 |
| 4 ★ | 22,4 | 18,3 | 12 |
| 5 | 12,1 | 21,1 | 14 |
| 6 | 9,1 | 26,8 | 10 |
| 7 | 13,0 | 30,5 | 14 |
| 8 ★ | 24,9 | 31,1 | 17 |
| 9 | 17,0 | 36,6 | 18 |
| 10 | 20,2 | 40,5 | 19 |
| 11 | 19,9 | 44,0 | 9 |
| 12 ★ | 32,6 | 29,7 | 15 |
| 13 | 19,8 | 39,0 | 10 |
| 14 | 17,7 | 41,7 | 14 |
| 15 ★ | 31,3 | 24,1 | 7 |
| 16 | 17,9 | 28,1 | 11 |
| 17 ★ | 19,7 | 19,8 | 14 |

Les entrées des cycles 4, 8, 12 et 15 ressortent. La dernière frontière, à 19,7 minutes, se démarque peu. La suite des cycles 9 à 11 et 13 à 14 s’étire jusqu’à 44 minutes. Avant d’augmenter une barrière, mesurer séparément l’attente sans action utile et les minutes de résolution. Proposer dans les cycles longs un objectif intermédiaire, par exemple économiser pour le prochain atelier, résoudre une variante inédite ou lancer une reconstruction groupée.

### Changements de base et principes permanents

- [Calcul du gain](app/game-economy.ts#L55). Avec 26 millions produits dans la partie, huit ateliers déjà construits et aucun changement antérieur, le cycle 2 annonce +3 au plafond. Acheter le premier atelier du cycle 3 change la référence de 260 000 à 20,8 millions. À production cumulée identique, la prévision tombe à +1. Les invariants déjà acquis ne diminuent pas. Conserver le maximum annoncé depuis le dernier changement, remis à zéro uniquement lors de la confirmation, puis resimuler les gains. À défaut, prévenir avant l’achat.
- [Coûts](app/game-economy.ts#L10). Les neuf principes totalisent 245 invariants. Homogénéité 31, Somme directe 48, Réduction de Gauss 40, Résonance spectrale 22, Image fidèle 30, Base héritée 10, Reconstruction rapide 24, Modules automatiques 22 et Anciens ateliers automatiques 18. Le parcours de référence ne dépense que 67 points. Une stratégie de collection à plusieurs changements par frontière peut pourtant financer tout le catalogue en environ 13 h 22 dans le scénario dédié. Rejouer ces deux profils avant toute hausse générale.
- Le plafond actuel est le numéro du cycle le plus avancé + 1, non le nombre d’invariants déjà gagnés + 1. Au cycle 3, le plafond est donc 4. Les seuils doublent en cas de répétition à la même frontière. Expliquer ces deux règles sur la prévisualisation avec « maintenant », « au palier suivant » et « durée de récupération estimée ».
- [Automatisation](app/economy-state.ts#L148). Les deux principes d’achat automatique existent déjà. Priorité à un bouton de reconstruction des ateliers connus, à une réserve réglable pour l’atelier visé et à un historique des derniers achats. Préciser le coût total avant validation. Évaluer les bénéfices indirects, pas seulement la hausse immédiate de production.
- **Récompenser le raisonnement.** Le bonus actuel double la production durant 60 secondes après trois succès consécutifs. Conserver ce moment fort. Tester un deuxième moyen de progression non chronométré, par exemple trois tâches inédites réussies dans le cycle pour réduire une fois le coût d’entrée suivant. Éviter de lier le gain au temps de réponse et borner le bonus pour ne pas recréer une explosion.

## 5. Confort de jeu et accessibilité

Essais sur aperçu local isolé, écran 1 280 × 720 et petits écrans simulés de 375 × 667 et 320 × 568. Premier seuil de 15 coordonnées atteint, anomalie ouverte, réponse correcte récompensée de 24 coordonnées, premier achat et production de 0,5 par seconde retrouvée après rechargement. Les compteurs et les ateliers restent accessibles sans débordement horizontal de la page dans le cas testé à 320 px.

| Observation | Action et critère de recette |
|---|---|
| Objectif initial sous la ligne de flottaison, même sur l’écran de bureau testé | Afficher près de la forge l’action suivante et le montant restant. Un nouveau joueur doit voir sans défiler comment atteindre sa première anomalie. |
| Sur petit écran, certains onglets sont à 8 px et les commandes de quantité à environ 9 px dans une hauteur de 31 px | Viser 14 px pour les commandes clés et 44 px de zone tactile. Préférer deux lignes à des caractères minuscules. Ajouter une taille de texte « confort » et conserver les thèmes. |
| Les protections contre les gestes de zoom sont globales | Limiter la prévention du double appui à la forge et aux achats rapides. Autoriser le grossissement volontaire dans les énoncés et corrections. Tester le pincement et le trackpad séparément. |
| Au changement d’onglet, le titre peut rester hors champ. Le symbole Δ de l’Atlas peut s’ovaliser | Recentrer la vue sur le titre du panneau choisi, conserver la position propre à chaque onglet et empêcher la compression de l’icône. |
| Après correction, « Revenir au réseau » laisse sur Anomalies | Revenir effectivement à la forge ou renommer le bouton « Retour aux anomalies ». Rendre visible l’accès à l’explication même si elle est sous le premier écran. |
| À l’ouverture d’une question, le focus reste à l’arrière. Maj + Tab a rejoint « Stabiliser » derrière la fenêtre | Placer le focus sur le titre, rendre le fond inerte, contenir Tab et Maj + Tab, gérer Échap et rendre le focus au déclencheur. Répéter pour achat, changement et effacement. |
| Des éléments décoratifs transparents restent exposés dans l’arbre d’accessibilité | Masquer les décorations aux lecteurs d’écran et annoncer les corrections et déblocages, pas le compteur quatre fois par seconde. |
| L’exerciseur indique « Synchronisé » alors que la session est locale | Dire « Session locale ». Proposer de refaire les erreurs, de conserver un filtre et de copier une référence courte de question reproductible sans charger la partie. |

**Mathématiques.** Garder chaque expression d’un seul tenant et autoriser la coupure entre deux expressions indépendantes. Pour une expression plus large que l’écran, proposer un affichage agrandi ou un défilement local visible. Tester les indices descendants x₃ et N d’indice −3, les exposants, l’adjoint, l’orthogonal, les bases, les fractions devant une matrice, les vecteurs longs et une matrice 5 × 5. Vérifier également l’absence de « ? » orphelin et de virgule décrochée. Le contrôle automatique du balisage ne garantit pas que les glyphes sont visibles. Refaire ces captures sur Safari réel en clair et en sombre, avec texte agrandi. Ne pas considérer les défauts historiques de la conversation comme tous encore présents.

## 6. Fiabilité des parties et de la distribution

| Risque relevé par lecture du code | Scénario de test et protection proposée |
|---|---|
| [Chargement et sauvegarde](app/page.tsx#L188). Une version courante illisible prime sur l’ancienne valide. [La restauration](app/save-state.ts#L180) revient à zéro, puis l’enregistrement périodique peut remplacer les données. | Injecter une copie de test tronquée avec une ancienne version valide. Valider chaque version avant de choisir, garder deux générations, bloquer l’écrasement en cas d’échec et proposer la récupération. |
| Lecture du stockage non protégée et échec d’écriture silencieux | Tester accès refusé et quota épuisé. Afficher « Partie non enregistrée », date du dernier succès, export et import contrôlé avec aperçu. |
| Deux onglets écrivent la même clé toutes les 2,5 s et à la fermeture | Simuler achats concurrents et réinitialisation. Un seul onglet doit écrire. Un onglet ancien ne doit ni écraser une partie récente ni ressusciter une partie effacée. |
| [Temps écoulé](app/page.tsx#L192). Au chargement, l’absence est plafonnée à deux heures. En mémoire, chaque mise à jour est plafonnée à une seconde. | Si l’onglet est gelé dix minutes sans mise à jour, la première reprise ne crédite au plus qu’une seconde, contre dix minutes après réouverture depuis le même instant. Unifier le calcul, mémoriser le dernier instant crédité, traiter la reprise une seule fois. Tester 10 min, 2 h et 12 h, avec et sans bonus actif. |
| Série et bonus remis à zéro à la restauration | Décider et annoncer la règle. Conserver la série en cas de fermeture involontaire et, si souhaité, le temps restant réel sans prolonger le bonus. |
| [Cache hors ligne](scripts/finalize-pages.mjs#L51). Une navigation en erreur HTTP peut remplacer une page valide. Une requête de mise à jour peut échouer sans gestion alors que la ressource est en cache. | Ne mémoriser que les succès, attendre les écritures et intercepter les échecs. Tester les deux entrées du jeu après installation, serveur réellement arrêté, puis le passage à une nouvelle version sans perte de partie. |

Ces scénarios de défaillance n’ont pas été provoqués sur les données du joueur. Le rechargement simple a réussi. Le comportement d’un iPhone suspendu, l’usage simultané de deux appareils et la mise à jour hors ligne restent à vérifier.

## 7. Qualité technique et plan de livraison

- **101 tests réussis** dans la copie locale, sur les ressources déjà présentes. Pas de compilation propre ni de déploiement pendant cet audit. Les 75 000 générations ont toutes donné quatre textes distincts et une seule réponse marquée juste. Cela ne démontre ni l’unicité mathématique ni la qualité des raisons données.
- **Vérifications statiques à rétablir.** Le contrôle TypeScript signale trois erreurs de types Cloudflare dans `db/index.ts` et `worker/index.ts` (module workers, Fetcher, D1Database). Isoler les configurations du jeu statique et du worker ou fournir les types manquants. ESLint sur app, tests et scripts signale trois erreurs, deux variables nommées `module` dans `app/game-balance.ts` et `tests/economy.test.mjs`, une mise à jour d’état dans un effet de `app/theme-toggle.tsx`, et un avertissement de variable inutilisée dans `app/question-generator.ts`. Ces diagnostics ne prouvent pas une panne du site.
- **Tests mathématiques indépendants.** 54 tâches sur 340 exposent des données de recalcul via le champ `audit` dans l’échantillon. Les autres peuvent avoir des tests dédiés. Étendre les vérifications par propriétés, notamment colinéarité pour les droites, même noyau pour les équations, égalité des polynômes après développement, domaines admissibles et unicité parmi les quatre propositions.
- **Performances à mesurer.** [La vue des ateliers](app/page.tsx#L901) parcourt les cycles et recalcule des prix alors que le jeu se met à jour quatre fois par seconde. Mesurer le coût sur une partie avancée avant d’optimiser. Rendre uniquement le panneau utile, mémoriser les coûts invariants entre deux achats et limiter les animations en arrière-plan si les mesures le justifient.
- **Entretien.** Garder une seule bibliothèque de formatage et de fabrication des propositions pour les deux catalogues. Ajouter une graine réellement rejouable, car l’identifiant actuel contient une heure et un nombre aléatoire sans les données de génération. Vérifier la concordance du simulateur et du jeu sur les mêmes suites d’achats et de réponses. Étiqueter les anciens rapports V1 comme historiques.

### Ordre de réalisation et critères de sortie

1. **Fiabilité pédagogique et sauvegardes.** Corriger les cas du §2, reconstruire les distracteurs communs et sécuriser les sauvegardes. Rejouer les tests aveugles, les contre-exemples et les restaurations sur copies.
2. **Progression et ergonomie.** Corriger le tirage et la reprise de question, séparer expérience et maîtrise, traiter le clavier et le petit écran. Tester un élève lent mais précis, un débutant et une partie avancée. Aucune frontière ne doit demander une tâche inaccessible.
3. **Rééquilibrage.** Comparer le simulateur au jeu, puis essayer séparément le gain garanti, la reconstruction et les bonus. Mesurer le temps sans décision, les rachats, les notions effectivement rencontrées et le gain par redémarrage. Vérifier les scénarios sans réponse, au hasard, régulier et collectionneur.
4. **Approfondissement.** Introduire les variantes de l’annexe par cycle, un bilan final et des séances de révision ciblées. Ne pas confondre « 68 ateliers ouverts » et « 340 tâches réussies ».

## Annexe A — Les 68 ateliers

« Tri » compte les tâches réussies 200 fois sur 200 sans énoncé par les deux règles du §1. V suivi d’un nombre indique au plus cinq énoncés avec données distincts dans le lot. C indique une bonne réponse textuelle constante. Les codes peuvent se cumuler. Un tiret ne certifie pas la diversité conceptuelle. La dernière colonne est une proposition de travail, pas une liste de défauts avérés.

| Cycle | Atelier | Tri | Points de vigilance | Variante ou contrôle conseillé |
|---|---|---:|---|---|
| 1 | Générateur axial | 4/5 | — | Trouver le coefficient manquant dans une combinaison sur un axe, avec signes et fractions. |
| 1 | Déployeur planaire | 5/5 | — | Décomposer sur deux directions obliques et non orthogonales. |
| 1 | Forge spatiale | 3/5 | `missing-direction` V1 | Compléter deux vecteurs non canoniques en une base, en changeant le plan engendré. |
| 1 | Extension dimensionnelle | 4/5 | `canonical-dimension` V5, `too-many-vectors` V5C, `polynomial-dimension` V5 | Alterner coordonnées imposées et relations dépendantes. |
| 2 | Assembleur de familles | 2/5 | `extract-pair` C | Sélectionner de vraies extractions parmi quatre vecteurs. |
| 2 | Testeur de liberté | 2/5 | `zero-vector` C, `polynomial-family` C | Varier le degré et les coefficients pour obtenir des familles polynomiales libres ou liées. |
| 2 | Extracteur de bases | 4/5 | — | Retirer le paramètre inutile, faire varier les deux colonnes et justifier par le déterminant. |
| 2 | Compresseur de rang | 4/5 | `rank-axis` C, `rank-extraction` V5 | Ajouter un vecteur intérieur ou extérieur à un espace de rang variable. |
| 3 | Générateur de sous-espaces | 1/5 | `homogeneous` C, `union` C | Opposer réunions emboîtées et non emboîtées. |
| 3 | Chambre d’intersection | 3/5 | `intersection-equations` V4 | Alterner plans égaux et distincts, distinguer dimension et équation. |
| 3 | Séparateur de somme directe | 3/5 | — | Construire plusieurs supplémentaires non orthogonaux. |
| 3 | Balance de Grassmann | 4/5 | `lower-bound` V5 | Détecter des dimensions impossibles et justifier la borne. |
| 4 | Transformateur linéaire | 4/5 | `recognize-linear` C | Demander une preuve de non-linéarité par un contre-exemple. |
| 4 | Chambre du noyau | 1/5 | `injectivity` V4, `polynomial-kernel` V5C | Varier la dérivation et la multiplication par X en précisant le codomaine. |
| 4 | Forge de l’image | 2/5 | — | Calculer une image dont les générateurs sont non canoniques et liés. |
| 4 | Balance du rang | 5/5 | `injective-rank` V5 | Distinguer ce que le rang impose de ce qu’il permet seulement. |
| 5 | Moteur de composition | 4/5 | `rank-injective-post` V5 | Comparer les deux ordres de composition, parfois égaux. |
| 5 | Porte d’isomorphisme | 4/5 | `polynomial-space` V5 | Construire l’isomorphisme plutôt que comparer seulement les dimensions. |
| 5 | Chambre projective | 3/5 | `idempotence` V1C | Retrouver une projection oblique à partir du noyau et de l’image. |
| 5 | Réacteur de symétrie | 3/5 | `fixed-space` C | Passer d’une symétrie à ses deux espaces propres. |
| 6 | Capteur de formes linéaires | 3/5 | — | Retrouver une forme à partir de valeurs sur une base oblique. |
| 6 | Découpeur d’hyperplans | 2/5 | — | Repérer les équations proportionnelles et le cas de la forme nulle. |
| 6 | Tisseur d’équations | 3/5 | `redundant-equation` C | Mélanger contraintes redondantes, indépendantes et incompatibles. |
| 6 | Translateur affine | 2/5 | — | Distinguer direction vectorielle et position d’un sous-espace affine. |
| 7 | Encodeur matriciel | 4/5 | — | Déduire une matrice des images d’une base non canonique. |
| 7 | Composeur matriciel | 4/5 | `format` V3 | Faire varier les formats et l’existence des deux produits AB et BA. |
| 7 | Relais canonique | 4/5 | — | Distinguer antécédent unique, absent et non unique. |
| 7 | Scanner matriciel | 2/5 | `nullity` C | Vérifier l’appartenance à l’image par résolution ou contrainte. |
| 8 | Résolveur de systèmes | 4/5 | — | Choisir la prochaine opération de Gauss utile et la justifier. |
| 8 | Inverseur de Gauss | 5/5 | — | Reconstruire une ligne de l’inverse par résolution. |
| 8 | Réducteur de rang | 5/5 | `pivots` C, `transpose-rank` V5 | Présenter des matrices de même taille mais de nombres de pivots différents. |
| 8 | Classifieur d’équivalence | 3/5 | `canonical-form` V3, `rank-invariance` V4, `equivalence-not-similarity` V3C | Distinguer matrices équivalentes, semblables et ni l’une ni l’autre. |
| 9 | Forge de passage | 5/5 | — | Expliciter le sens du passage et tester par l’image d’un vecteur. |
| 9 | Transporteur de coordonnées | 5/5 | — | Mêler coordonnées de polynômes et de vecteurs, avec deux bases non canoniques. |
| 9 | Chambre de similitude | 3/5 | `trace-obstruction` C, `same-invariants` C | Alterner conjugaison effective et obstruction malgré trace et déterminant égaux. |
| 9 | Observatoire de la trace | 5/5 | `commutator-trace` C | Comparer la trace de AB et BA pour des matrices rectangulaires compatibles. |
| 10 | Signatureur de permutations | 5/5 | `composition` V4 | Proposer parité et nombre d’inversions, jamais des signatures impossibles. |
| 10 | Forge déterminantale | 5/5 | — | Combiner multiplication d’une ligne et de la matrice entière. |
| 10 | Développeur de cofacteurs | 5/5 | — | Choisir une ligne de développement et traiter les variations négatives. |
| 10 | Atelier de Vandermonde | 4/5 | — | Varier les nœuds, leur ordre et la présence de répétitions. |
| 11 | Accordeur scalaire | 3/5 | `norm` V4, `angle` V4 | Sortir du triplet 3–4–5 et proposer des produits scalaires pondérés. |
| 11 | Orthogonalisateur de Schmidt | 1/5 | `normalize` V4, `complete-oriented` V4 | Orthogonaliser deux vecteurs obliques et normaliser le résultat. |
| 11 | Chambre orthogonale | 4/5 | `double-orthogonal` C | Varier la dimension de F et afficher exactement n composantes. |
| 11 | Projecteur métrique | 1/5 | — | Opposer projection orthogonale et oblique de même image. |
| 12 | Assembleur de sommes finies | 4/5 | `pairwise-warning` C | Construire trois droites deux à deux distinctes dont la somme n’est pas directe. |
| 12 | Chambre stable | 2/5 | `stable-kernel` V4, `stable-sum` C | Comparer polynôme caractéristique et minimal avec ceux d’une restriction. |
| 12 | Coupleur de commutation | 4/5 | `parameter` C, `commutant-dimension` V3, `eigenspace-stability` C | Exploiter la stabilité d’un noyau sans supposer la réciproque. |
| 12 | Moteur matriciel par blocs | 5/5 | — | Utiliser une transvection par blocs avec formats non carrés compatibles. |
| 13 | Chambre spectrale | 1/5 | — | Préciser le corps et faire fusionner des valeurs propres par un polynôme. |
| 13 | Extracteur propre | 3/5 | `eigenvector` C, `intersection` C | Changer les directions propres et exclure explicitement le vecteur nul. |
| 13 | Traceur caractéristique | 2/5 | — | Retrouver un coefficient par la trace ou le déterminant sur un ordre trois non triangulaire. |
| 13 | Jauge de multiplicité | 4/5 | — | Ajouter le cas où le spectre réel seul ne détermine pas les multiplicités. |
| 14 | Diagonaliseur | 3/5 | — | Faire construire une base propre avant de demander une puissance. |
| 14 | Trigonaliseur | 3/5 | `field` V4C, `nilpotent-triangular` C | Comparer la trigonalisation sur ℝ et sur ℂ pour la même matrice. |
| 14 | Chambre nilpotente | 4/5 | `minimal-polynomial` V4 | Retrouver les dimensions des noyaux successifs à partir de plusieurs blocs. |
| 14 | Balance spectrale | 4/5 | — | Déterminer les traces de puissances avec des valeurs propres multiples. |
| 15 | Évaluateur polynomial | 3/5 | `algebra-dimension` V5 | Distinguer polynôme annulateur et polynôme minimal de même ensemble de racines. |
| 15 | Extracteur minimal | 0/5 | — | Utiliser les minimaux de deux restrictions en somme directe. |
| 15 | Forge de Cayley-Hamilton | 0/5 | — | Partir de la matrice seule ou du polynôme seul et demander une identité réarrangée. |
| 15 | Décomposeur caractéristique | 4/5 | — | Comparer deux décompositions ayant le même polynôme caractéristique. |
| 16 | Porte orthogonale | 3/5 | `inverse` V2, `complete-column` V4 | Compléter une matrice orthogonale en imposant son orientation. |
| 16 | Forge d’isométries | 3/5 | `real-eigenvalue` C | Relier préservation des distances et produit scalaire en précisant la linéarité. |
| 16 | Moteur de rotations planes | 2/5 | `reflection-axis` V2, `rotation-matrix` V3 | Reconstruire une réflexion d’axe oblique à partir d’un vecteur directeur. |
| 16 | Réducteur d’isométries | 3/5 | `trace-angle` V3, `real-diagonalization` V3 | Retrouver l’axe et l’angle à partir de blocs et de l’orientation. |
| 17 | Chambre adjointe | 4/5 | `definition` V1C | Calculer un adjoint dans une base de Gram non diagonale. |
| 17 | Symétriseur spectral | 4/5 | `orthogonal-eigenvectors` C | Varier les multiplicités et demander si deux vecteurs propres sont forcément orthogonaux. |
| 17 | Diagonaliseur orthogonal | 4/5 | `spectral-theorem` V1C | Exploiter une diagonalisation orthogonale pour optimiser une forme quadratique. |
| 17 | Analyseur de positivité | 2/5 | — | Classer des matrices non diagonales en incluant la frontière semi-définie. |

## Annexe B — Reproduire les mesures

- Depuis la racine du projet, avec Node récent acceptant les imports TypeScript, lancer `node --test --test-reporter=dot tests/*.test.mjs`, puis `node scripts/simulate-candidate-economy.mjs --version=v2`. Pour les variantes contrôlées, reprendre les réglages de référence dans `simulateCandidateEconomy` avec `economy: REVISED_ECONOMY` et modifier séparément `success`, `questionInterval` ou `actionDelay`.
- Les scénarios prédéfinis « passive » et « four-resets » imposent respectivement un jeu sans redémarrage à faible cadence et des changements aux cycles 4, 8, 12 et 16. Le scénario de collection vise la totalité des principes en plus du dernier atelier. Ne pas comparer ces profils comme si un seul paramètre changeait.
- Pour les tirages, utiliser le catalogue local dans son ordre d’export, puis les familles transversales. Comparer les textes renvoyés après normalisation du jeu, sans tenir compte de l’identifiant ni de l’ordre des réponses. L’extrait suivant peut être lancé comme module Node depuis le projet. Il ne consulte pas de sauvegarde.

```js
import { WORKSHOP_EXERCISE_FAMILIES as W, LEGACY_EXERCISE_FAMILIES as L } from "./app/question-generator.ts"
let seed = 123456
Math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296)
for (const group of [W, L]) {
  const stats = []
  for (const f of group) for (const t of f.tasks ?? [{ id: f.id }]) {
    const forms = new Set(), keys = new Set()
    let numbers = 0, hits = 0, sums = 0, wins = 0
    for (let i = 0; i < 200; i++) {
      const q = f.generateTask ? f.generateTask(t.id) : f.generate(2 + i % 2)
      const choices = q.choices.map(c => c.text)
      if (new Set(choices).size !== 4 || q.choices.filter(c => c.correct).length !== 1)
        throw Error(q.id)
      const j = q.choices.findIndex(c => c.correct)
      forms.add(q.prompt + " / " + q.formula)
      keys.add(choices[j])
      const n = choices.map(x => Number(x.replace("−", "-")))
      if (n.every(Number.isFinite)) {
        numbers++
        if (n[j] === [...n].sort((a,b) => a-b)[1]) hits++
      }
      if (choices.every(x => /^(?:⟦[-−0-9,; ]+⟧|⟪[-−0-9,; ]+⟫|\([-−0-9; ]+\))$/.test(x))) {
        const s = choices.map(x => x.slice(1,-1).replaceAll("−","-").split(/[,;]/)
          .reduce((a,b) => a + Number(b), 0))
        const sorted = [...s].sort((a,b) => a-b)
        if (sorted[0] < sorted[1] && sorted[1] < sorted[2]) {
          sums++
          if (s[j] === sorted[1]) wins++
        }
      }
    }
    stats.push({ atelier:f.label, id:t.id, forms:forms.size, keys:keys.size, numbers,hits,sums,wins })
  }
  console.table(stats)
  console.log(["numbers","hits","sums","wins"].map(k => stats.reduce((s,t) => s+t[k],0)),
    stats.filter(t => t.hits+t.wins === 200).length)
}
```

Les résultats de génération peuvent évoluer avec le code et l’algorithme de tri du moteur JavaScript. Le protocole est conçu pour être rejoué avant et après correction. Les ratios de ce rapport décrivent le lot observé, pas toutes les possibilités du générateur.
