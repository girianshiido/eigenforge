import {
  INSTRUMENTS, EDUCATIONAL_GATES, INHERITED_UNIT_CAPS, basePassiveProduction,
  invariantProductionMultiplier, protocolPassiveMultiplier, protocolManualMultiplier,
  protocolResonanceMultiplier, protocolAnomalyMultiplier, protocolWorkshopCostMultiplier,
  matrixWorkshopCostMultiplier, correctAnomalyRewardMultiplier, instrumentCost,
  reconstructionCostMultiplier, workshopModuleCost, workshopMasteryCost,
  frontierCycle, protocolUnlockCycle, invariantProtocolCost, basisChangePreview, basisChangeGain,
} from "./game-economy.ts";
import { instrumentIndex, instrumentLevel, WORKSHOP_MODULES } from "./game-balance.ts";

export type Wallet = { coordinates: number; coordinatesWhole: string; coordinatesFraction: number };
export type PurchaseRecord = {
  kind: "module" | "units" | "rebuild"; index: number; count: number; cost: string;
};
export type EconomyState = Wallet & {
  runTotal: number; allTime: number; instruments: number[]; instrumentModules: number[][];
  instrumentMasteries: number[]; protocols: number[]; totalInvariants: number; invariants: number;
  mastery: Record<string, number>; resonance: number; highestWorkshop: number; archivedHighest: number;
  guaranteedGain: number; entryTasks: string[]; archivedUnits: number[];
  reservePercent: number; purchaseHistory: PurchaseRecord[];
  frontierResets: number; gateValidations: Record<string, string[]>; streak: number; boostUntil: number;
  nextAutomaticAt: number; automationEnabled: boolean[];
};
export function restoreWallet(value: Partial<Wallet>): Wallet {
  const fallback = Number.isFinite(value.coordinates) ? Math.max(0, value.coordinates ?? 0) : 0;
  const valid = typeof value.coordinatesWhole === "string" && /^\d{1,309}$/.test(value.coordinatesWhole)
    && Number.isFinite(Number(value.coordinatesWhole));
  const whole = valid ? BigInt(value.coordinatesWhole!) : BigInt(Math.floor(fallback));
  const fraction = valid ? Math.min(0.9999999999999999, Math.max(0, Number(value.coordinatesFraction) || 0)) : fallback - Math.floor(fallback);
  return { coordinatesWhole: whole.toString(), coordinatesFraction: fraction, coordinates: Number(whole) + fraction };
}
export function canAfford(state: Wallet, cost: number | bigint | null) {
  if (cost === null || (typeof cost === "number" && (!Number.isFinite(cost) || !Number.isInteger(cost) || cost < 0))) return false;
  const amount = BigInt(cost);
  return amount >= BigInt(0) && BigInt(state.coordinatesWhole) >= amount;
}
export function debitWallet<T extends Wallet>(state: T, cost: number | bigint | null): T {
  if (!canAfford(state, cost)) return state;
  const whole = BigInt(state.coordinatesWhole) - BigInt(cost!);
  return { ...state, coordinatesWhole: whole.toString(), coordinates: Number(whole) + state.coordinatesFraction };
}
export function creditIncome<T extends Wallet & { runTotal: number; allTime: number }>(state: T, amount: number): T {
  if (!Number.isFinite(amount) || amount < 0) return state;
  const integer = Math.trunc(amount), fraction = state.coordinatesFraction + (amount - integer);
  const whole = BigInt(state.coordinatesWhole) + BigInt(integer) + BigInt(Math.floor(fraction));
  return { ...state, coordinatesWhole: whole.toString(), coordinatesFraction: fraction - Math.floor(fraction),
    coordinates: Number(whole) + fraction - Math.floor(fraction), runTotal: state.runTotal + amount, allTime: state.allTime + amount };
}
export function production(state: EconomyState) {
  return basePassiveProduction(state.instruments, state.instrumentModules, state.instrumentMasteries)
    * invariantProductionMultiplier(state.totalInvariants) * protocolPassiveMultiplier(state.protocols)
    * (1 + Object.values(state.mastery).reduce((s, n) => s + n, 0) * 0.003);
}
export const boostedProduction = (s: EconomyState, now: number) => production(s) * (now < s.boostUntil ? 2 : 1);
export function clickPower(s: EconomyState) {
  return (1 + instrumentLevel(s.instruments, "axis-generator") * 0.1)
    * (1 + instrumentLevel(s.instruments, "basis-extractor") * 0.05)
    * (1 + Math.floor(s.resonance / 25) * 0.5) * protocolManualMultiplier(s.protocols)
    * protocolResonanceMultiplier(s.protocols) * invariantProductionMultiplier(s.totalInvariants);
}
export const workshopCostFactor = (s: EconomyState) => protocolWorkshopCostMultiplier(s.protocols) * matrixWorkshopCostMultiplier(s.instruments);
export const ENTRY_DISCOUNT = 15;
export function entryFactor(s: EconomyState, i: number) {
  return s.entryTasks.length >= 3 && i === frontierCycle(s.highestWorkshop) * 4 && !s.instruments[i]
    ? 1 - ENTRY_DISCOUNT / 100 : 1;
}
export function revealCost(s: EconomyState, i: number) {
  return Math.ceil(INSTRUMENTS[i].unlock * entryFactor(s, i));
}
function unitCost(s: EconomyState, i: number, owned: number, factor: number) {
  const discount = owned === 0 ? entryFactor(s, i) : 1;
  return Math.ceil(instrumentCost(i, owned) * factor *
    reconstructionCostMultiplier(i, owned, s.protocols[6], s.archivedHighest) * discount);
}
export function exactWorkshopBulkCost(s: EconomyState, i: number, quantity: number): bigint | null {
  if (!INSTRUMENTS[i] || quantity < 1 || quantity > 10_000 || !Number.isInteger(quantity)) return null;
  let sum = BigInt(0);
  const factor = workshopCostFactor(s);
  for (let k = 0; k < quantity; k++) {
    const owned = s.instruments[i] + k;
    const n = unitCost(s, i, owned, factor);
    if (!Number.isFinite(n)) return null;
    sum += BigInt(n);
  }
  return sum;
}
export const workshopBulkCost = (s: EconomyState, i: number, n: number) => { const cost = exactWorkshopBulkCost(s, i, n); return cost === null ? Infinity : Number(cost); };
export const workshopCost = (s: EconomyState, i: number) => workshopBulkCost(s, i, 1);
export const moduleCost = (s: EconomyState, i: number, m: number) => Math.ceil(workshopModuleCost(i, m) * workshopCostFactor(s));
export const masteryCost = (s: EconomyState, i: number) => Math.ceil(workshopMasteryCost(i, s.instrumentMasteries[i] ?? 0) * workshopCostFactor(s));
export function maxAffordableWorkshopQuantity(s: EconomyState, i: number) {
  let remaining = BigInt(s.coordinatesWhole), n = 0;
  const factor = workshopCostFactor(s);
  while (n < 10_000) {
    const owned = s.instruments[i] + n;
    const cost = unitCost(s, i, owned, factor);
    if (!Number.isFinite(cost) || BigInt(cost) > remaining) break;
    remaining -= BigInt(cost); n++;
  }
  return n;
}
export const pendingGate = (s: EconomyState) => EDUCATIONAL_GATES.find(c => c === frontierCycle(s.highestWorkshop) + 1 && (s.gateValidations[c]?.length ?? 0) < 3);
// The last validation must cover a second workshop. Keep existing completed
// gates untouched, including ones earned under the old three-task rule.
export function eligibleGateTask(s: EconomyState, gate: number, workshopId: string, taskId: string) {
  const i = instrumentIndex(workshopId);
  const keys = s.gateValidations[gate] ?? [];
  if (!(i >= (gate - 2) * 4 && i < (gate - 1) * 4 && s.instruments[i] > 0)) return false;
  if (keys.length >= 3 || keys.includes(workshopId + "/" + taskId)) return false;
  return keys.length < 2 || keys.some(k => !k.startsWith(workshopId + "/"));
}

