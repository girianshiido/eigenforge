import { instrumentIndex } from "./game-balance.ts";
import { INSTRUMENTS } from "./game-economy.ts";
import { automaticPurchase, clickPower, creditIncome, restartEconomy } from "./economy-state.ts";
import { advanceClock } from "./game-storage.ts";
import type { GameState } from "./save-state.ts";

export function anomalyDelay(allTime: number, random = Math.random) {
  const early = allTime < INSTRUMENTS[instrumentIndex("spatial-forge")].unlock;
  return ((early ? 45 : 65) + Math.floor(random() * (early ? 16 : 26))) * 1000;
}

export function tickGame(previous: GameState, now: number, random = Math.random, automate = true) {
  const { game } = advanceClock(previous, now);
  if (now >= previous.nextAnomalyAt) {
    if (previous.anomalies >= 3) game.nextAnomalyAt = now + 25000;
    else if (previous.allTime >= 15) {
      game.anomalies++;
      game.nextAnomalyAt = now + anomalyDelay(previous.allTime, random);
    }
  }
  return automate ? automaticPurchase(game, now) : game;
}

export function emitCoordinates(previous: GameState, now: number, random = Math.random) {
  const game = creditIncome(previous, clickPower(previous));
  const first = !previous.anomalies && previous.allTime < 15 && game.allTime >= 15;
  return {
    ...game,
    resonance: Math.min(100, previous.resonance + 9),
    anomalies: first ? 1 : previous.anomalies,
    nextAnomalyAt: first ? now + anomalyDelay(game.allTime, random) : previous.nextAnomalyAt,
  };
}

export function changeGameBasis(previous: GameState, now: number) {
  const restarted = restartEconomy(previous);
  if (restarted === previous) return previous;
  return { ...restarted, pendingQuestion: null, anomalies: 0, lastTick: now, nextAnomalyAt: now + 8000 };
}
