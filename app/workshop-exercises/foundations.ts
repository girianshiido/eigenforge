import { shuffled } from "../distractors.ts";
import { task, int, nz, pick, V, R, lin, polynomial, vec, add, scale, number, vector, choice, yesno, type WorkshopTasks } from "./core.ts";

export const foundations: WorkshopTasks = {
  "axis-generator": [
    task("coordinate", "Lire une coordonnée sur un axe", () => { const a = nz(); return number("Quelle est la coordonnée de u dans B = (e₁) ?", `u = ${lin([a], ["e₁"])}`, a, "La coordonnée est le coefficient de e₁."); }),
    task("sum", "Additionner sur un axe", () => { const a = nz(), b = nz(); return number("Quelle est la coordonnée de u + v dans B = (e₁) ?", `u = ${lin([a], ["e₁"])}, v = ${lin([b], ["e₁"])}`, a + b, `Les coefficients s’additionnent : ${a} + (${b}) = ${a + b}.`); }),
    task("scale", "Multiplier un vecteur par un scalaire", () => { const a = nz(), k = nz(); return number(`Quelle est la coordonnée de ${lin([k], ["u"])} dans B = (e₁) ?`, `u = ${lin([a], ["e₁"])}`, k * a, `La multiplication par ${k} multiplie la coordonnée par ${k}.`); }),
    task("cancel", "Annuler une combinaison", () => { const a = nz(); return number("Pour quelle valeur de t a-t-on u + te₁ = 0 ?", `e₁ ≠ 0 et u = ${lin([a], ["e₁"])}`, -a, `Il faut que le coefficient ${a} + t soit nul.`); }),
    task("generator", "Reconnaître un générateur d’une droite", () => { const a = pick([0, nz()]); return yesno("Le vecteur u engendre-t-il E ?", `E = Vect(e₁), e₁ ≠ 0 et u = ${lin([a], ["e₁"])}`, a !== 0, "Un vecteur engendre une droite vectorielle exactement lorsqu’il est non nul."); }),
  ],
  "plane-deployer": [
    task("combination", "Calculer une combinaison dans le plan", () => { const u = vec(), v = vec(), k = nz(); return vector(`Quelles sont les coordonnées de ${lin([1, k], ["u", "v"])} ?`, `u = ${V(u)} et v = ${V(v)}`, add(u, scale(k, v)), "On effectue la combinaison coordonnée par coordonnée."); }),
    task("read-basis", "Lire les coordonnées dans une base", () => { const a = nz(), b = nz(); return vector("Quelles sont les coordonnées de x dans B ?", `B = (e₁, e₂) et x = ${lin([a, b], ["e₁", "e₂"])}`, [a, b], "Les coordonnées sont les coefficients de la décomposition dans l’ordre de la base."); }),
    task("collinear", "Compléter une condition de colinéarité", () => { const a = nz(), k = nz(); return number("Quelle valeur de t rend u et v colinéaires ?", `u = ${V([1, a])} et v = (${k} ; t)`, a * k, `La première coordonnée impose v = ${k}u ; la seconde vaut donc ${a * k}.`); }),
    task("span-dimension", "Distinguer droite et plan engendrés", () => { const a = nz(), independent = Math.random() < 0.5; return number("Quelle est la dimension de Vect(u, v) ?", `u = (1 ; 0) et v = ${V([a, independent ? 1 : 0])}`, independent ? 2 : 1, independent ? "v possède une seconde coordonnée non nulle : il apporte une nouvelle direction." : "v est un multiple de u, qui est non nul."); }),
    task("recover-vector", "Retrouver un vecteur dans une somme", () => { const u = vec(), s = vec(); return vector("Quel est le vecteur v ?", `u = ${V(u)} et u + v = ${V(s)}`, add(s, scale(-1, u)), "On soustrait u aux deux membres."); }),
  ],
  "spatial-forge": [
    task("three-coordinates", "Combiner des vecteurs de l’espace", () => { const u = vec(3), v = vec(3), k = nz(); return vector(`Calculer ${lin([1, k], ["u", "v"])}.`, `u = ${V(u)} et v = ${V(v)}`, add(u, scale(k, v)), "Le calcul porte sur chacune des trois coordonnées."); }),
    task("plane-membership", "Tester l’appartenance à un plan", () => { const a = nz(), x = nz(), z = pick([0, nz()]); return yesno("Le vecteur u appartient-il à F ?", `F = Vect((1 ; ${a} ; 0), (0 ; 0 ; 1)) et u = ${V([x, a * x + z, nz()])}`, z === 0, `Les vecteurs de F vérifient y = ${lin([a], ["x"])} ; la troisième coordonnée est libre.`); }),
    task("recover-coefficient", "Retrouver un coefficient dans une base", () => { const a = nz(), b = nz(), c = nz(); return number("Quel coefficient multiplie e₃ dans la décomposition de u ?", `B = (e₁, e₂, e₃) est la base canonique et u = ${V([a, b, c])}`, c, "La troisième coordonnée est le coefficient de e₃."); }),
    task("plane-parametrization", "Passer de paramètres aux coordonnées", () => { const a = nz(), s = nz(), t = nz(); return vector("Quel vecteur correspond aux paramètres indiqués ?", `u = (s ; t ; ${lin([a, 1], ["s", "t"])}), s = ${s}, t = ${t}`, [s, t, a * s + t], "On remplace les deux paramètres dans chacune des coordonnées."); }),
    task("missing-direction", "Compléter une base de l’espace", () => { const a = nz(), b = nz(), c = nz(); return choice("Quel vecteur complète (u, v) en une base de ℝ³ ?", `u = (1 ; 0 ; 0) et v = (0 ; 1 ; 0)`, V([a, b, c]), [V([a, b, 0]), V([1, 0, 0]), V([0, 0, 0])], "Il faut un vecteur hors du plan z = 0, donc de troisième coordonnée non nulle."); }),
  ],
  "dimension-extension": [
    task("canonical-dimension", "Lire une dimension ambiante", () => { const n = int(4, 8); return number("Combien de vecteurs contient une base de E ?", `E = ${R(n)}`, n, `La dimension de ${R(n)} est ${n}.`); }),
    task("high-combination", "Calculer dans une dimension supérieure", () => { const u = vec(4), v = vec(4); return vector("Calculer u − v dans ℝ⁴.", `u = ${V(u)}, v = ${V(v)}`, add(u, scale(-1, v)), "On soustrait les quatre coordonnées correspondantes."); }),
    task("coordinate-subspace", "Compter les coordonnées libres", () => {
      const n = int(4, 8), k = int(1, 3);
      const constraints = Array.from({ length: k }, (_, i) => `x_{${i + 1}}`).join(" = ") + " = 0";
      return number("Quelle est la dimension de F ?", `F = {x ∈ ${R(n)} | ${constraints}}`, n - k, `${k === 1 ? "La première coordonnée est imposée" : `Les ${k} premières coordonnées sont imposées`} ; ${n - k === 1 ? "la dernière est libre" : `les ${n - k} autres sont libres`}.`);
    }),
    task("too-many-vectors", "Comparer cardinal et dimension", () => { const n = int(4, 8); return choice("Que peut-on affirmer de cette famille ?", `F contient ${n + 1} vecteurs de ${R(n)}.`, "Elle est nécessairement liée.", ["Elle est nécessairement libre.", "Elle est nécessairement génératrice.", "Elle est nécessairement une base."], "Une famille de cardinal strictement supérieur à la dimension est liée."); }),
    task("polynomial-dimension", "Reconnaître un espace de dimension supérieure", () => { const n = int(3, 7); return number("Quelle est la dimension de ℝ_n[X] ?", `n = ${n} ; ℝ_n[X] désigne les polynômes de degré au plus n.`, n + 1, `La base (1, X, …, X^{${n}}) contient ${n + 1} vecteurs.`); }),
  ],
  "family-assembler": [
    task("linear-combination", "Former une combinaison d’une famille", () => { const a = nz(), b = nz(), k = nz(); return vector("Calculer u + kv.", `u = ${V([a, 1])}, v = ${V([1, b])}, k = ${k}`, [a + k, 1 + k * b], "On multiplie v par k puis on ajoute u."); }),
    task("dependence-relation", "Écrire une relation de dépendance", () => { const a = nz(), b = nz(); return choice("Quelle relation est vérifiée par u, v et w ?", `u = (1 ; 0), v = (0 ; 1), w = ${V([a, b])}`, `w = ${lin([a, b], ["u", "v"])}`, [`w = ${lin([a + 1, b], ["u", "v"])}`, `w = ${lin([a, b + 1], ["u", "v"])}`, `w = ${lin([-a, -b], ["u", "v"])}`], "Les deux coordonnées de w sont les coefficients devant u et v."); }),
    task("generating", "Décider si une famille engendre le plan", () => { const a = nz(), b = pick([0, nz()]); return yesno("Cette famille est-elle génératrice de ℝ² ?", `F = ((1 ; 0), (${a} ; 0), (0 ; ${b}))`, b !== 0, b ? "La famille contient deux directions indépendantes." : "Tous les vecteurs sont sur l’axe des abscisses."); }),
    task("extract-pair", "Choisir une sous-famille génératrice", () => {
      const a = nz(), b = nz();
      const names = ["u", "v", "w", "z"];
      const outside = int(0, 3);
      const points = [1, 2, -1, 3].map((k, i) => i === outside ? [b, a * b + 1] : [k, k * a]);
      const parallel = names.filter((_, i) => i !== outside);
      const pair = (x: string, y: string) => V([x, y].sort((p, q) => names.indexOf(p) - names.indexOf(q)));
      return choice("Quel couple proposé engendre le même espace que F ?",
        "F = (u, v, w, z) avec " + names.map((x, i) => x + " = " + V(points[i])).join(", "),
        pair(names[outside], pick(parallel)),
        [pair(parallel[0], parallel[1]), pair(parallel[0], parallel[2]), pair(parallel[1], parallel[2])],
        `Seul ${names[outside]} est hors de la droite dirigée par ${V([1, a])}. Avec chacun des trois autres vecteurs, il engendre ℝ².`);
    }),
    task("add-dependent", "Ajouter un vecteur déjà engendré", () => { const n = int(2, 6), a = nz(); return number("Quel est le rang de la famille obtenue ?", `(e₁, …, e_{${n}}) est une base ; on lui ajoute ${lin([a, 1], ["e₁", "e₂"])}.`, n, "Ajouter une combinaison des vecteurs présents ne change pas l’espace engendré."); }),
  ],
  "freedom-tester": [
    task("parameter-free", "Trouver un paramètre de dépendance", () => { const a = nz(), b = nz(); return number("Pour quelle valeur de t la famille (u, v) est-elle liée ?", `u = (1 ; ${a}), v = (${b} ; t)`, a * b, "La première coordonnée impose v = bu ; la seconde doit alors valoir ab."); }),
    task("zero-vector", "Détecter une dépendance immédiate", () => { const u = vec(3); return choice("Quelle relation non triviale prouve que (u, 0) est liée ?", `u = ${V(u)}`, "0u + 1·0 = 0", ["0u + 0·0 = 0", "u = u", "0 = 0 sans coefficients de la famille"], "Le coefficient du vecteur nul vaut 1 : les coefficients ne sont pas tous nuls."); }, true),
    task("triangular-family", "Tester une famille triangulaire", () => { const a = nz(), b = nz(), c = pick([0, nz()]); return yesno("Cette famille de ℝ³ est-elle libre ?", `F = (${V([a, 0, 0])}, ${V([1, b, 0])}, ${V([2, 1, c])})`, c !== 0, c ? "Les trois coordonnées successives forcent tous les coefficients à s’annuler." : "Trois vecteurs du plan z = 0 sont liés."); }),
    task("polynomial-family", "Tester l’indépendance de polynômes", () => {
      const a = nz(), b = nz(), c = pick([0, nz()]);
      return yesno("La famille (P, Q) est-elle libre ?",
        `P(X) = ${polynomial([a, 1])}, Q(X) = ${polynomial([a * b + c, b])}`,
        c !== 0, c ? `Q − (${b})P est la constante non nulle ${c}. Q n’est donc pas proportionnel à P.` :
          `Q = ${lin([b], ["P"])}. La famille est liée.`);
    }),
    task("free-bound", "Borner le cardinal d’une famille libre", () => { const n = int(2, 8), k = int(1, n); return number("Combien de vecteurs au maximum peut-on encore ajouter en gardant la liberté ?", `dim(E) = ${n} et F est une famille libre de ${k} vecteurs.`, n - k, "Une famille libre peut être complétée en une base ; une base compte dim(E) vecteurs."); }),
  ],
  "basis-extractor": [
    task("recognize-basis", "Reconnaître une base triangulaire", () => {
      const a = nz(), b = nz(), c = nz(), swap = Math.random() < 0.5;
      const pair = (u: number[], v: number[]) => "(" + (swap ? [V(v), V(u)] : [V(u), V(v)]).join(", ") + ")";
      const basis = pair([b, 0], [a, c]);
      const wrong = shuffled([1, 2, -1, -2]).slice(0, 3).map(k => {
        const u = [b, k === 1 ? 0 : k];
        return pair(u, scale(k, u));
      });
      return choice("Quel couple est une base de ℝ² ?", "Les vecteurs sont donnés dans la base canonique.",
        basis, wrong, `Le déterminant du couple ${basis} vaut ${(swap ? -1 : 1) * b * c}. Il est non nul. Les autres couples sont colinéaires.`);
    }),
    task("basis-coordinates", "Calculer des coordonnées dans une base", () => { const p = nz(), x = nz(), y = nz(); return vector("Quelles sont les coordonnées de x dans B ?", `B = ((1 ; 0), (${p} ; 1)), x = ${V([x, y])}`, [x - p * y, y], "La seconde coordonnée donne β ; la première donne α = x₁ − pβ."); }),
    task("reconstruct", "Reconstruire un vecteur à partir de ses coordonnées", () => { const p = nz(), a = nz(), b = nz(); return vector("Quelles sont les coordonnées canoniques de x ?", `B = ((1 ; 0), (${p} ; 1)) et [x]_B = ${V([a, b])}`, [a + p * b, b], "On combine les deux vecteurs de B avec les coefficients donnés."); }),
    task("complete-basis", "Compléter une famille libre", () => { const n = int(3, 8), k = int(1, n - 1); return number("Combien de vecteurs faut-il ajouter pour obtenir une base ?", `dim(E) = ${n} et F est libre de cardinal ${k}.`, n - k, "Le théorème de la base incomplète permet d’atteindre exactement dim(E) vecteurs."); }),
    task("extract-count", "Extraire une base d’une famille génératrice", () => { const n = int(2, 6), extra = int(1, 4); return number("Combien de vecteurs faut-il supprimer pour extraire une base ?", `dim(E) = ${n} et G est génératrice de cardinal ${n + extra}.`, extra, `Une base extraite garde ${n} vecteurs parmi ${n + extra}.`); }),
  ],
  "rank-compressor": [
    task("rank-axis", "Déterminer le rang d’une famille de l’espace", () => {
      const a = nz(), b = nz(), offset = pick([0, nz()]);
      const data = shuffled([V([1, a, 1]), V([b, a * b + offset, b]), V([-2, -2 * a, -2])]);
      return choice("Quel est le rang de F ?", "F = (" + data.join(", ") + ")",
        offset ? "2" : "1", ["0", offset ? "1" : "2", "3"],
        offset ? `Le mineur sur les deux premières coordonnées de ${V([1, a, 1])} et ${V([b, a * b + offset, b])} vaut ${offset}. Le troisième vecteur restant est colinéaire au premier des deux.` :
          `Tous les vecteurs sont des multiples de ${V([1, a, 1])}, qui est non nul.`);
    }),
    task("rank-parameter", "Étudier le rang selon un paramètre", () => { const a = pick([0, nz()]); return number("Quel est le rang de F ?", `F = ((1 ; 0 ; 0), (0 ; 1 ; 0), (1 ; 1 ; ${a}))`, a === 0 ? 2 : 3, a === 0 ? "Le troisième vecteur est la somme des deux premiers." : "La troisième coordonnée apporte une direction indépendante."); }),
    task("rank-extraction", "Relier rang et famille libre maximale", () => { const r = int(1, 5); return number("Quel est le cardinal maximal d’une sous-famille libre ?", `La famille F a pour rang ${r}.`, r, "Le rang est le cardinal d’une base extraite de la famille."); }),
    task("rank-append", "Suivre le rang après ajout d’un vecteur", () => {
      const count = int(2, 6), rank = int(1, Math.min(count, 5));
      const family = `(${Array.from({ length: count }, (_, i) => `u_{${i + 1}}`).join(", ")})`;
      return number("Quel est le rang de la famille obtenue en ajoutant v à F ?", `F = ${family} est une famille de vecteurs de E, rg(F) = ${rank} et v ∉ Vect(F).`, rank + 1, `Un vecteur extérieur à Vect(F) augmente le rang d’une unité : ${rank} + 1 = ${rank + 1}.`);
    }),
    task("rank-generating", "Comparer rang et dimension ambiante", () => { const n = int(2, 6), r = int(0, n); return yesno("F est-elle génératrice de E ?", `dim(E) = ${n} et rg(F) = ${r}.`, r === n, "La famille engendre E exactement lorsque son rang vaut dim(E)."); }),
  ],
  "subspace-generator": [
    task("homogeneous", "Reconnaître un noyau comme sous-espace", () => { const a = nz(), b = nz(); return choice("Lequel de ces ensembles est un sous-espace de ℝ² ?", `L(x, y) = ${lin([a, b])}`, "{(x ; y) | L(x, y) = 0}", ["{(x ; y) | L(x, y) = 1}", "{(x ; y) | L(x, y) > 0}", "{(x ; y) | L(x, y) = −1}"], "Le noyau d’une forme linéaire est un sous-espace ; les autres ensembles ne contiennent pas le vecteur nul."); }),
    task("span-membership", "Reconnaître un vecteur engendré", () => { const a = nz(), k = nz(); return choice("Quel vecteur appartient à F ?", `F = Vect((1 ; ${a}))`, V([k, a * k]), shuffled([-3, -2, -1, 1, 2, 3]).map(d => V([k, a * k + d])), `Les vecteurs de F vérifient y = ${lin([a])}.`); }),
    task("span-equation", "Écrire une équation de l’espace engendré", () => { const a = nz(); return choice("Quelle équation définit F ?", `F = Vect((1 ; ${a}))`, `${lin([-a, 1])} = 0`, [`${lin([a, 1])} = 0`, "x = 0", "y = 0"], "Tout multiple de (1 ; a) vérifie y = ax, et réciproquement."); }),
    task("union", "Distinguer union et somme", () => {
      const a = nz(), b = pick([0, nz()]);
      return yesno("F ∪ G est-il un sous-espace vectoriel ?", `F = Vect((1 ; 0)), G = Vect(${V([a, b])})`,
        b === 0, b ? "La somme des deux vecteurs directeurs n’appartient à aucune de ces deux droites distinctes." : "Les deux droites sont confondues. Leur union est donc une droite vectorielle.");
    }),
    task("polynomial-kernel", "Décrire un sous-espace de polynômes", () => { const n = int(2, 5), a = nz(); return number("Quelle est la dimension de F ?", `F = {P ∈ ℝ_{${n}}[X] | P(${a}) = 0}`, n, `L’évaluation en ${a} est une forme linéaire non nulle sur un espace de dimension ${n + 1}.`); }),
  ],
  "intersection-chamber": [
    task("intersect-planes", "Trouver l’intersection de deux plans", () => { const a = nz(), b = nz(); return choice("Quelle droite est F ∩ G ?", `F = {(x ; y ; z) | ${lin([1, -a], ["x", "y"])} = 0}, G = {(x ; y ; z) | ${lin([1, -b], ["z", "y"])} = 0}`, `Vect(${V([a, 1, b])})`, ["Vect((1 ; 0 ; 0))", "Vect((0 ; 0 ; 1))", "{0}"], `En posant y = t, on obtient (x ; y ; z) = t${V([a, 1, b])}.`); }),
    task("line-intersection", "Distinguer droites égales et distinctes", () => { const a = nz(), same = Math.random() < 0.5; return number("Quelle est la dimension de F ∩ G ?", `F = Vect((1 ; ${a})), G = Vect((2 ; ${2 * a + (same ? 0 : 1)}))`, same ? 1 : 0, same ? "Les deux générateurs sont colinéaires : les droites coïncident." : "Deux droites vectorielles distinctes ne se coupent qu’en 0."); }),
    task("intersection-membership", "Tester les deux conditions d’appartenance", () => { const a = nz(), t = nz(); return choice("Quel vecteur appartient à F ∩ G ?", `F = {(x ; y ; z) | x = ${lin([a], ["y"])}} et G = {(x ; y ; z) | z = y}`, V([a * t, t, t]), [V([a * t + 1, t, t]), V([a * t, t, t + 1]), V([a * t + 1, t, t + 1])], "Il faut vérifier simultanément x = ay et z = y."); }),
    task("intersection-equations", "Compter les contraintes indépendantes", () => { const n = int(4, 7); return number("Quelle est la dimension de F ∩ G ?", `Dans ${R(n)}, F = {x | x₁ = 0} et G = {x | x₂ = 0}.`, n - 2, "Les deux premières coordonnées sont nulles ; les autres restent libres."); }),
    task("nested-intersection", "Utiliser une inclusion de sous-espaces", () => { const a = int(1, 4), b = a + int(1, 3); return number("Quelle est la dimension de F ∩ G ?", `F ⊂ G, dim(F) = ${a}, dim(G) = ${b}.`, a, "Si F est inclus dans G, leur intersection est F."); }),
  ],
  "direct-sum-splitter": [
    task("directness", "Tester si deux droites sont en somme directe", () => { const a = nz(), same = Math.random() < 0.5; return yesno("La somme F + G est-elle directe ?", `F = Vect((1 ; ${a})), G = Vect((2 ; ${2 * a + (same ? 0 : 1)}))`, !same, "La somme est directe exactement lorsque les deux droites sont distinctes."); }),
    task("decompose", "Calculer une décomposition suivant deux droites", () => { const a = nz(), x = nz(), y = nz(); return vector("Quel couple (α ; β) donne x = αu + βv ?", `u = (1 ; 0), v = (${a} ; 1), x = ${V([x, y])}`, [x - a * y, y], "La seconde coordonnée donne β = x₂, puis α = x₁ − aβ."); }),
    task("complement-dimension", "Déterminer la dimension d’un supplémentaire", () => { const n = int(3, 8), r = int(1, n - 1); return number("Quelle est la dimension de G ?", `E = F ⊕ G, dim(E) = ${n}, dim(F) = ${r}.`, n - r, "Dans une somme directe, les dimensions s’additionnent."); }),
    task("choose-complement", "Construire un supplémentaire d’un plan", () => { const a = nz(), b = nz(); return choice("Quel sous-espace est un supplémentaire de F dans ℝ³ ?", `F = {(x ; y ; z) | z = 0}, a = ${a}, b = ${b}`, `Vect((${a} ; ${b} ; 1))`, ["Vect((1 ; 0 ; 0))", "Vect((0 ; 1 ; 0))", "{0}"], "Une droite dirigée par un vecteur hors du plan le complète en tout ℝ³."); }),
    task("uniqueness", "Exploiter l’unicité des composantes", () => { const a = nz(); return number("Quelle est la valeur de t ?", `E = F ⊕ G, e ∈ F, e ≠ 0, g ∈ G et ${lin([a], ["e"])} + g = te + g.`, a, "Par unicité de la décomposition, les composantes dans F sont égales."); }),
  ],
  "grassmann-balancer": [
    task("sum-dimension", "Calculer la dimension d’une somme", () => { const f = int(2, 5), g = int(2, 5), i = int(0, Math.min(f, g)); return number("Quelle est la dimension de F + G ?", `dim(F) = ${f}, dim(G) = ${g}, dim(F ∩ G) = ${i}.`, f + g - i, "Grassmann : dim(F + G) = dim(F) + dim(G) − dim(F ∩ G)."); }),
    task("intersection-dimension", "Retrouver la dimension de l’intersection", () => { const f = int(2, 5), g = int(2, 5), i = int(0, Math.min(f, g)); return number("Quelle est la dimension de F ∩ G ?", `dim(F) = ${f}, dim(G) = ${g}, dim(F + G) = ${f + g - i}.`, i, "On isole dim(F ∩ G) dans la formule de Grassmann."); }),
    task("unknown-subspace", "Retrouver une dimension manquante", () => { const f = int(2, 5), g = int(2, 5), i = int(0, Math.min(f, g)); return number("Quelle est la dimension de G ?", `dim(F) = ${f}, dim(F ∩ G) = ${i}, dim(F + G) = ${f + g - i}.`, g, "dim(G) = dim(F + G) − dim(F) + dim(F ∩ G)."); }),
    task("lower-bound", "Borner une intersection dans l’espace ambiant", () => { const n = int(4, 8), f = n - 1, g = n - 2; return number("Quelle est la plus petite dimension possible de F ∩ G ?", `F, G ⊂ ${R(n)}, dim(F) = ${f}, dim(G) = ${g}.`, f + g - n, "Comme dim(F + G) ≤ dim(E), Grassmann donne la borne dim(F) + dim(G) − dim(E), atteignable ici."); }),
    task("supplementarity", "Décider si deux sous-espaces sont supplémentaires", () => { const n = int(4, 8), f = int(1, n - 1), i = pick([0, 1]); return yesno("F et G sont-ils supplémentaires dans E ?", `dim(E) = ${n}, dim(F) = ${f}, dim(G) = ${n - f}, dim(F ∩ G) = ${i}.`, i === 0, "Leurs dimensions totalisent dim(E) ; il reste à vérifier que leur intersection est nulle."); }),
  ],
};
