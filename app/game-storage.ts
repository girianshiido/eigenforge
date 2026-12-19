import { INITIAL_STATE, restoreState, type GameState } from "./save-state.ts";
import { creditIncome, production } from "./economy-state.ts";
import { resonanceDecayRate } from "./game-balance.ts";
import { protocolResonanceMultiplier } from "./game-economy.ts";

export const SAVE_KEY = "eigenforge-v3";
const BACKUP_KEY = SAVE_KEY + "-backup";
const PREVIOUS_SAVE_KEY = "eigenforge-v2";
const LEGACY_SAVE_KEY = "reseau-des-espaces-v1";
const keys = [SAVE_KEY, BACKUP_KEY, PREVIOUS_SAVE_KEY, LEGACY_SAVE_KEY];

type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;
export type SaveIssue = "unavailable" | "corrupt" | "conflict" | "quota" | "newer";

const validCount = (n: unknown) => Number.isSafeInteger(n) && Number(n) >= 0;
const validAmount = (n: unknown) => typeof n === "number" && Number.isFinite(n) && n >= 0;

// Validate before the permissive legacy migrator can replace a damaged save
// with defaults. Never rely on a truthy JSON string as proof of validity.
export function readSave(raw: string | null, legacy = false): GameState | null {
  if (!raw) return null;
  try {
    const s = JSON.parse(raw);
    if (!Array.isArray(s.instruments) || !s.instruments.length ||
        !s.instruments.every(validCount) || !validAmount(s.coordinates) ||
        !validAmount(s.lastTick) || !(s.lastTick > 0)) return null;
    if (s.saveVersion === 3) {
      const ids = INITIAL_STATE.instrumentIds;
      if (s.instruments.length !== ids.length || !Array.isArray(s.instrumentIds) ||
          s.instrumentIds.length !== ids.length || new Set(s.instrumentIds).size !== ids.length ||
          !s.instrumentIds.every((id: string) => ids.includes(id)) ||
          !validAmount(s.allTime) || !validAmount(s.runTotal) ||
          !validCount(s.invariants) || !validCount(s.totalInvariants) ||
          !Array.isArray(s.protocols) || s.protocols.length !== INITIAL_STATE.protocols.length || !s.protocols.every(validCount) ||
          typeof s.coordinatesWhole !== "string" || !/^\d{1,309}$/.test(s.coordinatesWhole) ||
          !Number.isFinite(Number(s.coordinatesWhole)) ||
          !validAmount(s.coordinatesFraction) || s.coordinatesFraction >= 1 ||
          !Array.isArray(s.instrumentModules) || s.instrumentModules.length !== ids.length ||
          !s.instrumentModules.every((row: unknown) => Array.isArray(row) && row.length === INITIAL_STATE.instrumentModules[0].length && row.every(validCount)) ||
          !Array.isArray(s.instrumentMasteries) || s.instrumentMasteries.length !== ids.length ||
          !s.instrumentMasteries.every(validCount) || !s.mastery ||
          !Object.keys(INITIAL_STATE.mastery).every(k => validAmount(s.mastery[k]))) return null;
    } else if (!legacy || ![undefined, 1, 2].includes(s.saveVersion)) return null;
    const restored = restoreState(raw);
    return restored.lastTick === s.lastTick && Number.isFinite(production(restored)) ? restored : null;
  } catch {
    return null;
  }
}

export function openStorage(access: () => Store) {
  let store: Store | undefined;
  let previous: string | null = null;
  let issue: SaveIssue | null = null;
  let state: GameState | null = null;
  let source: string | null = null;
  try {
    store = access();
    previous = store.getItem(SAVE_KEY);
    if (previous) {
      try {
        if (JSON.parse(previous)?.saveVersion > 3) issue = "newer";
      } catch { /* Try the last known good copy. */ }
    }
    let found = false;
    for (const key of keys) {
      if (issue) break;
      const raw = key === SAVE_KEY ? previous : store.getItem(key);
      if (raw === null) continue;
      found = true;
      state = readSave(raw, key === PREVIOUS_SAVE_KEY || key === LEGACY_SAVE_KEY);
      if (state) { source = key; break; }
    }
    if (found && !state && !issue) issue = "corrupt";
  } catch {
    issue = "unavailable";
  }

  function write(game: GameState, mode: "auto" | "import" | "reset" = "auto"): SaveIssue | null {
    if (!store || (issue && !(issue === "corrupt" && mode !== "auto"))) return issue;
    try {
      // A stale tab must not overwrite progress or undo an explicit reset.
      if (store.getItem(SAVE_KEY) !== previous) return issue = "conflict";
      const next = JSON.stringify(game);
      if (next === previous && mode === "auto") return null;
      if (!readSave(next)) return "corrupt";
      if (mode === "reset") {
        for (const key of keys.slice(1)) store.removeItem(key);
      } else if (previous && readSave(previous)) {
        store.setItem(BACKUP_KEY, previous);
      }
      store.setItem(SAVE_KEY, next);
      previous = next;
      issue = null;
      return null;
    } catch { return "quota"; }
  }
  return { game: state ?? restoreState(null), issue, write,
    recovered: source === BACKUP_KEY || (!!source && source !== SAVE_KEY && previous !== null),
    migrated: source === PREVIOUS_SAVE_KEY || source === LEGACY_SAVE_KEY };
}

// A suspended tab and a closed game follow the same clock. A timed bonus
// earns only its actual remaining seconds, never the whole absence.
export function advanceClock(game: GameState, now: number) {
  const elapsed = Math.min(7200, Math.max(0, (now - game.lastTick) / 1000));
  const boosted = Math.min(elapsed, Math.max(0, (game.boostUntil - game.lastTick) / 1000));
  const gain = production(game) * (elapsed + boosted);
  return { gain, game: {
    ...creditIncome(game, gain),
    resonance: Math.max(0, game.resonance - elapsed * resonanceDecayRate(game.instruments) /
      protocolResonanceMultiplier(game.protocols)),
    lastTick: now,
  }};
}
