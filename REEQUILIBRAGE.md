# EIGENFORGE — Économie et rythme après le troisième chantier

## Règles jouables

- Les invariants annoncés ne diminuent plus à l’entrée d’un cycle. C’est un minimum garanti, pas un cumul : avec 26 millions produits en cycle 2, le passage de +3 à +1 devient +3. Il faut atteindre le seuil de +4 du cycle 3 pour progresser. Seul un changement de base confirmé consomme le gain.
- Plafond inchangé : numéro du cycle + 1. Les seuils de production à cycle constant sont multipliés successivement par 1, 2, 16, 32, 64… Le passage au cycle suivant remet le coefficient à 1. Lors du chargement d’une sauvegarde antérieure, le gain calculable avec les anciens seuils est préservé. On ne peut pas retrouver une prévision perdue avant cette mise à jour.
- Trois types d’exercices d’atelier différents réussis dans le cycle courant réduisent de 15 % le seuil de révélation et le prix de la première unité du cycle suivant. La remise résiste aux erreurs et aux redémarrages et ne dispense pas de la validation dans deux ateliers aux cinq frontières. Le bonus de série (production ×2 pendant 60 s) reste séparé.
- Dans Ateliers, après un changement, le lot reconstruit uniquement des niveaux perdus, au plus jusqu’à 25 par atelier. Chaque unité est payée, les remises sont recalculées entre ateliers. Le devis reste fixe jusqu’à confirmation ou annulation. Aucun atelier inédit ni module n’est inclus.
- La réserve (0, 20, 50 ou 100 % du prix de la prochaine unité inédite) s’applique aux lots et aux automatismes, pas aux autres achats manuels. Les automatismes arbitrent entre 60 secondes de gain de production et l’économie sur le prochain atelier. Les cinq dernières opérations automatiques ou groupées sont conservées.
- Le retour à 80 % indiqué dans la fenêtre de changement est une projection, pas une échéance : réinvestissement immédiat dans les ateliers de plus forte production de base, jusqu’aux anciens niveaux dans la limite de 100 et des modules possédés. Hors réserve, clics, exercices, bonus temporaire ou nouveaux principes. Si cette stratégie ne suffit pas, le jeu ne donne pas de durée.

## Mesures reproductibles

Le [simulateur](scripts/simulate-live.mjs) appelle les mêmes achats, tirages, corrections, horloge, émissions et changements de base que le jeu. Le modèle V2 historique choisissait un secteur théorique, simulait directement les validations et appliquait le gain de connaissance avant la récompense. Les tests comparent toujours ses tarifs et productions aux calculs réels. Les durées de l’ancien rapport ne sont pas directement comparables.

Graine 42. Pas de 1 s (interface : 250 ms), émission toutes les 4 s, décision d’achat espacée d’au moins 8 s, réponse toutes les 75 s si disponible, probabilité de réussite 70 % sauf mention contraire. Le profil au hasard choisit uniformément parmi les options effectivement affichées. Arrêt à la première unité du 68ᵉ atelier, sauf collection qui exige aussi les neuf principes au maximum. Le profil régulier change une fois par cycle terminé ; le collectionneur vise jusqu’à trois changements et six invariants par changement, sous réserve du plafond. Les achats privilégient le prochain atelier puis les huit derniers selon le temps de rentabilisation. Ces durées ne prédisent pas celles d’un élève.

| Profil | Durée | Attente | Achats / rachats | Types / ateliers vus | Justes / réponses | Changements | Invariants gagnés / dépensés |
|---|---:|---:|---:|---:|---:|---:|---:|
| Régulier, témoin | 18 h 49 | 7 h 48 | 1520 / 510 | 335 / 67 | 617 / 902 | 16 | 69 / 69 |
| Garantie seule | 19 h 37 | 8 h 27 | 1459 / 478 | 335 / 67 | 645 / 941 | 16 | 80 / 80 |
| Lots seuls | 16 h 56 | 6 h 22 | 1577 / 477 | 334 / 67 | 553 / 812 | 16 | 69 / 69 |
| Remise seule | 18 h 27 | 7 h 40 | 1507 / 500 | 329 / 67 | 606 / 884 | 16 | 69 / 69 |
| Régulier, jeu actuel | 16 h 09 | 5 h 55 | 1596 / 488 | 332 / 67 | 527 / 774 | 16 | 79 / 79 |
| Réponses au hasard | 19 h 15 | 7 h 26 | 1614 / 511 | 334 / 67 | 268 / 924 | 16 | 79 / 79 |
| Changement anticipé | 15 h 39 | 5 h 27 | 1541 / 420 | 334 / 67 | 511 / 749 | 17 | 84 / 84 |
| Collection, sans frein supplémentaire | 14 h 03 | 2 h 48 | 2997 / 1450 | 322 / 66 | 461 / 673 | 46 | 246 / 245 |
| Collection, jeu actuel | 16 h 43 | 3 h 22 | 3275 / 1502 | 321 / 67 | 544 / 799 | 46 | 246 / 245 |
| Sans réponse, sans changement | 5 h 09 puis blocage au cycle 4 | 4 h 24 | 113 / 0 | 0 / 0 | 0 / 0 | 0 | 0 / 0 |

« Attente » additionne le temps au-delà des 30 premières secondes entre deux décisions (acheter des ateliers ou modules, répondre, changer de base). Il peut comprendre du temps de réflexion. Les émissions régulières et automatismes ne sont pas des décisions. Un lot vaut une opération, pas le nombre de pressions. Un rachat remonte au moins un niveau perdu. Les types et ateliers rencontrés comptent les questions d’atelier présentées et non les acquis ou les exercices transversaux. Le témoin utilise la même sélection adaptative et les mêmes automatismes, sans garantie, lots, remise ni frein supplémentaire.

## Arbitrages

- Profil régulier : 2, 3, 4, 4, 5, 5, 5, 7, 5, 5, 5, 7, 5, 5, 7, 5 invariants par changement. Les 45 lots ont regroupé 485 lignes d’atelier et 5 792 unités. Les rachats manuels diminuent légèrement, mais les opérations manuelles totales augmentent (1 596 contre 1 520) : les lots ne suppriment pas toute la gestion. Les 16 récupérations à 80 % ont pris au plus 14 min 29 s en jeu simulé.
- Les entrées des cycles 4, 8, 12, 15 et 17 prennent respectivement 20, 28, 40, 42, 42 minutes depuis le dernier atelier précédent, redémarrages inclus. Le profil aléatoire obtient lui aussi les 16 remises à force de tentatives : la remise récompense la pratique, elle ne certifie pas la maîtrise.
- Les neuf principes coûtent toujours 245 invariants. Pour freiner la collection sans pénaliser les deux premiers changements, trois coefficients ont été essayés pour le troisième : ×8 (15 h 13), ×16 (16 h 43), ×32 (19 h 07). Le coefficient intermédiaire donne 16 h 38 et 16 h 34 avec les graines 7 et 2026, contre 15 h 46 et 16 h 01 pour le régulier. Ce test n’exclut pas d’autres stratégies plus rapides.

## Rejouer

```sh
npm run simulate:economy -- regular all 42
npm run simulate:economy -- all live 42
npm run simulate:economy -- collector combined 42
npm run simulate:economy -- collector live 7
npm run simulate:economy:v2 -- --scenario=regular
```

Le champ `gains` détaille tous les changements ; `entries` donne les délais d’entrée en secondes des cycles 2 à 17. Les indicateurs de durée globale et d’attente sont en minutes. Les simulations n’accèdent à aucune sauvegarde du navigateur.
