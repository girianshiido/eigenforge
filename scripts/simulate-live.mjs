// Run with Node 22.13+; no browser storage or real player data.
import { pathToFileURL } from "node:url";
import { INITIAL_STATE } from "../app/save-state.ts";
import { changeGameBasis, emitCoordinates, tickGame } from "../app/game-actions.ts";
import { drawQuestion, finishPractice } from "../app/adaptive-practice.ts";
import { recordQuestionShown } from "../app/question-review.ts";
import { INSTRUMENTS, PROTOCOL_COSTS, frontierCycle, nextInvariantThreshold } from "../app/game-economy.ts";
import { production, purchaseProtocol, purchaseWorkshop, purchaseModule, reconstructionPlan, rebuild,
  canOpenWorkshop, workshopCost, canAfford, moduleCost, REBUILD_CAP, workshopGateProgress } from "../app/economy-state.ts";
import { WORKSHOP_MODULES } from "../app/game-balance.ts";

const stream = seed => () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
const priorities = [5, 6, 1, 2, 7, 8, 4, 0, 3];
const catalogueCost = PROTOCOL_COSTS.flat().reduce((a,b) => a+b, 0);
const profiles = ["regular", "passive", "random", "collector", "early"];
const settings = {
  baseline: [], guarantee: ["guarantee"], rebuild: ["rebuild"], bonus: ["bonus"],
  combined: ["guarantee", "rebuild", "bonus"], live: ["guarantee", "rebuild", "bonus"],
};

// A busy player: opens the next workshop first, otherwise invests only in
// nearby workshops. Never reads the answer or the next draw to choose a buy.
function invest(s, hold) {
  const i = s.highestWorkshop + 1;
  if (i < INSTRUMENTS.length && !hold && canOpenWorkshop(s, i)) {
    const next = purchaseWorkshop(s, i, 1);
    if (next !== s) return next;
  }
  const rate = production(s);
  const target = i < INSTRUMENTS.length ? workshopCost(s,i) : Infinity;
  const horizon = hold || !canOpenWorkshop(s,i) ? 1800 : Math.max(180, 0.8 * (target - s.coordinates) / Math.max(1,rate));
  let best = s, score = horizon;
  const consider = next => {
    if (next === s) return;
    const cost = Number(BigInt(s.coordinatesWhole) - BigInt(next.coordinatesWhole));
    const delta = production(next) - rate;
    if (delta > 0 && cost / delta <= score) { best = next; score = cost / delta; }
  };
  for (let j = Math.max(0,i-8); j < i; j++) {
    const n = s.instruments[j];
    if (n < 100) consider(purchaseWorkshop(s, j, n < 25 ? 1 : Math.min(5, 100 - n)));
    for (let m=0;m<WORKSHOP_MODULES.length;m++) {
      if (!s.instrumentModules[j][m] && n >= WORKSHOP_MODULES[m].threshold && canAfford(s,moduleCost(s,j,m)))
        consider(purchaseModule(s,j,m));
    }
  }
  return best;
}

