import test from "node:test";
import assert from "node:assert/strict";
import { INITIAL_STATE, restoreState } from "../app/save-state.ts";
import { INSTRUMENTS, basisChangeGain, basisChangePreview, frontierCycle, nextInvariantThreshold } from "../app/game-economy.ts";
import { applyEconomicAnswer, automaticPurchase, canOpenWorkshop, creditIncome, exactWorkshopBulkCost,
  maxAffordableWorkshopQuantity, production, purchaseWorkshop, rebuild, reconstructionPlan, recoverySeconds,
  reservedBalance, restartEconomy, revealCost, workshopCost } from "../app/economy-state.ts";
import { workshopRoutes } from "../app/adaptive-practice.ts";
import { simulateLive } from "../scripts/simulate-live.mjs";
import { tickGame } from "../app/game-actions.ts";

function game(n, balance, units=1) {
  const s = creditIncome(structuredClone(INITIAL_STATE), balance);
  s.instruments.fill(units,0,n);
  s.highestWorkshop = n-1;
  return s;
}
const reload = s => restoreState(JSON.stringify(s));
const quote = s => basisChangePreview(s.runTotal,s.totalInvariants,s.protocols,s.instruments,
  s.highestWorkshop,s.frontierResets,s.guaranteedGain).gained;

test("26 million: opening the third cycle cannot turn +3 into +1", () => {
  const s = game(8,26e6);
  assert.equal(quote(s),3);
  const bought = reload(purchaseWorkshop(s,8,1));
  assert.equal(bought.highestWorkshop,8);
  assert.equal(basisChangeGain(bought.runTotal,3),1);
  assert.equal(quote(bought),3);
  assert.equal(quote(creditIncome(bought,nextInvariantThreshold(3,3)-26e6)),4);
  const reset = restartEconomy(bought);
  assert.equal(reset.invariants,3);
  assert.equal(quote(reset),0);
  assert.equal(reset.guaranteedGain,0);
  assert.equal(restartEconomy(reset),reset);
  assert.ok(Number.isFinite(recoverySeconds(bought)));
});

test("invariant quote never falls across all 16 transitions and remains capped", () => {
  let s = game(0,1e50);
  for (const gate of [4,8,12,15,17]) s.gateValidations[gate] = ["a","b","c"];
  for (let i=0;i<68;i++) {
    const next = purchaseWorkshop(s,i,1);
    assert.equal(next.highestWorkshop,i);
    assert.ok(quote(next)>=quote(s));
    assert.ok(quote(next)<=frontierCycle(i)+1);
    s = next;
  }
});

test("the third reset slows repeat farming; old saves retain pending points once", () => {
  const ref = nextInvariantThreshold(0,2);
  assert.deepEqual([0,1,2,3].map(n => nextInvariantThreshold(0,2,n)/ref),[1,2,16,32]);
  const old = game(8,28*ref);
  old.frontierResets=2;
  delete old.guaranteedGain;
  delete old.archivedUnits;
  delete old.reservePercent;
  delete old.entryTasks;
  const migrated = reload(old);
  assert.equal(migrated.reservePercent,20);
  assert.equal(quote(reload(migrated)),3);
  assert.equal(quote(restartEconomy(migrated)),0);
  const entered = purchaseWorkshop(creditIncome(migrated,30e6),8,1);
  assert.equal(entered.frontierResets,0);
  assert.equal(quote(entered),3);
});

