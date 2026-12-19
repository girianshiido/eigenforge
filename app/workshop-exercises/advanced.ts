import { shuffled } from "../distractors.ts";
import {
  type Draft, type Task, task, int, pick, nz, distinct, number, choice, vector, matrix, yesno, binary,
  V, C, R, M, frac, lin, polynomial, root, shifted, vec, add, scale, eye, diag, transpose,
  mul, mv, times, det, trace, randomMatrix, shear, jordan,
} from "./core.ts";

// Counts and degrees have a known range. Offer alternatives inside it;
// for small ranges two choices are better than impossible ones.
function bounded(max: number, draft: Draft, min = 0): Draft {
  const values = Array.from({ length: max - min + 1 }, (_,i) => String(i + min));
  const alternatives = shuffled(values.filter(v => v !== draft.answer));
  return { ...draft, wrong: alternatives.slice(0, alternatives.length >= 3 ? 3 : 1) };
}

// Separate from the five core tasks: these never enter an anomaly or a gate.
export const advanced: Record<string, Task> = {
  "axis-generator": task("advanced", "Coefficient sur un axe", () => {
    const d = pick([2,3,4,5]), b = nz(), c = pick([-3,-1,1,3].filter(x=>x%d && Math.abs(x)!==d));
    return choice("Que vaut λ ?", `u = ${V([d,0])}, v = ${V([b,0])}\nλu + v = ${V([b+c,0])}`, frac(c,d), [frac(-c,d),frac(d,c),frac(-d,c)], `Sur le premier axe, ${d}λ = ${c}. On divise par ${d}.`);
  }),
  "plane-deployer": task("advanced", "Base oblique", () => {
    const k = int(1,3), a = nz(), b = nz(), u = [1,k], v = [1,k+1];
    return vector("Quelles sont les coordonnées de w dans la base (u, v) ?", `u = ${V(u)}, v = ${V(v)}\nw = ${V(add(scale(a,u),scale(b,v)))}`, [a,b], `La seconde coordonnée de w moins ${k} fois la première donne β = ${b}. On déduit α = ${a}.`);
  }),
  "spatial-forge": task("advanced", "Compléter un plan oblique", () => {
    const k = nz(), u = [1,0,k], v = [0,1,1], w = add(u,v);
    return choice("Quel vecteur complète (u, v) en une base de ℝ³ ?", `u = ${V(u)}, v = ${V(v)}`, V(add(w,[0,0,nz()])), [w,add(w,u),add(w,v)].map(V), `Les deux vecteurs engendrent le plan z = ${lin([k,1])}. Il faut en sortir.`);
  }),
  "dimension-extension": task("advanced", "Contraintes dépendantes", () => {
    const n = int(4,8), k = nz(), a = int(0,1);
    return bounded(n, number("Quelle est la dimension de F ?", `Dans ${R(n)}, F est défini par\n${lin([1,k],["x₁","x₂"])} = 0,\n${lin([2,2*k,a],["x₁","x₂","x₃"])} = 0.`, n-1-a, a ? "En retranchant deux fois la première relation, il reste x₃ = 0. Deux contraintes indépendantes." : "La seconde relation est le double de la première. Une seule coordonnée est imposée par les autres."));
  }),
  "family-assembler": task("advanced", "Extraire une base", () => {
    const k=nz(), u=[1,k], v=[1,k+1], w=scale(2,u), t=scale(-2,u);
    return choice("Quelle paire extraite forme une base de ℝ² ?", `u = ${V(u)}, v = ${V(v)}\nw = ${V(w)}, t = ${V(t)}`, pick(["(u, v)","(w, v)","(v, t)"]), ["(u, w)","(u, t)","(w, t)"], "Seul v sort de la droite commune à u, w et t. Il faut donc le choisir avec un autre vecteur.");
  }),
  "freedom-tester": task("advanced", "Liberté de polynômes", () => {
    const k=int(2,5), a=nz(), free=pick([true,false]);
    return yesno("La famille (P, Q, T) est-elle libre dans ℝ[X] ?", `P = X^{${k}} + 1, Q = ${polynomial([a,1])}\nT = ${free ? "X^{"+(k+1)+"}" : "P + 2Q"}`, free, free ? "Les trois degrés sont distincts et les polynômes sont non nuls." : "T − P − 2Q = 0 est une relation non triviale.");
  }),
  "basis-extractor": task("advanced", "Déterminant d’une paire", () => {
    const a=nz(), b=nz(), u=[a,b], v=add(scale(nz(),u),[0,pick([0,nz()])]), d=det([u,v]);
    return yesno("Ces deux vecteurs forment-ils une base de ℝ² ?", `u = ${V(u)}, v = ${V(v)}`, d!==0, `Le déterminant de la paire vaut ${d}. Il doit être non nul pour obtenir une base.`);
  }),
  "rank-compressor": task("advanced", "Ajouter une direction", () => {
    const n=int(3,6), k=int(2,n-1), outside=int(0,1);
    return bounded(n, number("Quel est le rang après ajout de v ?", `Dans ${R(n)}, la famille initiale engendre le même sous-espace que les ${k} premiers vecteurs canoniques.\nv = ${V([...vec(k),outside,...Array(n-k-1).fill(0)])}`, k+outside, outside ? "Une composante non nulle hors des premières directions augmente le rang d’une unité." : "Le vecteur appartient déjà au sous-espace engendré. Le rang ne change pas."));
  }),
  "subspace-generator": task("advanced", "Réunion de sous-espaces", () => {
    const a=nz(), k=int(0,1);
    return yesno("La réunion de F et G est-elle un sous-espace de ℝ³ ?", `F = Vect(${V([1,a,k])})\nG : z = 0`, !k, k ? "La droite sort du plan. Ni la droite ni le plan ne contient l’autre : leur réunion n’est pas stable par addition." : "La droite est incluse dans le plan. Leur réunion est le plan.");
  }),
  "intersection-chamber": task("advanced", "Intersection de plans", () => {
    const a=nz(), k=int(0,1);
    return bounded(2, number("Quelle est la dimension de l’intersection des deux plans de ℝ³ ?", `${lin([1,a,1])} = 0\n${lin([2,2*a,2+k])} = 0`, 2-k, k ? "Les normales sont indépendantes : les plans se coupent selon une droite." : "Les équations sont proportionnelles : les plans coïncident."), 1);
  }),
  "direct-sum-splitter": task("advanced", "Supplémentaire oblique", () => {
    const a=nz(), b=pick([a+1,a-1].filter(t=>a*t!==-1));
    return choice("Quel vecteur engendre un supplémentaire non orthogonal de F dans ℝ² ?", `F = Vect(${V([1,a])})`, V([1,b]), [V([2,2*a]),V([-a,1]),V([-1,-a])], "Il faut un déterminant non nul avec le directeur de F et un produit scalaire non nul.");
  }),
  "grassmann-balancer": task("advanced", "Dimensions réalisables", () => {
    const n=int(5,9), a=int(3,n-1), b=int(n-a+1,n-1), k=pick([a+b-n-1,a+b-n,Math.min(a,b),Math.min(a,b)+1]);
    return yesno("Ces dimensions sont-elles possibles ?", `F et G sous-espaces de ${R(n)}\ndim F = ${a}, dim G = ${b}, dim(F ∩ G) = ${k}`, k>=a+b-n && k<=Math.min(a,b), `Grassmann impose au moins ${a+b-n} dimensions communes, et l’inclusion au plus ${Math.min(a,b)}. Toute valeur de cet intervalle se réalise sur des vecteurs de base.`);
  }),
  "linear-transformer": task("advanced", "Non-linéarité par contre-exemple", () => {
    const a=nz(), b=nz();
    return choice("Pour quel vecteur u a-t-on f(2u) ≠ 2f(u) ?", `f : ℝ² → ℝ, f(x ; y) = ${lin([a,b],["xy","y"])}`, V([nz(),nz()]), [V([0,nz()]),V([nz(),0]),V([0,0])], `La différence vaut ${lin([2*a],["xy"])}. Il faut deux composantes non nulles.`);
  }),
  "kernel-chamber": task("advanced", "Opérateurs sur les polynômes", () => {
    const n=int(3,7), k=int(1,3), derivative=int(0,1);
    return bounded(n+1, number("Quelle est la dimension du noyau de T ?", `T : ℝ_${n}[X] → ℝ_${derivative?n-k:n+k}[X]\nT(P) = ${derivative?"P^{("+k+")}":"X^{"+k+"}P"}`, derivative?k:0, derivative ? `La dérivée d’ordre ${k} annule exactement les polynômes de degré strictement inférieur à ${k}.` : "Multiplier par un polynôme non nul est injectif dans ℝ[X]."));
  }),
  "image-forge": task("advanced", "Colonnes liées", () => {
    const a=nz(), u=[1,a,1], v=[1,a,2], k=int(0,1);
    return bounded(3, number("Quelle est la dimension de l’image de la matrice ?", M(transpose([u,k?v:scale(-2,u),k?add(u,v):scale(3,u)])), 1+k, k ? "La dernière colonne est la somme des deux premières, qui ne sont pas proportionnelles." : "Les trois colonnes sont colinéaires et non nulles."));
  }),
  "rank-balance": task("advanced", "Ce qu’impose le rang", () => {
    const n=int(3,7), k=int(1,n-1), m=pick([k,k+1]);
    return yesno("Toute application linéaire f vérifiant ces données est-elle surjective ?", `f : ${R(n)} → ${R(m)}, dim Ker(f) = ${n-k}`, k===m, `Le théorème du rang donne ${k} pour dimension de l’image. Il faut comparer avec ${m}, dimension du but.`);
  }),
  "composition-engine": task("advanced", "Ordre de composition", () => {
    const a=nz(), b=nz(), same=int(0,1), A=shear(a), B=same?shear(b):transpose(shear(b));
    return yesno("Les endomorphismes représentés dans la même base commutent-ils ?", `A = ${M(A)}, B = ${M(B)}`, !!same, `AB = ${M(mul(A,B))} et BA = ${M(mul(B,A))}.`);
  }),
  "isomorphism-gate": task("advanced", "Construire un isomorphisme", () => {
    const k=nz();
    return choice("Quelle formule définit un isomorphisme de ℝ² sur ℝ₁[X] ?", `On note (x ; y) le vecteur de départ.`, `${lin([1,k])} + yX`, [`(${lin([1,k])})(1 + X)`,"x + y²X","xX + yX"], "Les coefficients du polynôme doivent être linéaires et permettre de retrouver x et y. Ici on lit y puis on retrouve x par soustraction.");
  }),
  "projector-chamber": task("advanced", "Projection oblique", () => {
    const k=nz(), a=nz(), b=nz();
    return vector("Quelle est l’image de w par le projecteur p ?", `Im(p) = Vect((1 ; 0)), Ker(p) = Vect(${V([k,1])})\nw = ${V([a,b])}`, [a-k*b,0], `On retranche à w le vecteur ${V([k*b,b])} du noyau pour annuler la deuxième composante.`);
  }),
  "symmetry-reactor": task("advanced", "Directions d’une symétrie", () => {
    const a=nz(), sign=pick([-1,1]);
    return choice(`Quel vecteur engendre l’espace propre associé à ${sign} ?`, `S = ${M([[1,2*a],[0,-1]])}`, V(sign===1?[1,0]:[-a,1]), [V(sign===1?[-a,1]:[1,0]),V([0,1]),V([a,1])], `Pour 1, on obtient y = 0. Pour −1, on obtient ${lin([1,a])} = 0.`);
  }),
  "linear-form-sensor": task("advanced", "Forme en base oblique", () => {
    const a=nz(), b=nz(), k=nz();
    return number("Que vaut la forme linéaire f en (0 ; 1) ?", `f(1 ; 0) = ${a}, f${V([k,1])} = ${b}`, b-k*a, `On retire ${k} fois (1 ; 0) du second vecteur et on applique la linéarité.`);
  }),
  "hyperplane-cutter": task("advanced", "Équations d’hyperplans", () => {
    const a=nz(), k=pick([0,2,-3]), b=pick([0,1]);
    return yesno("Ces deux équations définissent-elles le même hyperplan de ℝ³ ?", `${lin([1,a,1])} = 0\n${lin([k,a*k,k+b])} = 0`, !!k&&!b, !k&&!b ? "L’équation nulle définit tout l’espace." : "Les deux formes doivent être proportionnelles avec un facteur non nul. Comparez le premier et le dernier coefficient.");
  }),
  "equation-weaver": task("advanced", "Contraintes affines", () => {
    const a=nz(), b=nz(), k=int(0,2);
    return choice("Quel est l’ensemble des solutions dans ℝ³ ?", `${lin([1,a])} = ${b}\n${lin([2,2*a,+(k===1)])} = ${2*b+ +(k===2)}`, ["Un plan","Une droite","L’ensemble vide"][k], ["Un plan","Une droite","L’ensemble vide","Un point"], ["La seconde équation est redondante.","La différence impose z = 0, donc deux contraintes indépendantes.","En éliminant x et y, on obtient 0 = 1."][k]);
  }),
  "affine-translator": task("advanced", "Direction d’un plan affine", () => {
    const a=nz(), b=nz(), k=nz();
    return choice("Quel vecteur appartient à la direction de ce plan affine ?", `${lin([1,a,1])} = ${b}`, V([-a*k,k,0]), [V([b,0,0]),V([0,0,b]),V([0,k,0])], "L’équation de la direction s’obtient en remplaçant le second membre par zéro.");
  }),
  "matrix-encoder": task("advanced", "Retrouver les colonnes", () => {
    const k=nz(), u=[nz(),nz()], v=[nz(),nz()];
    return matrix("Quelle est la matrice canonique de l’application linéaire f ?", `f(1 ; 0) = ${V(u)}\nf${V([k,1])} = ${V(v)}`, transpose([u,add(v,scale(-k,u))]), `La première colonne est donnée. Pour la seconde, retranchez ${k} fois la première image à la deuxième.`);
  }),
  "matrix-composer": task("advanced", "Produits définis", () => {
    const a=int(2,4), b=a+1, c=pick([b,a]), d=pick([a,b]), labels=["Aucun","AB seulement","BA seulement","Les deux"];
    return choice("Quels produits sont définis ?", `A : ${a} × ${b}, B : ${c} × ${d}`, labels[+(b===c)+2*+(a===d)], labels, "Pour AB, comparez le nombre de colonnes de A au nombre de lignes de B. Pour BA, inversez les rôles.");
  }),
  "canonical-matrix-link": task("advanced", "Combien d’antécédents ?", () => {
    const a=nz(), b=nz(), k=int(0,2), labels=["Aucun","Un seul","Une infinité"];
    return choice("Combien de solutions admet Ax = y ?", `A = ${M([[1,a],[2,2*a+ +(k===1)]])}, y = ${C([b,2*b+ +(k===0)])}`, labels[k], [...labels,"Exactement deux"], ["La seconde ligne est le double de la première, mais pas le second membre.","Le déterminant vaut 1 : la matrice est inversible.","La seconde équation est le double de la première. Il reste une inconnue libre."][k]);
  }),
  "matrix-kernel-imager": task("advanced", "Contrainte sur l’image", () => {
    const a=nz(), x=nz(), y=nz(), k=pick([0,nz()]);
    return yesno("Le vecteur b appartient-il à Im(A) ?", `A = ${M([[1,0],[0,1],[a,1]])}, b = ${C([x,y,a*x+y+k])}`, !k, `Toute image vérifie z = ${lin([a,1])}. Réciproquement, les deux premières coordonnées fournissent un antécédent si cette égalité est satisfaite.`);
  }),
  "system-solver": task("advanced", "Choisir un pivot", () => {
    const k=int(2,5), a=nz();
    return choice("Quelle opération annule le premier coefficient de la deuxième ligne sans changer la première ?", M([[a,1,nz()],[k*a,nz(),nz()]]), `L₂ ← L₂ − ${k}L₁`, [`L₂ ← L₂ + ${k}L₁`,`L₁ ← L₁ − ${k}L₂`,"L₂ ← L₂ − L₁"], `Le premier coefficient de L₂ vaut ${k} fois celui de L₁.`);
  }),
  "gauss-inverter": task("advanced", "Une ligne de l’inverse", () => {
    const a=nz(), b=nz(), i=int(0,1), A=mul(shear(a),transpose(shear(b)));
    return vector(`Quelle est la ligne ${i+1} de l’inverse de A ?`, `A = ${M(A)}`, [[1,-a],[-b,1+a*b]][i], `Résolvez LA = ${V(eye(2)[i])} pour la ligne inconnue L. Le déterminant vaut 1.`);
  }),
  "matrix-rank-reducer": task("advanced", "Nombre de pivots", () => {
    const a=nz(), n=int(1,3), A=mul([[1,0,0],[a,1,0],[1,a,1]],[[1,a,1],[0,+(n>1),+(n>1)*a],[0,0,+(n>2)]]);
    return bounded(3, number("Combien de pivots obtient-on par élimination ?", M(A), n, `Retirez ${a} fois la première ligne à la deuxième et une fois la première à la troisième. Achevez l’élimination avec la deuxième ligne : il reste ${n} pivot${n>1?"s":""}.`));
  }),
  "matrix-equivalence-classifier": task("advanced", "Équivalence et similitude", () => {
    const a=nz(), k=int(0,2), labels=["Semblables et équivalentes","Équivalentes seulement","Ni l’une ni l’autre"];
    return choice("Quelle relation lie A et B sur ℝ ?", `A = ${M([[a,nz()],[0,a]])}, B = ${M([[a,k?0:nz()],[0,k===2?0:a]])}`, labels[k], [...labels,"Semblables seulement"], ["Deux blocs de même valeur propre et de coefficients de liaison non nuls sont conjugués par une matrice diagonale.","Les rangs sont égaux, mais seule B est scalaire. Toute conjuguée de B reste égale à B.","Les rangs diffèrent, ce qui exclut déjà l’équivalence."][k]);
  }),
  "passage-matrix-forge": task("advanced", "Sens du changement de base", () => {
    const k=nz(), v=[nz(),nz()], inverse=int(0,1);
    return vector(`Quelles sont les coordonnées de x dans ${inverse?"B":"la base canonique"} ?`, `B = ((1 ; 0), ${V([k,1])})\n[x]_${inverse?"can":"B"} = ${V(v)}`, mv(shear(inverse?-k:k),v), inverse ? "On résout le système dont les colonnes sont les vecteurs de B." : "On combine les vecteurs de B avec les coefficients donnés.");
  }),
  "coordinate-transporter": task("advanced", "Deux bases obliques", () => {
    const [a,b]=distinct(), v=[nz(),nz()], poly=int(0,1);
    const base=(k:number)=>poly?`(1, ${polynomial([k,1])})`:`((1 ; 0), ${V([k,1])})`;
    return vector("Que vaut [u]_C ?", `B = ${base(a)}, C = ${base(b)}\n[u]_B = ${V(v)}`, mv(shear(a-b),v), `La deuxième coordonnée est inchangée. À la première, ajoutez ${a-b} fois la deuxième pour compenser le changement de base.`);
  }),
  "similarity-chamber": task("advanced", "Même trace et même déterminant", () => {
    const a=nz(), k=pick([0,nz()]), b=nz();
    return yesno("Ces matrices sont-elles semblables ?", `A = ${M([[a,b],[0,a]])}, B = ${M([[a,0],[k,a]])}`, !!k, k ? `Dans la base ((0 ; 1), ${V([frac(b,k),0])}), B a pour matrice A.` : "B est scalaire et reste inchangée dans toute base, contrairement à A.");
  }),
  "trace-observer": task("advanced", "Trace rectangulaire", () => {
    const a=randomMatrix(2,3), b=randomMatrix(3,2);
    return number("Que vaut la trace de BA ?", `A = ${M(a)}, B = ${M(b)}`, trace(mul(a,b)), `Les deux traces sont égales malgré les tailles différentes. Le plus petit produit est AB = ${M(mul(a,b))}.`);
  }),
  "permutation-signature": task("advanced", "Inversions et parité", () => {
    const p=shuffled([1,2,3,4,5]), n=p.reduce((s,x,i)=>s+p.slice(i+1).filter(y=>y<x).length,0);
    const label=(v:number,odd=v%2)=>`${v} inversion${v > 1 ? "s" : ""}, ${odd?"impaire":"paire"}`;
    return choice("Combien d’inversions et quelle parité ?", `Liste des images de 1 à 5 : ${V(p)}`, label(n), [label(n>8?n-1:n+1),label(n,1-n%2),label(n>8?n-2:n+2)], "Pour chaque image, comptez les images plus petites situées à droite. Additionnez ces comptes ; leur somme donne la parité.");
  }),
  "determinant-forge": task("advanced", "Deux facteurs de déterminant", () => {
    const a=nz(), b=pick([-2,2,3]), k=pick([-2,-3,2]), n=int(2,4);
    return number("Que vaut det(B) ?", `A est d’ordre ${n}, det(A) = ${a}.\nOn multiplie une ligne par ${b}, puis toute la matrice par ${k} pour obtenir B.`, a*b*k**n, `Le facteur lié à la ligne intervient une fois, celui de la matrice entière intervient ${n} fois, une par ligne.`);
  }),
  "cofactor-expander": task("advanced", "Variation d’un coefficient", () => {
    const a=randomMatrix(3), k=int(-4,-1), i=int(0,2), j=int(0,2), before=det(a), old=M(a);
    a[i][j]+=k;
    return number("Quelle est la variation det(B) − det(A) ?", `A = ${old}\nPour obtenir B, on retranche ${-k} au coefficient de ligne ${i+1} et colonne ${j+1}.`, det(a)-before, `Développez selon la ligne ${i+1}. Seul le terme modifié varie : multipliez le cofacteur signé ${(det(a)-before)/k} par ${k}.`);
  }),
  "vandermonde-adjugate": task("advanced", "Ordre des nœuds", () => {
    const [a,b]=distinct(), c=nz(), A=[a,b,c].map(x=>[1,x,x*x]);
    return number("Quel est le déterminant de Vandermonde ?", M(A), det(A), `Dans l’ordre des lignes, les différences deuxième moins premier, troisième moins premier et troisième moins deuxième valent ${b-a}, ${c-a} et ${c-b}. Prenez leur produit.`);
  }),
  "inner-product-tuner": task("advanced", "Produit scalaire pondéré", () => {
    const a=int(2,5), b=int(1,a-1), u=[nz(),nz()], v=[nz(),nz()];
    return number("Que vaut le produit scalaire de u et v ?", `⟨x, y⟩ = ${lin([a,b],["x₁y₁","x₂y₂"])}\nu = ${V(u)}, v = ${V(v)}`, a*u[0]*v[0]+b*u[1]*v[1], `Les deux contributions sont ${a*u[0]*v[0]} et ${b*u[1]*v[1]}. Additionnez-les.`);
  }),
  "schmidt-orthogonalizer": task("advanced", "Schmidt et orientation", () => {
    const k=pick([-3,-2,2,3]), s=pick([-1,1]), u=[1,k], v=[1,k+s], w=scale(s,[-k,1]);
    const unit=(x:number[])=>`⟬1¦√${1+k*k}⟭`+V(x);
    return choice("Quel est le deuxième vecteur normalisé obtenu par Gram-Schmidt dans le plan euclidien usuel ?", `u = ${V(u)}, v = ${V(v)}`, unit(w), [scale(-1,w),u,scale(-1,u)].map(unit), "Gardez la direction orthogonale à u dont le produit scalaire avec v est positif, puis divisez par sa norme.");
  }),
  "orthogonal-chamber": task("advanced", "Orthogonal en dimension variable", () => {
    const n=int(4,6), k=int(1,n-1), a=nz(), w=vec(n), b=pick([0,nz()]);
    for(let i=0;i<k;i++) w[i]=-a*w[n-1];
    w[k-1]+=b;
    return yesno("Le vecteur w appartient-il à F^{⊥} ?", `Dans ${R(n)} euclidien usuel, F est engendré par les ${lin([1,a],["e_i","e_"+n])} pour 1 ≤ i ≤ ${k} (base canonique).\nw = ${V(w)}`, !b, `Vérifiez les ${k} produits scalaires : le dernier vaut ${b} et tous les précédents sont nuls.`);
  }),
  "metric-projector": task("advanced", "Même image, deux projections", () => {
    const a=nz(), x=nz(), y=pick([0,nz()]);
    return yesno("Les projections de w sur l’axe horizontal coïncident-elles ?", `Dans le plan euclidien usuel, w = ${V([x,y])}.\nOn projette orthogonalement puis, séparément, parallèlement à ${V([a,1])}.`, !y, `On obtient respectivement ${V([x,0])} et ${V([x-a*y,0])}.`);
  }),
  "finite-sum-assembler": task("advanced", "Somme de trois droites", () => {
    const a=nz(), k=int(0,1);
    return yesno("La somme des trois droites de ℝ³ est-elle directe ?", `Leurs directeurs sont ${V([1,a,0])}, ${V([1,a+1,0])} et ${V([2,2*a+1,k])}.`, !!k, k ? "Les deux premiers engendrent le plan z = 0. Le troisième en sort." : "Les trois droites sont distinctes mais le troisième directeur est la somme des deux premiers.");
  }),
  "stable-subspace-chamber": task("advanced", "Restriction à un sous-espace stable", () => {
    const a=nz(), n=int(3,4), k=int(2,n-1), link=int(0,1), A=jordan(n,a,link);
    return bounded(k, number("Quel est le degré du polynôme minimal de la restriction de A à F ?", `A = ${M(A)}\nF est engendré par les ${k} premiers vecteurs canoniques.`, link?k:1, `Le polynôme caractéristique de la restriction est ${root(a)}^{${k}}. ${link?"Le bloc unique impose le même polynôme minimal.":"La restriction est scalaire : son minimal est de degré 1."}`), 1);
  }),
  "commutation-coupler": task("advanced", "Stabilité et commutation", () => {
    const a=nz(), k=pick([0,nz()]);
    return yesno("B stabilise Ker(A). Commute-t-elle avec A ?", `A = ${M(diag([0,a]))}, B = ${M([[nz(),k],[0,nz()]])}`, !k, `La première colonne assure la stabilité du noyau. En position (1 ; 2), AB vaut 0 et BA vaut ${k*a}. Les autres coefficients coïncident.`);
  }),
  "block-matrix-engine": task("advanced", "Transvection par blocs", () => {
    const p=int(2,3), q=5-p, k=nz(), B=randomMatrix(p,q);
    return matrix("Quel est le bloc supérieur droit de la puissance indiquée ?", `T = ${M([["I_"+p,"B"],["0","I_"+q]])}, B = ${M(B)}\nPuissance : T^{${k}}`, times(k,B), `Pour N = T − I, on a N² = 0. Pour tout entier relatif k, T^k = I + kN, donc le bloc demandé vaut ${k}B.`);
  }),
  "spectral-chamber": task("advanced", "Fusion spectrale", () => {
    const a=int(1,4), b=a+int(1,3), k=pick([0,2*a,1]);
    const values=[a,-a,b].map(x=>x*x+k*x);
    return bounded(3, number("Combien de valeurs propres distinctes possède P(A) sur ℝ ?", `A = ${M(diag([a,-a,b]))}\nP(X) = ${polynomial([0,k,1])}`, new Set(values).size, `En appliquant P aux coefficients diagonaux, on obtient ${V(values)}. Ne comptez chaque valeur qu’une fois.`), 2);
  }),
  "eigenspace-extractor": task("advanced", "Reconnaître une direction propre", () => {
    const a=nz(), [b,c]=distinct(), A=[[b,a*(c-b)],[0,c]];
    return choice(`Quel vecteur non nul est propre pour la valeur ${c} ?`, `A = ${M(A)}`, V([a,1]), [V([1,0]),V([-a,1]),V([0,1])], `La première équation de Av = ${c}v donne x = ${lin([a],["y"])}.`);
  }),
  "characteristic-tracer": task("advanced", "Coefficient en ordre trois", () => {
    const A=randomMatrix(3), constant=int(0,1);
    A[0][2]=nz(); A[2][0]=nz();
    return number(`Quel est le ${constant?"terme constant":"coefficient de X²"} de χ_A ?`, `A = ${M(A)}, χ_A(X) = det(XI − A)`, constant?-det(A):-trace(A), constant ? `Évaluez en zéro : det(−A) = −det(A) = ${-det(A)}.` : `Le coefficient sous-dominant est l’opposé de la trace, soit ${-trace(A)}.`);
  }),
  "multiplicity-gauge": task("advanced", "Spectre réel incomplet", () => {
    const a=nz(), n=int(4,6), m=pick([n,n-1,n-2,n-3]);
    return yesno(`La multiplicité algébrique de ${a} peut-elle être ${m} ?`, `A est réelle d’ordre ${n}. Sa seule valeur propre réelle est ${a}.`, m>0 && (n-m)%2===0, "La multiplicité doit être positive. Le degré restant est pair car les racines non réelles viennent par paires conjuguées. Des blocs de rotation d’un quart de tour réalisent ces paires.");
  }),
  "diagonalizer": task("advanced", "Puissance en base propre", () => {
    const [a,b]=distinct(), k=nz(), n=int(2,4);
    return number(`Que vaut le coefficient de ligne 1 et colonne 2 de A^{${n}} ?`, `A = ${M([[a,k*(b-a)],[0,b]])}`, k*(b**n-a**n), `Une base propre est ((1 ; 0), ${V([k,1])}). Conjuguez la diagonale des puissances par sa matrice de passage : le coefficient vaut ${k} fois la seconde puissance moins ${k} fois la première.`);
  }),
  "triangularizer": task("advanced", "Changer de corps", () => {
    const a=nz(), b=nz(), real=int(0,1);
    return binary("Sur quels corps A est-elle trigonalisable ?", `A = ${M([[a,b],[real?b:-b,a]])}`, real?"Sur ℝ et sur ℂ":"Sur ℂ uniquement",real?"Sur ℂ uniquement":"Sur ℝ et sur ℂ", `χ_A(X) = ${polynomial([a*a+(real?-1:1)*b*b,-2*a,1])}. ${real?"Ses deux racines sont réelles.":"Son discriminant est négatif."} La trigonalisation équivaut à la scission.`);
  }),
  "nilpotence-chamber": task("advanced", "Noyaux successifs", () => {
    const a=int(3,6), b=int(2,4), k=int(2,a-1);
    return bounded(a+b, number(`Que vaut dim Ker(N^{${k}}) ?`, `N est la somme directe de deux blocs de Jordan nilpotents de tailles ${a} et ${b}.`, k+Math.min(b,k), `Chaque bloc contribue au minimum de sa taille et de l’exposant, soit ${k} et ${Math.min(b,k)}.`));
  }),
  "spectral-invariant-balance": task("advanced", "Trace et multiplicités", () => {
    const [a,b]=distinct(), m=int(2,4), n=int(2,4), k=int(2,3);
    return number(`Que vaut tr(A^{${k}}) ?`, `χ_A(X) = ${root(a)}^{${m}}${root(b)}^{${n}}`, m*a**k+n*b**k, `Même si A n’est pas diagonalisable, une forme triangulaire donne ${m} fois ${a**k} et ${n} fois ${b**k} sur la diagonale de la puissance.`);
  }),
  "polynomial-evaluator": task("advanced", "Annuler ou être minimal", () => {
    const a=nz(), n=int(2,4), k=int(n-1,n+1), labels=["Non annulateur","Minimal","Annulateur non minimal"];
    return choice("Comment classer P pour A ?", `A = ${M(jordan(n,a))}\nP(X) = ${root(a)}${k===1?"":"^{"+k+"}"}`, labels[1+k-n], [...labels,"Aucune de ces réponses"], `Le bloc a taille ${n}. La première puissance de (${shifted(a)}) qui s’annule est celle d’exposant ${n}.`);
  }),
  "minimal-extractor": task("advanced", "Minimal et somme directe", () => {
    const a=nz(), b=pick([a,a+1]), n=int(2,4), m=int(2,4);
    return bounded(m+n, number("Quel est le degré du polynôme minimal de u ?", `u est somme directe de deux endomorphismes de polynômes minimaux\n${root(a)}^{${n}} et ${root(b)}^{${m}}.`, a===b?Math.max(n,m):n+m, "Le minimal est le PPCM des deux minimaux. Pour chaque facteur irréductible, on conserve le plus grand exposant."), 1);
  }),
  "cayley-hamilton-forge": task("advanced", "Isoler un terme", () => {
    const a=nz(), b=nz(), c=nz();
    return number("Quel coefficient λ complète l’identité de Cayley-Hamilton ?", `χ_A(X) = ${polynomial([a,b,c,1])}\n${lin([1,c],["A³","A²"])} = λA ${a>0?"−":"+"} ${lin([Math.abs(a)],["I"])}`, -b, `Dans χ_A(A) = 0, on transpose les deux derniers termes. Le coefficient de A devient ${-b}.`);
  }),
  "characteristic-decomposer": task("advanced", "Même polynôme caractéristique", () => {
    const a=nz(), n=int(2,4), k=pick([0,nz()]);
    return yesno("A et B ont-elles des espaces propres de même dimension pour leur unique valeur propre ?", `A = ${M(jordan(n,a,k))}\nB = ${M(diag(Array(n).fill(a)))}`, !k, `Le sous-espace caractéristique est tout l’espace pour chacune. L’espace propre de B est de dimension ${n}, celui de A de dimension ${k?1:n}.`);
  }),
  "orthogonal-matrix-gate": task("advanced", "Orientation imposée", () => {
    const [a,b,c]=pick([[3,4,5],[5,12,13],[8,15,17]]), s=pick([-1,1]), v=[a,s*b], d=pick([-1,1]);
    return vector("Quel est le vecteur w ?", `Q est orthogonale, det(Q) = ${d}.\nSes colonnes sont ${frac(1,c)}${C(v)} et ${frac(1,c)}w.`, scale(d,[-s*b,a]), "Le quart de tour direct donne la seconde colonne pour le déterminant 1. Prenez son opposée pour le déterminant −1.", true);
  }),
  "isometry-forge": task("advanced", "Polarisation d’une isométrie", () => {
    const a=int(2,5), b=nz(), k=nz();
    return number("Que vaut ⟨f(u), f(v)⟩ ?", `f est linéaire et conserve les distances euclidiennes.\n‖u‖² = ${a*a}, ‖v‖² = ${k*k+b*b}, ‖u − v‖² = ${(a-k)**2+b*b}`, a*k, "Comme f fixe zéro, elle conserve les normes. Additionnez les carrés des normes et retranchez le carré de la distance, puis divisez par deux.");
  }),
  "plane-rotation-engine": task("advanced", "Réflexion d’axe oblique", () => {
    const k=nz(), d=1+k*k;
    return matrix("Quelle est la matrice B ?", `Dans le plan euclidien usuel, S est la réflexion d’axe Vect(${V([1,k])}).\nB = ${d} Mat_{can}(S)`, [[1-k*k,2*k],[2*k,k*k-1]], "Si u dirige l’axe, la réflexion vaut deux fois la projection sur u moins l’identité. Le facteur donné élimine le dénominateur.");
  }),
  "isometry-reducer": task("advanced", "Axe orienté et angle", () => {
    const i=int(0,2), s=pick([-1,1]), A=diag([0,0,0]), j=(i+1)%3, k=(i+2)%3;
    A[i][i]=1; A[k][j]=s; A[j][k]=-s;
    const label=(n:number,t:number)=>`Axe e_${n+1}, angle ${t<0?"−":""}⟬π¦2⟭`;
    return choice("Quel axe orienté et quel angle décrivent cette rotation ?", `Dans une base orthonormée directe : A = ${M(A)}`, label(i,s), [label(i,-s),label(j,s),label(k,-s)], `Le vecteur e_${i+1} est fixé. L’image de e_${j+1} est ${s<0?"−":""}e_${k+1}, ce qui fixe le sens du quart de tour.`);
  }),
  "adjoint-chamber": task("advanced", "Adjoint et matrice de Gram", () => {
    const k=nz(), A=randomMatrix(), G=[[1,k],[k,1+k*k]], inv=[[1+k*k,-k],[-k,1]];
    return matrix("Quelle est la matrice de l’adjoint de u dans B ?", `Mat_B(u) = ${M(A)}\nMatrice de Gram de B : G = ${M(G)}`, mul(inv,mul(transpose(A),G)), "L’identité de l’adjoint donne GA^* = AᵀG. Multipliez à gauche par l’inverse de G.");
  }),
  "self-adjoint-symmetrizer": task("advanced", "Orthogonalité forcée", () => {
    const a=nz(), b=pick([a,a+1]), n=int(2,4);
    return yesno("Les vecteurs propres u et v sont-ils nécessairement orthogonaux ?", `A est symétrique réelle, χ_A(X) = ${root(a)}^{${n}}${root(a+1)}.\nAu = ${lin([a],["u"])}, Av = ${lin([b],["v"])}`, a!==b, a!==b ? "L’auto-adjonction impose l’orthogonalité des espaces propres associés à des valeurs distinctes." : "Dans un même espace propre de dimension au moins deux, on peut choisir deux directions non orthogonales.");
  }),
  "orthogonal-diagonalizer": task("advanced", "Extremum sur une sphère", () => {
    const [a,b]=distinct(), r=int(2,4), max=int(0,1);
    return number(`Quel est le ${max?"maximum":"minimum"} de xᵀAx ?`, `A = Q${M(diag([a,b]))}Qᵀ, Q orthogonale.\n‖x‖ = ${r}`, r*r*(max?Math.max(a,b):Math.min(a,b)), `Dans la base propre orthonormée, les carrés des coordonnées ont pour somme ${r*r}. L’extremum est atteint dans une direction propre de valeur extrême.`);
  }),
  "positivity-analyzer": task("advanced", "Frontière de positivité", () => {
    const k=nz(), t=int(-1,1), labels=["Indéfinie","Positive non définie","Définie positive"];
    return choice("Comment classer cette matrice symétrique ?", M([[1,k],[k,k*k+t]]), labels[1+t], [...labels,"Définie négative"], `En complétant le carré, on obtient (${lin([1,k])})²${t===0?"":t>0?" + y²":" − y²"}. Le signe du terme restant permet de conclure.`);
  }),
};