export function workshopGateProgress(s: EconomyState, i: number) {
  const c = Math.floor(i / 4) + 1;
  // An existing workshop is never relocked during migration or reconstruction.
  if (i <= s.highestWorkshop || !EDUCATIONAL_GATES.includes(c)) return 3;
  return s.gateValidations[c]?.length ?? 0;
}
export const canOpenWorkshop = (s: EconomyState, i: number) => !!INSTRUMENTS[i]
  && (i === 0 || s.instruments[i - 1] > 0)
  && (s.instruments[i] > 0 || s.allTime >= revealCost(s, i))
  && workshopGateProgress(s, i) >= 3;
export function purchaseWorkshop<T extends EconomyState>(s: T, i: number, n: number): T {
  const cost = exactWorkshopBulkCost(s, i, n);
  if (!canOpenWorkshop(s, i) || !canAfford(s, cost)) return s;
  const instruments = [...s.instruments]; instruments[i] += n;
  const highestWorkshop = Math.max(i, s.highestWorkshop);
  const entered = frontierCycle(highestWorkshop) > frontierCycle(s.highestWorkshop);
  // A change of reference is the only point at which the quote can fall.
  const guaranteedGain = entered
    ? basisChangeGain(s.runTotal, frontierCycle(s.highestWorkshop), s.frontierResets, s.guaranteedGain)
    : s.guaranteedGain;
  return { ...debitWallet(s, cost), instruments, highestWorkshop, guaranteedGain,
    entryTasks: entered ? [] : s.entryTasks, frontierResets: entered ? 0 : s.frontierResets };
}
export function purchaseModule<T extends EconomyState>(s: T, i: number, m: number): T {
  const definition = WORKSHOP_MODULES[m], cost = moduleCost(s, i, m);
  if (!definition || !INSTRUMENTS[i] || s.instrumentModules[i]?.[m] || s.instruments[i] < definition.threshold || !canAfford(s, cost)) return s;
  const instrumentModules = s.instrumentModules.map(row => [...row]); instrumentModules[i][m] = 1;
  return { ...debitWallet(s, cost), instrumentModules };
}
export function purchaseMastery<T extends EconomyState>(s: T, i: number): T {
  if (!INSTRUMENTS[i] || !s.instrumentModules[i].every(Boolean) || s.instruments[i] < 200 * 2 ** s.instrumentMasteries[i] || !canAfford(s, masteryCost(s, i))) return s;
  const instrumentMasteries = [...s.instrumentMasteries]; instrumentMasteries[i]++;
  return { ...debitWallet(s, masteryCost(s, i)), instrumentMasteries };
}
export function purchaseProtocol<T extends EconomyState>(s: T, i: number): T {
  const level = s.protocols[i] ?? 0, cost = invariantProtocolCost(i, level);
  if (frontierCycle(s.highestWorkshop) < protocolUnlockCycle(i, level) || s.invariants < cost) return s;
  const protocols = [...s.protocols]; protocols[i] = level + 1;
  return { ...s, protocols, invariants: s.invariants - cost };
}
export type AnswerQuestion = { workshopId?: string; taskKind?: string; sector: string };
export function questionReward(s: EconomyState, correct: boolean) {
  return correct ? Math.max(24, production(s) * 12) * Math.min(2, correctAnomalyRewardMultiplier(s.instruments) * protocolAnomalyMultiplier(s.protocols)) : 0;
}
export function applyEconomicAnswer<T extends EconomyState>(s: T, q: AnswerQuestion, correct: boolean, now: number): T {
  const reward = questionReward(s, correct);
  let streak = correct ? s.streak + 1 : 0, boostUntil = s.boostUntil;
  if (streak >= 3 && boostUntil <= now) { boostUntil = now + 60_000; streak = 0; }
  // No banked series during an active boost; no extension or stacking.
  if (boostUntil > now) streak = 0;
  const gateValidations = { ...s.gateValidations };
  const gate = pendingGate(s);
  if (correct && gate && q.workshopId && q.taskKind) {
    if (eligibleGateTask(s, gate, q.workshopId, q.taskKind)) {
      gateValidations[gate] = [...(gateValidations[gate] ?? []), q.workshopId + "/" + q.taskKind];
    }
  }
  let entryTasks = s.entryTasks;
  if (correct && q.workshopId && q.taskKind && entryTasks.length < 3) {
    const index = instrumentIndex(q.workshopId);
    const key = q.workshopId + "/" + q.taskKind;
    if (s.instruments[index] > 0 && frontierCycle(index) === frontierCycle(s.highestWorkshop)
        && s.highestWorkshop < INSTRUMENTS.length - 4 && !entryTasks.includes(key)) {
      entryTasks = [...entryTasks, key];
    }
  }
  return { ...creditIncome(s, reward), gateValidations, entryTasks, streak, boostUntil,
    mastery: correct ? { ...s.mastery, [q.sector]: Math.min(100, (s.mastery[q.sector] ?? 0) + 6) } : s.mastery };
}
export function restartEconomy<T extends EconomyState>(s: T): T {
  const preview = basisChangePreview(s.runTotal, s.totalInvariants, s.protocols, s.instruments, s.highestWorkshop, s.frontierResets, s.guaranteedGain);
  if (preview.gained < 1) return s;
  return { ...s, coordinates: 0, coordinatesWhole: "0", coordinatesFraction: 0, runTotal: 0,
    guaranteedGain: 0, archivedUnits: s.instruments.slice(),
    instruments: preview.instruments, instrumentModules: INSTRUMENTS.map(() => WORKSHOP_MODULES.map(() => 0)),
    instrumentMasteries: INSTRUMENTS.map(() => 0), archivedHighest: s.instruments.findLastIndex(n => n > 0),
    frontierResets: s.frontierResets + 1, invariants: s.invariants + preview.gained, totalInvariants: s.totalInvariants + preview.gained,
    streak: 0, boostUntil: 0, resonance: 0, nextAutomaticAt: 0 };
}
export function reservedBalance(s: EconomyState) {
  const i = s.instruments.findIndex(n => !n);
  if (i < 0 || !s.reservePercent) return BigInt(0);
  const price = exactWorkshopBulkCost(s, i, 1)!;
  return (price * BigInt(s.reservePercent) + BigInt(99)) / BigInt(100);
}

