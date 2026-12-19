import { restorePending, workshopRoutes } from "./adaptive-practice.ts";
import type { Question } from "./question-generator.ts";
import { INSTRUMENTS, INVARIANT_PROTOCOLS, frontierCycle, basisChangeGain } from "./game-economy.ts";
import { LEGACY_INSTRUMENT_IDS, INVARIANT_PROTOCOLS as LEGACY_PROTOCOLS, WORKSHOP_MODULES, legacyWorkshopModules, workshopMasteryThreshold } from "./game-balance.ts";
import { restoreWallet, type PurchaseRecord } from "./economy-state.ts";
import { emptyPracticeHistory, restorePracticeHistory, type PracticeHistory } from "./question-review.ts";
type Sector = "vectors" | "bases" | "applications" | "matrices";

export type GameState = {
  saveVersion: number;
  coordinates: number;
  coordinatesWhole: string;
  coordinatesFraction: number;
  runTotal: number;
  allTime: number;
  instruments: number[];
  instrumentIds: string[];
  instrumentModules: number[][];
  instrumentMasteries: number[];
  mastery: Record<Sector, number>;
  pendingQuestion: Question | null;
  questionHistory: PracticeHistory;
  advancedSolved: string[];
  finalBest: number | null;
  correctAnswers: number;
  anomalies: number;
  nextAnomalyAt: number;
  resonance: number;
  invariants: number;
  totalInvariants: number;
  protocols: number[];
  highestWorkshop: number;
  archivedHighest: number;
  guaranteedGain: number;
  entryTasks: string[];
  archivedUnits: number[];
  reservePercent: number;
  purchaseHistory: PurchaseRecord[];
  frontierResets: number;
  gateValidations: Record<string, string[]>;
  streak: number;
  boostUntil: number;
  nextAutomaticAt: number;
  automationEnabled: boolean[];
  lastTick: number;
};

export const INITIAL_STATE: GameState = {
  saveVersion: 3,
  coordinates: 0,
  coordinatesWhole: "0",
  coordinatesFraction: 0,
  runTotal: 0,
  allTime: 0,
  instruments: INSTRUMENTS.map(() => 0),
  instrumentIds: INSTRUMENTS.map((instrument) => instrument.id),
  instrumentModules: INSTRUMENTS.map(() =>
    WORKSHOP_MODULES.map(() => 0),
  ),
  instrumentMasteries: INSTRUMENTS.map(() => 0),
  mastery: { vectors: 0, bases: 0, applications: 0, matrices: 0 },
  pendingQuestion: null,
  questionHistory: emptyPracticeHistory(),
  advancedSolved: [],
  finalBest: null,
  correctAnswers: 0,
  anomalies: 0,
  nextAnomalyAt: 0,
  resonance: 0,
  invariants: 0,
  totalInvariants: 0,
  protocols: INVARIANT_PROTOCOLS.map(() => 0),
  highestWorkshop: -1,
  archivedHighest: -1,
  guaranteedGain: 0,
  entryTasks: [],
  archivedUnits: INSTRUMENTS.map(() => 0),
  reservePercent: 20,
  purchaseHistory: [],
  frontierResets: 0,
  gateValidations: {},
  streak: 0,
  boostUntil: 0,
  nextAutomaticAt: 0,
  automationEnabled: [true, true],
  lastTick: 0,
};

