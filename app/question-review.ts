type RecallProgress = {
  lastSeen: number;
  successes: number;
  lastResult?: "correct" | "incorrect";
};

export type SkillResult = "review" | "passed" | "confirmed";
export type SkillProgress = {
  status: SkillResult;
  lastSeen: number;
  firstSuccess: number;
  variant: string;
};

export type PracticeHistory = {
  answered: number;
  skills: Record<string, SkillProgress>;
  shown: number;
  recall: Record<string, RecallProgress>;
};

type ReviewQuestion = {
  recallKey?: string; workshopId?: string; familyId?: string; taskKind?: string;
  formula?: string; prompt?: string; choices?: { text: string }[];
};

export function skillKey(q: ReviewQuestion) {
  const family = q.workshopId ?? (q.familyId && "legacy:" + q.familyId);
  return family && q.taskKind ? family + "/" + q.taskKind : undefined;
}

// Ignore the random id and button order. Some exercises present the data
// only in the options (e.g. finding a basis), so retain those as well.
export function variantOf(q: ReviewQuestion) {
  const options = q.taskKind === "recognize-basis" || q.taskKind === "missing-direction";
  return JSON.stringify([q.prompt, q.formula, options ? q.choices?.map(c => c.text).sort() : null]);
}

export const CONFIRM_AFTER = 5;
export const SKILL_LABELS = {
  unseen: "Inédit", review: "À revoir", passed: "Réussi", confirmed: "Confirmé",
};

export function emptyPracticeHistory(): PracticeHistory {
  return { shown: 0, answered: 0, skills: {}, recall: {} };
}

export function restorePracticeHistory(value: unknown): PracticeHistory {
  if (!value || typeof value !== "object") return emptyPracticeHistory();
  const saved = value as Partial<PracticeHistory>;
  const shown = Math.max(0, Math.floor(Number(saved.shown) || 0));
  const recall: Record<string, RecallProgress> = {};
  if (saved.recall && typeof saved.recall === "object") {
    for (const [key, progress] of Object.entries(saved.recall)) {
      if (!progress || typeof progress !== "object") continue;
      recall[key] = {
        lastSeen: Math.min(shown, Math.max(0, Math.floor(Number(progress.lastSeen) || 0))),
        successes: Math.min(6, Math.max(0, Math.floor(Number(progress.successes) || 0))),
        lastResult: progress.lastResult === "correct" || progress.lastResult === "incorrect"
          ? progress.lastResult : undefined,
      };
    }
  }
  const answered = Number.isSafeInteger(saved.answered) ? Math.min(shown, Math.max(0, saved.answered!)) : 0;
  const skills: PracticeHistory["skills"] = {};
  for (const [key, p] of Object.entries(saved.skills ?? {})) {
    if (!/^(legacy:)?[a-z0-9-]+\/[a-z0-9-]+$/.test(key) || !p ||
        !["review", "passed", "confirmed"].includes(p.status) ||
        typeof p.variant !== "string" || p.variant.length > 5000) continue;
    skills[key] = {
      status: p.status, variant: p.variant,
      lastSeen: Math.min(shown, Math.max(0, Number(p.lastSeen) || 0)),
      firstSuccess: Math.min(answered, Math.max(0, Number(p.firstSuccess) || 0)),
    };
  }
  return { shown, recall, answered, skills };
}

export function recallWeight(key: string, history?: PracticeHistory) {
  const progress = history?.recall[key];
  if (!progress) return 0.2;
  const spacing = progress.lastResult === "correct"
    ? Math.min(160, 30 * 2 ** Math.max(0, progress.successes - 1)) : 8;
  if ((history?.shown ?? 0) - progress.lastSeen < spacing) return 0;
  return progress.lastResult === "correct" ? 0.06
    : progress.lastResult === "incorrect" ? 0.35 : 0.15;
}

export function recordQuestionShown(history: PracticeHistory, question: ReviewQuestion): PracticeHistory {
  const shown = history.shown + 1;
  if (!question.recallKey) return { ...history, shown };
  const previous = history.recall[question.recallKey];
  return {
    ...history, shown,
    recall: {
      ...history.recall,
      [question.recallKey]: { ...previous, successes: previous?.successes ?? 0, lastSeen: shown },
    },
  };
}

export function recordQuestionAnswer(history: PracticeHistory, question: ReviewQuestion, correct: boolean, skipped = false): PracticeHistory {
  const key = skillKey(question);
  const answered = history.answered + Number(!skipped);
  history = { ...history, answered };
  if (key) {
    const old = history.skills[key];
    const variant = variantOf(question);
    const passed = old && old.status !== "review";
    // A fixed course fact can be confirmed only after its longer recall delay.
    const delayed = passed && answered - old.firstSuccess > CONFIRM_AFTER;
    const confirmed = old?.status === "confirmed" || (delayed &&
      (variant !== old.variant || (!!question.recallKey && answered - old.firstSuccess > 30)));
    const status = !correct ? "review" : confirmed ? "confirmed" : "passed";
    const progress = {
      status, lastSeen: history.shown,
      firstSuccess: correct && passed ? old.firstSuccess : answered,
      variant: status === "passed" && passed ? old.variant : variant,
    } satisfies SkillProgress;
    history.skills = { ...history.skills, [key]: progress };
  }
  if (!question.recallKey) return history;
  const previous = history.recall[question.recallKey];
  return {
    ...history,
    recall: {
      ...history.recall,
      [question.recallKey]: {
        lastSeen: previous?.lastSeen ?? history.shown,
        successes: correct ? Math.min(6, (previous?.successes ?? 0) + 1) : 0,
        lastResult: correct ? "correct" : "incorrect",
      },
    },
  };
}