function logPurchase<T extends EconomyState>(s: T, kind: PurchaseRecord["kind"], index: number, count: number, cost: bigint): T {
  const entry = { kind, index, count, cost: cost.toString() };
  return { ...s, purchaseHistory: [entry, ...s.purchaseHistory].slice(0, 5) };
}

// Indicative time to regain 80% of pre-reset passive production. Reinvest
// passive income in the most productive former workshops, level by level.
// Do not assume answers, boosts, a reserve or a purchase of new protocols.
export function recoverySeconds(s: EconomyState) {
  const target = 0.8 * production(s);
  let next = restartEconomy(s);
  let rate = production(next);
  if (next === s || rate >= target) return 0;
  if (!rate) return Infinity;
  const order = s.instruments.map((n,i) => i).filter(i => s.instruments[i])
    .sort((a,b) => INSTRUMENTS[b].baseProduction - INSTRUMENTS[a].baseProduction);
  let seconds = 0;
  const pay = (amount: number) => {
    seconds += amount / rate;
    next = { ...next, coordinatesWhole: BigInt(amount).toString() };
  };
  for (const i of order) {
    for (let n = next.instruments[i]; n <= Math.min(100, s.instruments[i]); n++) {
      if (n > next.instruments[i]) {
        pay(workshopCost(next, i));
        next = purchaseWorkshop(next, i, 1);
        rate = production(next);
        if (rate >= target) return seconds;
      }
      for (let m=0; m<WORKSHOP_MODULES.length; m++) {
        if (s.instrumentModules[i][m] && !next.instrumentModules[i][m] && WORKSHOP_MODULES[m].threshold <= n) {
          pay(moduleCost(next, i, m));
          next = purchaseModule(next, i, m);
          rate = production(next);
          if (rate >= target) return seconds;
        }
      }
    }
  }
  return Infinity;
}