export function restoreState(raw: string | null): GameState {
  if (!raw) return { ...INITIAL_STATE, lastTick: Date.now(), nextAnomalyAt: Date.now() + 8000 };
  try {
    const saved = JSON.parse(raw) as Partial<GameState>;
    const savedInstrumentIds =
      Array.isArray(saved.instrumentIds) &&
      saved.instrumentIds.length === saved.instruments?.length
        ? saved.instrumentIds
        : [...LEGACY_INSTRUMENT_IDS];
    const savedIndexById = new Map(
      savedInstrumentIds.map((id, index) => [id, index]),
    );
    const instruments = INSTRUMENTS.map((instrument) =>
      Math.min(10_000, Math.max(
        0,
        Math.floor(Number(
          saved.instruments?.[savedIndexById.get(instrument.id) ?? -1],
        ) || 0),
      )),
    );
    // Les anciennes versions autorisaient parfois un atelier avancé sans son
    // prédécesseur. La migration rétablit une chaîne structurelle cohérente.
    for (let index = instruments.length - 1; index > 0; index -= 1) {
      if (instruments[index] > 0) {
        instruments[index - 1] = Math.max(1, instruments[index - 1]);
      }
    }
    const hasSavedModules = Array.isArray(saved.instrumentModules);
    const instrumentModules = INSTRUMENTS.map((instrument, currentIndex) =>
      WORKSHOP_MODULES.map((__, moduleIndex) => {
        const savedIndex = savedIndexById.get(instrument.id) ?? -1;
        if (hasSavedModules) {
          return (saved.instrumentModules?.[savedIndex]?.[moduleIndex] ?? 0) >
            0
            ? 1
            : 0;
        }
        // Les anciens paliers automatiques donnaient ×2 aux niveaux 10, 25 et
        // 50. Cette migration conserve exactement ces bonus dans les parties
        // existantes, sans offrir automatiquement les nouveaux modules ensuite.
        return legacyWorkshopModules(instruments[currentIndex])[moduleIndex];
      }),
    );
    const instrumentMasteries = INSTRUMENTS.map((instrument, index) => {
      const savedIndex = savedIndexById.get(instrument.id) ?? -1;
      const savedRank = Math.max(
        0,
        Math.floor(Number(saved.instrumentMasteries?.[savedIndex]) || 0),
      );
      let supportedRank = 0;
      while (
        supportedRank < savedRank &&
        instruments[index] >= workshopMasteryThreshold(supportedRank)
      ) {
        supportedRank += 1;
      }
      return supportedRank;
    });
    // Old levels beyond the new catalogue are reimbursed at their original
    // point price; earned points and retained levels are not confiscated.
    const refund = saved.saveVersion === 3 ? 0 : LEGACY_PROTOCOLS.reduce((sum, p, i) => {
      const oldLevel = Math.min(p.maxLevel, Math.max(0, Math.floor(Number(saved.protocols?.[i]) || 0)));
      let amount = 0;
      for (let level = INVARIANT_PROTOCOLS[i].maxLevel; level < oldLevel; level++) amount += p.baseCost + p.costStep * level;
      return sum + amount;
    }, 0);
    const highestWorkshop = Math.max(instruments.findLastIndex(n => n > 0),
      Number.isFinite(saved.highestWorkshop) ? Math.min(67, Math.floor(saved.highestWorkshop!)) : -1);
    const cycle = frontierCycle(highestWorkshop);
    const repeats = saved.saveVersion === 3 && Number.isSafeInteger(saved.frontierResets)
      ? Math.max(0, saved.frontierResets!) : 0;
    // Keep an already advertised V2 gain on the first load under the new scale.
    const legacyQuote = saved.saveVersion === 3 && saved.guaranteedGain === undefined && repeats >= 2
      && Number.isFinite(saved.runTotal) ? basisChangeGain(saved.runTotal! / 2 ** repeats, cycle) : 0;
    const entryTasks = Array.isArray(saved.entryTasks) ? [...new Set(saved.entryTasks.filter(key =>
      workshopRoutes.some(r => r.key === key && frontierCycle(r.index) === cycle && instruments[r.index] > 0)
    ))].slice(0, 3) : [];
    return {
      ...INITIAL_STATE,
      ...saved,
      saveVersion: 3,
      ...restoreWallet(saved),
      highestWorkshop, entryTasks,
      guaranteedGain: saved.saveVersion === 3 && Number.isSafeInteger(saved.guaranteedGain)
        ? Math.max(0, Math.min(cycle + 1, saved.guaranteedGain!)) : legacyQuote,
      reservePercent: [0,20,50,100].includes(saved.reservePercent!) ? saved.reservePercent! : 20,
      archivedUnits: INSTRUMENTS.map(w => {
        const n = saved.archivedUnits?.[savedIndexById.get(w.id) ?? -1];
        return Number.isSafeInteger(n) ? Math.min(10000, Math.max(0, n!)) : 0;
      }),
      purchaseHistory: Array.isArray(saved.purchaseHistory) ? saved.purchaseHistory.filter(p =>
        p && ["units","module","rebuild"].includes(p.kind) && Number.isInteger(p.index)
        && p.index >= 0 && p.index < INSTRUMENTS.length && Number.isSafeInteger(p.count) && p.count > 0
        && typeof p.cost === "string" && /^\d{1,309}$/.test(p.cost)).slice(0,5) : [],
      archivedHighest: Number.isFinite(saved.archivedHighest) ? Math.max(-1, Math.min(67, Math.floor(saved.archivedHighest!))) : -1,
      frontierResets: repeats,
      gateValidations: Object.fromEntries([4, 8, 12, 15, 17].map(c => [c,
        Array.isArray(saved.gateValidations?.[c]) ? [...new Set(saved.gateValidations[c].filter(x => typeof x === "string"))].slice(0, 3) : [],
      ])),
      streak: saved.streak === 1 || saved.streak === 2 ? saved.streak : 0,
      boostUntil: Number.isFinite(saved.boostUntil) ? Math.min(saved.boostUntil!, Date.now() + 60_000) : 0,
      nextAutomaticAt: 0,
      automationEnabled: [saved.automationEnabled?.[0] !== false, saved.automationEnabled?.[1] !== false],
      runTotal: Number.isFinite(saved.runTotal) ? Math.max(0, saved.runTotal ?? 0) : 0,
      allTime: Number.isFinite(saved.allTime) ? Math.max(0, saved.allTime ?? 0) : 0,
      invariants: (Number.isFinite(saved.invariants) ? Math.max(0, Math.floor(saved.invariants ?? 0)) : 0) + refund,
      totalInvariants: Number.isFinite(saved.totalInvariants) ? Math.max(0, Math.floor(saved.totalInvariants ?? 0), saved.invariants ?? 0) : 0,
      instruments,
      instrumentIds: INSTRUMENTS.map((instrument) => instrument.id),
      instrumentModules,
      instrumentMasteries,
      protocols: INVARIANT_PROTOCOLS.map((protocol, index) =>
        Math.min(
          protocol.maxLevel,
          Math.max(0, Math.floor(Number(saved.protocols?.[index]) || 0)),
        ),
      ),
      mastery: {
        vectors: Math.min(100, Math.max(0, Number(saved.mastery?.vectors) || 0)),
        bases: Math.min(100, Math.max(0, Number(saved.mastery?.bases) || 0)),
        applications: Math.min(100, Math.max(0, Number(saved.mastery?.applications) || 0)),
        matrices: Math.min(100, Math.max(0, Number(saved.mastery?.matrices) || 0)),
      },
      pendingQuestion: saved.anomalies && saved.anomalies >= 1 ? restorePending(saved.pendingQuestion, instruments) : null,
      questionHistory: restorePracticeHistory(saved.questionHistory),
      advancedSolved: INSTRUMENTS.slice(0, highestWorkshop + 1)
        .filter(w => Array.isArray(saved.advancedSolved) && saved.advancedSolved.includes(w.id))
        .map(w => w.id),
      finalBest: highestWorkshop === INSTRUMENTS.length - 1 && [0,1,2,3].includes(saved.finalBest!)
        ? saved.finalBest! : null,
      correctAnswers: Number.isFinite(saved.correctAnswers) ? Math.max(0, Math.floor(saved.correctAnswers ?? 0)) : 0,
      anomalies: Math.min(3, Math.max(0, Math.floor(Number(saved.anomalies) || 0))),
      resonance: Math.min(100, Math.max(0, Number(saved.resonance) || 0)),
      lastTick: Number(saved.lastTick) || Date.now(),
      nextAnomalyAt: Number(saved.nextAnomalyAt) || Date.now() + 8000,
    };
  } catch {
    return { ...INITIAL_STATE, lastTick: Date.now(), nextAnomalyAt: Date.now() + 8000 };
  }
}
