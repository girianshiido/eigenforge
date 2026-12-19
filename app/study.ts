import { INSTRUMENTS } from "./game-economy.ts";
import { workshopRoutes, type Route } from "./adaptive-practice.ts";
import type { GameState } from "./save-state.ts";
import type { Question } from "./question-generator.ts";
import { CONFIRM_AFTER, recordQuestionAnswer, recordQuestionShown, variantOf, type PracticeHistory } from "./question-review.ts";
import { advanced } from "./workshop-exercises/advanced.ts";
import { workshopQuestion } from "./workshop-exercises/index.ts";
import { choice, int, M, number, nz, pick, type Draft } from "./workshop-exercises/core.ts";

export type Session = { kind: "review" | "advanced" | "final"; questions: Question[] };
export function advancedQuestion(index: number) {
  const task = advanced[INSTRUMENTS[index].id];
  return workshopQuestion(index, task, task.generate());
}

export function report(history: PracticeHistory, tasks = workshopRoutes) {
  const confirmed = tasks.filter(r => history.skills[r.key]?.status === "confirmed").length;
  const passed = tasks.filter(r => history.skills[r.key]?.status === "passed").length;
  return { confirmed, succeeded: confirmed + passed, total: tasks.length };
}

export function reviewGroups(history: PracticeHistory, tasks: Route[]) {
  const byAge = [...tasks].sort((a,b) => (history.skills[a.key]?.lastSeen ?? 0) - (history.skills[b.key]?.lastSeen ?? 0));
  return [
    { label: "À revoir", pool: byAge.filter(r => history.skills[r.key]?.status === "review") },
    { label: "Inédits", pool: byAge.filter(r => !history.skills[r.key]) },
    { label: "À confirmer", pool: byAge.filter(r => {
      const p = history.skills[r.key];
      return p?.status === "passed" && history.answered - p.firstSuccess >= (r.recall ? 30 : CONFIRM_AFTER);
    }) },
  ].filter(g => g.pool.length);
}

export function reviewSession(history: PracticeHistory, tasks: Route[]): Session {
  const questions = tasks.slice(0,5).map(r => {
    let q = r.generate(3, history);
    for (let n=0; n<10 && !r.recall && variantOf(q) === history.skills[r.key]?.variant; n++) {
      q = r.generate(3, history);
    }
    return q;
  });
  return { kind: "review", questions };
}

// The parameter is resolved in step 1. Later steps use the actual matrix,
// never the learner's selection, so one mistake does not propagate.
export function finalSession(): Session {
  const b = nz(), d = Math.abs(b), shift = int(1,4);
  const a = pick([-d-1,-d,0,d,d+1,d+2]);
  const A = M([[a,b],[b,a]]);
  const unit = "⟬1¦√2⟭";
  const v = (s:number) => unit + "(1 ; " + s + ")";
  const pair = (s:number) => `(${v(s)}, ${v(-s)})`;
  const labels = ["Définie négative", "Négative non définie", "Indéfinie", "Positive non définie", "Définie positive"];
  const classification = a < -d ? 0 : a === -d ? 1 : a < d ? 2 : a === d ? 3 : 4;
  const steps: Draft[] = [
    number("Pour quelle valeur de t la matrice est-elle symétrique ?",
      "A = " + M([[a,b],["t + " + shift,a]]), b-shift,
      `Il faut égaler les deux coefficients hors diagonale : t + ${shift} = ${b}.`),
    choice("Quelle base propre orthonormée place la plus grande valeur propre en premier ?",
      "A = " + A, pair(Math.sign(b)),
      [pair(-Math.sign(b)), "((1 ; 1), (1 ; −1))", "((1 ; 0), (0 ; 1))"],
      `Les directions (1 ; 1) et (1 ; −1) donnent respectivement ${a+b} et ${a-b}. Divisez les deux vecteurs par √2 et rangez-les dans l’ordre demandé.`),
    choice("Quelle est la nature de la forme quadratique xᵀAx ?",
      "A = " + A, labels[classification], labels.filter((_,i) => i !== classification && i !== (classification < 2 ? 3 : 1)),
      `Les valeurs propres sont ${a+d} et ${a-d}. Leur signe donne la classification ; une valeur nulle exclut le caractère défini.`),
  ];
  return { kind: "final", questions: steps.map((draft,i) =>
    workshopQuestion(INSTRUMENTS.length-1, { id: "final-"+i, label: "Synthèse spectrale" }, draft)) };
}

// Atlas sessions do not settle an anomaly or grant economic rewards.
export function recordStudy(s: GameState, session: Session, step: number, answers: number[]): GameState {
  const q = session.questions[step];
  const correct = q.choices[answers[step]].correct;
  if (session.kind === "review") {
    return { ...s, questionHistory: recordQuestionAnswer(recordQuestionShown(s.questionHistory, q), q, correct) };
  }
  if (session.kind === "advanced" && correct && !s.advancedSolved.includes(q.workshopId!)) {
    return { ...s, advancedSolved: [...s.advancedSolved, q.workshopId!] };
  }
  if (session.kind === "final" && step === session.questions.length - 1) {
    const score = session.questions.filter((item,i) => item.choices[answers[i]].correct).length;
    return { ...s, finalBest: Math.max(s.finalBest ?? 0, score) };
  }
  return s;
}