export const REBUILD_CAP = 25;
// Rebuild up to the former level. A quote is a fixed list,
// never a blank cheque: income earned during confirmation cannot enlarge it.
export type RebuildLine = { index: number; owned: number; count: number; cost: bigint };
export function reconstructionPlan(s: EconomyState) {
  const lines: RebuildLine[] = [];
  let remaining = BigInt(s.coordinatesWhole) - reservedBalance(s);
  let cost = BigInt(0), count = 0;
  let next = s;
  for (let i = 0; i <= s.archivedHighest && remaining > BigInt(0); i++) {
    const owned = s.instruments[i];
    if (!owned || !canOpenWorkshop(s, i)) continue;
    const limit = Math.min(REBUILD_CAP, s.archivedUnits[i]) - owned;
    if (limit <= 0) continue;
    let n = limit;
    while (n > 0 && exactWorkshopBulkCost(next, i, n)! > remaining) n--;
    if (!n) continue;
    const amount = exactWorkshopBulkCost(next, i, n)!;
    lines.push({ index: i, owned, count: n, cost: amount });
    cost += amount;
    remaining -= amount;
    count += n;
    // Some workshops reduce the price of all subsequent purchases.
    next = purchaseWorkshop(next, i, n);
  }
  return { lines, count, cost, rate: production(next) };
}

