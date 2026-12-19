import type { GameState } from "./save-state.ts";
import { applyEconomicAnswer, eligibleGateTask, pendingGate } from "./economy-state.ts";
import { WORKSHOP_TASKS, WORKSHOP_EXERCISE_FAMILIES, LEGACY_EXERCISE_FAMILIES, legacyRoutes, legacyQuestion, type Question } from "./question-generator.ts";
import { recallWeight, skillKey, variantOf, recordQuestionAnswer, type PracticeHistory } from "./question-review.ts";

export type Route = {
  index: number; key: string; label: string; workshop?: string; task: string;
  sector: Question["sector"]; recall?: string;
  generate: (dimension: number, history: PracticeHistory) => Question;
};

export const workshopRoutes: Route[] = WORKSHOP_EXERCISE_FAMILIES.flatMap(f => {
  const workshop = f.workshopId!;
  return WORKSHOP_TASKS[workshop].map(t => ({
    index: f.minInstrument, key: workshop + "/" + t.id, workshop, task: t.id,
    label: t.label, sector: f.sector,
    recall: t.recall ? "workshop:" + workshop + ":" + t.id : undefined,
    generate: () => f.generateTask!(t.id),
  }));
});
export const routes: Route[] = [...workshopRoutes, ...LEGACY_EXERCISE_FAMILIES.flatMap(f =>
  legacyRoutes(f.id).map(t => ({
    index: f.minInstrument, key: "legacy:" + f.id + "/" + t.id,
    task: t.id, label: f.label, sector: f.sector, recall: t.recallKey,
    generate: (dim: number, history: PracticeHistory) => legacyQuestion(f.id, t.mode, dim, history),
  })),
)];
const byKey = new Map(routes.map(r => [r.key, r]));

export function restorePending(q: Question | null | undefined, instruments: number[]) {
  if (!q || typeof q !== "object" || typeof q.taskKind !== "string" ||
      (q.workshopId !== undefined && typeof q.workshopId !== "string") ||
      (q.familyId !== undefined && typeof q.familyId !== "string") ||
      (q.recallKey !== undefined && typeof q.recallKey !== "string")) return null;
  const route = byKey.get(skillKey(q) ?? "");
  if (!route || route.sector !== q.sector || route.workshop !== q.workshopId ||
      (route.index >= 0 && !instruments[route.index]) ||
      ![q.id,q.eyebrow,q.prompt,q.formula,q.explanation,q.geometry,q.trap].every(t => typeof t === "string" && t.length <= 5000) ||
      !Array.isArray(q.choices) || q.choices.length < 2 || q.choices.length > 4 ||
      !q.choices.every(c => c && typeof c.text === "string" && typeof c.correct === "boolean") ||
      q.choices.filter(c => c.correct).length !== 1) return null;
  return q;
}

function pick(pool: Route[], h: PracticeHistory) {
  // Prefer unseen work and then the oldest attempts, with random ties.
  const oldest = Math.min(...pool.map(r => h.skills[r.key]?.lastSeen ?? 0));
  const candidates = pool.filter(r => (h.skills[r.key]?.lastSeen ?? 0) <= oldest + (oldest ? 3 : 0));
  const weights: number[] = candidates.map(r => r.recall ? recallWeight(r.recall, h) : 1);
  let roll = Math.random() * weights.reduce((sum, w) => sum + w, 0);
  return candidates.find((_, i) => (roll -= weights[i]) < 0) ?? candidates[0];
}

export function drawQuestion(s: GameState, dimension: number): Question {
  if (s.pendingQuestion) return s.pendingQuestion;
  const h = s.questionHistory;
  const gate = pendingGate(s);
  const cycle = Math.floor(s.instruments.findLastIndex(n => n > 0) / 4);
  const available = routes.filter(r => (r.index < 0 || s.instruments[r.index] > 0) &&
    (!r.recall || recallWeight(r.recall, h) > 0));
  const targets = gate ? available.filter(r => r.workshop && eligibleGateTask(s, gate, r.workshop, r.task)) : [];
  const pool = targets.length ? targets : available;
  const spaced = pool.filter(r => {
    const p = h.skills[r.key];
    return !p || h.shown - p.lastSeen >= (p.status === "review" ? 2 : 1);
  });
  const ready = spaced.length ? spaced : pool;
  const review = ready.filter(r => h.skills[r.key]?.status === "review");
  const regular = ready.filter(r => h.skills[r.key]?.status !== "review");
  const current = regular.filter(r => r.workshop && Math.floor(r.index / 4) === cycle);
  const past = regular.filter(r => !r.workshop || Math.floor(r.index / 4) !== cycle);
  const groups = [{ weight: 5, set: current }, { weight: 3, set: review }, { weight: 2, set: past }]
    .filter(g => g.set.length);
  let roll = Math.random() * groups.reduce((sum,g) => sum + g.weight, 0);
  const selected = pick((groups.find(g => (roll -= g.weight) < 0) ?? groups[0]).set, h);
  let q = selected.generate(dimension, h);
  for (let i=0; i<5 && !q.recallKey && variantOf(q) === h.skills[selected.key]?.variant; i++) {
    q = selected.generate(dimension, h);
  }
  return q;
}

export function finishPractice(s: GameState, index: number | null, now: number): GameState {
  const q = s.pendingQuestion;
  if (!q || (index !== null && !q.choices[index])) return s;
  const correct = index !== null && q.choices[index].correct;
  return {
    ...(index === null ? { ...s, streak: 0 } : applyEconomicAnswer(s, q, correct, now)),
    pendingQuestion: null,
    anomalies: Math.max(0, s.anomalies - 1),
    nextAnomalyAt: correct ? s.nextAnomalyAt : Math.min(s.nextAnomalyAt, now + 30000),
    correctAnswers: s.correctAnswers + Number(correct),
    questionHistory: recordQuestionAnswer(s.questionHistory, q, correct, index === null),
  };
}
