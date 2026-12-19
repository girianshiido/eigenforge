import test from "node:test";
import assert from "node:assert/strict";
import { drawQuestion, finishPractice, restorePending, workshopRoutes } from "../app/adaptive-practice.ts";
import { restoreState } from "../app/save-state.ts";
import { pendingGate, production } from "../app/economy-state.ts";
import { recordQuestionShown, recordQuestionAnswer, skillKey, variantOf } from "../app/question-review.ts";
import { readSave } from "../app/game-storage.ts";

function game(highest = -1) {
  const s = structuredClone(restoreState(null));
  s.instruments.fill(1, 0, highest + 1);
  s.highestWorkshop = highest;
  return s;
}
function start(s) {
  s.anomalies = 1;
  s.pendingQuestion = drawQuestion(s, 3);
  s.questionHistory = recordQuestionShown(s.questionHistory, s.pendingQuestion);
  return s.pendingQuestion;
}
function answer(s, correct = true) {
  return finishPractice(s, s.pendingQuestion.choices.findIndex(c => c.correct === correct), s.lastTick);
}

test("a deferred question survives reload, without rerolling or double credit", () => {
  const s = game();
  const q = start(s);
  const loaded = readSave(JSON.stringify(s));
  assert.deepEqual(drawQuestion(loaded, 5), JSON.parse(JSON.stringify(q)));
  assert.equal(loaded.questionHistory.shown, 1);
  const done = answer(loaded);
  assert.equal(done.pendingQuestion, null);
  assert.equal(done.correctAnswers, 1);
  assert.equal(finishPractice(done, 0, done.lastTick), done);
  s.pendingQuestion.choices.forEach(c => c.correct = true);
  assert.equal(readSave(JSON.stringify(s)).pendingQuestion, null);
});

test("old bonuses are kept without inventing mathematical mastery", () => {
  const s = game(15);
  s.mastery.vectors = 100;
  s.questionHistory = { shown: 100, recall: {} };
  const migrated = readSave(JSON.stringify(s));
  assert.deepEqual(migrated.questionHistory.skills, {});
  assert.equal(production(migrated), production(s));
  for (const route of workshopRoutes) {
    const q = route.generate();
    assert.equal(restorePending(q, Array(68).fill(1)), q);
    assert.equal(restorePending(q, Array(68).fill(0)), null);
  }
});

test("skip costs no points, interrupts the streak, defers review and cannot validate a gate", () => {
  let s = game(8);
  s.streak = 2;
  const q = start(s);
  const done = finishPractice(s, null, s.lastTick);
  assert.deepEqual(done.gateValidations, {});
  assert.equal(done.questionHistory.skills[skillKey(q)].status, "review");
  assert.equal(done.questionHistory.answered, 0);
  assert.equal(done.streak, 0);
  assert.equal(done.anomalies, 0);
  assert.equal(done.coordinates, s.coordinates);
  assert.notEqual(skillKey(drawQuestion(done, 3)), skillKey(q));
});

test("confirmation requires spacing and a new variant, and a mistake retains production", () => {
  let s = game(1);
  const q = workshopRoutes[0].generate();
  function mark(question, correct = true) {
    s.questionHistory = recordQuestionAnswer(recordQuestionShown(s.questionHistory, question), question, correct);
    return s.questionHistory.skills[skillKey(q)].status;
  }
  assert.equal(mark(q), "passed");
  const other = { ...q, formula: q.formula + " (variante)" };
  assert.equal(mark(other), "passed");
  for (let i=0;i<5;i++) mark(workshopRoutes[1].generate());
  const shuffled = { ...q, choices: [...q.choices].reverse() };
  assert.equal(variantOf(shuffled), variantOf(q));
  assert.equal(mark(shuffled), "passed");
  assert.equal(mark(other), "confirmed");
  s.pendingQuestion = q;
  s.mastery.vectors = 100;
  const done = answer(s, false);
  assert.equal(done.questionHistory.skills[skillKey(q)].status, "review");
  assert.equal(production(done), production(s));
});

test("slow accurate play: each gate is achievable with only two built workshops of the prior cycle", () => {
  for (const gate of [4,8,12,15,17]) {
    const first = (gate - 2) * 4;
    let s = game(first);
    for (let i=0;i<2;i++) {
      const q = start(s);
      assert.equal(q.workshopId, s.instrumentIds[first]);
      s.lastTick += 3600000;
      s = answer(s);
    }
    assert.equal(s.gateValidations[gate].length, 2);
    start(s);
    s = answer(s);
    assert.equal(pendingGate(s), gate);
    s.instruments[first+1] = 1;
    s.highestWorkshop++;
    const q = start(s);
    assert.equal(q.workshopId, s.instrumentIds[first + 1]);
    s = answer(s);
    assert.equal(pendingGate(s), undefined);
    assert.equal(new Set(s.gateValidations[gate]).size, 3);
  }
});

test("beginner and advanced draws avoid immediate repeats and revisit mistakes", t => {
  let seed = 59;
  t.mock.method(Math, "random", () => (seed = seed * 16807 % 2147483647) / 2147483647);
  for (const highest of [-1,67]) {
    let s = game(highest);
    let previous, current = 0, vectors = 0, reviews = 0;
    for (let i=0; i<500; i++) {
      const q = start(s);
      const key = skillKey(q);
      assert.ok(key);
      assert.notEqual(key,previous);
      previous = key;
      if (s.questionHistory.skills[key]?.status === "review") reviews++;
      if (q.sector === "vectors") vectors++;
      if (s.instrumentIds.indexOf(q.workshopId) >= 64) current++;
      s = answer(s, i % 3 !== 0);
    }
    assert.ok(reviews > 65);
    if (highest < 0) assert.equal(vectors,500);
    else {
      assert.ok(current > 200 && current < 350, String(current));
      assert.ok(vectors < 100);
    }
  }
});