export function simulateLive({ profile="regular", variant="live", seed=42, limit=72*3600, delay=8 }={}) {
  if (!profiles.includes(profile) || !settings[variant]) throw Error("Unknown profile or variant");
  const rules = settings[variant], collector = profile === "collector";
  const timing = stream(seed+1), answers = stream(seed+2);
  const previous = Math.random;
  Math.random = stream(seed); // The production generators are synchronous.
  try {
    let s = structuredClone(INITIAL_STATE);
    let elapsed = 0, lastChoice = 0, idle = 0, longest = 0, nextBuy = 0, nextQuestion = 75;
    let batchUnits = 0, batchLines = 0;
    let questions = 0, buys = 0, auto = 0, batches = 0, rebought = 0, recovered = 0, discounts = 0;
    let reason = "timeout";
    const resets = [], openings = [];
    function decision() {
      const gap = elapsed - lastChoice;
      idle += Math.max(0,gap-30);
      longest = Math.max(longest,gap);
      lastChoice = elapsed;
    }
    function spend() {
      for (const i of priorities) {
        while (true) {
          const bought = purchaseProtocol(s,i);
          if (bought === s) break;
          s = bought;
        }
      }
    }
    // One-second steps; the UI ticks at 250 ms. A click every 4 s is
    // mechanical, not counted as a purchase or a new decision.
    for (elapsed=1;elapsed<=limit;elapsed++) {
      const now = elapsed * 1000;
      const prev = s;
      s = tickGame(s,now,timing);
      if (s.purchaseHistory !== prev.purchaseHistory) auto++;
      if (elapsed % 4 === 0) s = emitCoordinates(s, now, timing);
      if (profile !== "passive" && s.anomalies && elapsed >= nextQuestion) {
        const q = drawQuestion(s, Math.min(4,s.highestWorkshop+1));
        s.pendingQuestion = q;
        s.questionHistory = recordQuestionShown(s.questionHistory,q);
        const roll = answers();
        const choice = profile === "random" ? Math.floor(roll*q.choices.length)
          : q.choices.findIndex(c => c.correct === (roll < 0.7));
        s = finishPractice(s,choice,now);
        if (!rules.includes("bonus")) s.entryTasks = [];
        questions++; nextQuestion = elapsed + 75; decision();
      }
      const last = resets.at(-1);
      if (last && last.recovery === null && production(s) >= 0.8*last.rate) {
        last.recovery = elapsed-last.at; recovered++;
      }
      const cycle = frontierCycle(s.highestWorkshop);
      if (s.highestWorkshop === 67 && (!collector || s.totalInvariants - s.invariants === catalogueCost)) {
        reason = "finished"; break;
      }
      if (profile==="passive" && s.highestWorkshop === 11 && workshopGateProgress(s,12)<3 &&
          s.allTime >= INSTRUMENTS[12].unlock && canAfford(s,workshopCost(s,12))) {
        reason = "gate-4"; break;
      }
      if (elapsed < nextBuy) continue;
      const hold = profile !== "passive" && s.frontierResets < (collector ? 3 : 1)
        && s.highestWorkshop === cycle*4-1 && (!collector || s.totalInvariants-s.invariants < catalogueCost);
      const pressure = variant !== "live" && s.frontierResets >= 2 ? 0.25 : 1;
      const threshold = nextInvariantThreshold(Math.min(cycle,collector ? 5 : 2),cycle,s.frontierResets)*pressure;
      const early = profile==="early" && !s.frontierResets && cycle > 1 && s.highestWorkshop % 4 === 0;
      if ((hold && s.runTotal >= threshold) || early) {
        const next = changeGameBasis(pressure === 1 ? s : { ...s, runTotal:s.runTotal/pressure }, now);
        if (next !== s) {
          resets.push({ at:elapsed, cycle, gain:next.totalInvariants-s.totalInvariants, rate:production(s), recovery:null });
          s = next; spend(); decision(); nextBuy=elapsed+delay; continue;
        }
      }
      const before = s;
      if (rules.includes("rebuild") && s.archivedHighest >= 0 && s.instruments.some((n,i)=>n<Math.min(REBUILD_CAP,s.archivedUnits[i]))) {
        const plan = reconstructionPlan(s);
        if (plan.count >= 3) {
          s = rebuild(s,plan); batches++; batchUnits += plan.count; batchLines += plan.lines.length;
        }
      }
      if (s === before) s = invest(s, hold);
      if (s === before) { nextBuy = elapsed+2; continue; }
      if (s.highestWorkshop > before.highestWorkshop) {
        openings.push(elapsed);
        if (frontierCycle(s.highestWorkshop)>cycle) {
          if (!rules.includes("guarantee")) s.guaranteedGain=0;
          if (before.entryTasks.length===3) discounts++;
          spend();
        }
      } else if (s.instruments.some((n,i)=>n > before.instruments[i] && before.instruments[i]<s.archivedUnits[i])) rebought++;
      buys++; decision(); nextBuy = elapsed+delay;
    }
    decision();
    const skills = Object.keys(s.questionHistory.skills).filter(k=>!k.startsWith("legacy:"));
    const minutes = t => Math.round(t/60);
    return { profile, variant, seed, reason, minutes:minutes(elapsed), workshops:s.highestWorkshop+1,
      questions, correct:s.correctAnswers, tasks:skills.length, topics:new Set(skills.map(k=>k.split("/")[0])).size,
      buys, rebought, batches, batchUnits, batchLines, auto, discounts, idle:minutes(idle), longest, resets:resets.length,
      gains:resets.map(r=>r.gain), earned:s.totalInvariants, spent:s.totalInvariants-s.invariants,
      recovered, recoveryMax:Math.max(0,...resets.map(r=>r.recovery??0)), openings };
  } finally { Math.random = previous; }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [profile,variant,seed] = process.argv.slice(2);
  for (const id of profile && profile !== "all" ? [profile] : profiles) {
    for (const mode of variant === "all" ? Object.keys(settings) : [variant ?? "live"]) {
      const { openings, ...result } = simulateLive({ profile:id, variant:mode, seed:Number(seed)||42 });
      const entries = openings.flatMap((time, i) => i && i % 4 === 0 ? [time-openings[i-1]] : []);
      console.log(JSON.stringify({ ...result, entries }));
    }
  }
}