export function rebuild<T extends EconomyState>(s: T, plan: ReturnType<typeof reconstructionPlan>): T {
  if (!plan.lines.length || !canAfford(s, plan.cost + reservedBalance(s))) return s;
  let next = s;
  let count = 0;
  for (const line of plan.lines) {
    const { index, owned, cost, count: n } = line;
    if (index > s.archivedHighest || !owned || next.instruments[index] !== owned ||
        owned + n > Math.min(REBUILD_CAP, s.archivedUnits[index]) ||
        exactWorkshopBulkCost(next, index, n) !== cost) return s;
    const bought = purchaseWorkshop(next, index, n);
    if (bought === next) return s;
    next = bought;
    count += n;
  }
  if (BigInt(s.coordinatesWhole) - BigInt(next.coordinatesWhole) !== plan.cost || count !== plan.count) return s;
  return logPurchase(next, "rebuild", plan.lines[0].index, count, plan.cost);
}

export function automaticPurchase<T extends EconomyState>(s: T, now: number): T {
  const modules = s.automationEnabled[0] && s.protocols[7];
  const units = s.automationEnabled[1] && s.protocols[8];
  if (now < s.nextAutomaticAt || (!modules && !units)) return s;
  const frontier = frontierCycle(s.highestWorkshop);
  const reserve = reservedBalance(s);
  const balance = BigInt(s.coordinatesWhole);
  if (balance <= reserve) return s;
  const actions: { score: number; state: T }[] = [];
  const before = production(s);
  const nextIndex = s.instruments.findIndex(n => !n);
  const target = nextIndex < 0 ? 0 : workshopCost(s, nextIndex);
  const consider = (cost: bigint | null, kind: "module" | "units", i: number, n: number, apply: () => T) => {
    if (cost === null || cost * BigInt(10) > balance || cost > balance - reserve) return;
    const next = apply();
    if (next === s) return;
    // Value the discount on the next workshop even when production is unchanged.
    const saving = kind === "units" && target ? Math.max(0, target - workshopCost(next, nextIndex)) : 0;
    const benefit = (production(next) - before) * 60 + saving;
    if (benefit > 0) actions.push({ score: Number(cost) / benefit,
      state: logPurchase(next, kind, i, n, cost) });
  };
  for (let i = 0; i <= s.highestWorkshop; i++) {
    if (modules) {
      const moduleCount = [0, 1, 3, 5][s.protocols[7]];
      for (let m = 0; m < moduleCount; m++) {
        if (!s.instrumentModules[i][m] && s.instruments[i] >= WORKSHOP_MODULES[m].threshold) {
          consider(BigInt(moduleCost(s, i, m)), "module", i, m + 1, () => purchaseModule(s, i, m));
        }
      }
    }
    if (units && frontierCycle(i) < frontier && s.instruments[i] > 0) {
      const owned = s.instruments[i], limit = s.protocols[8] === 1 ? 25 : 50;
      const milestone = [5, 10, 25, 50].find(n => n > owned) ?? limit;
      const n = Math.min(milestone - owned, owned < 25 ? 1 : 5, limit - owned);
      if (n > 0) consider(exactWorkshopBulkCost(s, i, n), "units", i, n, () => purchaseWorkshop(s, i, n));
    }
  }
  actions.sort((a, b) => a.score - b.score);
  return actions.length ? { ...actions[0].state, nextAutomaticAt: now + 1000 } : s;
}
export const inheritedCap = (s: EconomyState) => INHERITED_UNIT_CAPS[s.protocols[5] ?? 0];