test("three different successes give one discounted first unit, without bypassing a gate", () => {
  let s = game(12,1e12);
  const questions = workshopRoutes.filter(r=>r.index===8).map(r=>r.generate());
  const first = exactWorkshopBulkCost(s,12,1);
  const ten = exactWorkshopBulkCost(s,12,10);
  for (const i of [0,0,1,2]) {
    s = applyEconomicAnswer(s,questions[i],true,1000);
    s = applyEconomicAnswer(s,questions[i],false,2000);
  }
  assert.equal(s.entryTasks.length,3);
  assert.equal(canOpenWorkshop(s,12),false);
  assert.equal(revealCost(s,12),Math.ceil(INSTRUMENTS[12].unlock*0.85));
  const discounted = exactWorkshopBulkCost(s,12,1);
  assert.equal(discounted,BigInt(Math.ceil(Number(first)*.85)));
  assert.equal(exactWorkshopBulkCost(s,12,10), ten-first+discounted);
  s = reload(restartEconomy(s));
  assert.equal(s.entryTasks.length,3);
  s = applyEconomicAnswer(s,workshopRoutes.find(r=>r.index===9).generate(),true,4000);
  s = creditIncome(s,Number(discounted));
  assert.equal(maxAffordableWorkshopQuantity(s,12),1);
  s = purchaseWorkshop(s,12,1);
  assert.equal(s.highestWorkshop,12);
  assert.deepEqual(s.entryTasks,[]);
  assert.equal(workshopCost(s,12),Math.ceil(INSTRUMENTS[12].baseCost*1.18));
});

test("consuming the entry discount never re-locks the purchased workshop", () => {
  let s = game(4,280000);
  for (const route of workshopRoutes.slice(0,3)) s = applyEconomicAnswer(s,route.generate(),true,1000);
  assert.ok(s.allTime < INSTRUMENTS[4].unlock && s.allTime >= revealCost(s,4));
  const bought = purchaseWorkshop(s,4,1);
  assert.equal(bought.instruments[4],1);
  assert.equal(canOpenWorkshop(reload(bought),4),true);
  assert.equal(workshopCost(bought,4),Math.ceil(INSTRUMENTS[4].baseCost*1.18));
});

test("rebuild is a fixed, atomic, fully paid quote with dynamic discounts and no new workshops", () => {
  const s = game(36,1e38,30);
  s.instruments[0] = 4;
  s.protocols[6] = 2;
  const reset = reload(creditIncome(restartEconomy(s),1e38));
  const plan = reconstructionPlan(reset);
  assert.equal(plan.count,3+35*24);
  const richer = creditIncome(reset,1e37);
  const after = rebuild(richer,plan);
  assert.equal(BigInt(richer.coordinatesWhole)-BigInt(after.coordinatesWhole),plan.cost);
  assert.equal(production(after),plan.rate);
  assert.equal(after.instruments[0],4);
  assert.equal(after.instruments[35],25);
  assert.equal(after.instruments[36],0);
  assert.equal(rebuild(after,plan),after);
  assert.equal(rebuild(reset,{...plan,cost:plan.cost-BigInt(1)}),reset);
  assert.deepEqual(reload(after).purchaseHistory,after.purchaseHistory);
  assert.equal(reconstructionPlan(after).count,0);
});

test("automatic and grouped purchases respect the reserve even before reveal; manual spending is free", () => {
  const s = restartEconomy(game(8,1e10,12));
  s.protocols[8]=1;
  s.reservePercent=100;
  const full = creditIncome(s,workshopCost(s,8));
  full.allTime = INSTRUMENTS[8].unlock-1;
  assert.equal(reservedBalance(full),BigInt(full.coordinatesWhole));
  assert.equal(automaticPurchase(full,1000),full);
  assert.equal(reconstructionPlan(full).count,0);
  assert.notEqual(purchaseWorkshop(full,0,1),full);
  const free = {...full,reservePercent:0};
  assert.ok(reconstructionPlan(free).count>0);
  let live = free;
  for(let n=1;n<=8;n++) live=tickGame(live,n*1000);
  assert.equal(live.purchaseHistory.length,5);
  assert.equal(live.highestWorkshop,7);
  assert.equal(tickGame(live,10000,Math.random,false).purchaseHistory,live.purchaseHistory);
});

test("live simulation uses actual questions, answers and deterministic timings", () => {
  const a = simulateLive({limit:1800});
  assert.deepEqual(a,simulateLive({limit:1800}));
  assert.ok(a.questions>10 && a.tasks>0 && a.correct<a.questions);
  const passive = simulateLive({profile:"passive"});
  assert.equal(passive.reason,"gate-4");
  assert.equal(passive.workshops,12);
  assert.equal(passive.questions,0);
});
