import test from "node:test";
import assert from "node:assert/strict";
import { WORKSHOP_EXERCISE_FAMILIES, LEGACY_EXERCISE_FAMILIES } from "../app/question-generator.ts";

function score(options) {
  const values = options.map(x => Number(x.replace("−", "-")));
  if (values.every(Number.isFinite)) return ["numbers", values];
  if (!options.every(x => /^(?:⟦[-−0-9,; ]+⟧|⟪[-−0-9,; ]+⟫|\([-−0-9; ]+\))$/.test(x))) return [];
  const sums = options.map(x => x.slice(1, -1).replaceAll("−", "-")
    .split(/[,;]/).reduce((a,b) => a + Number(b), 0));
  return ["sums", sums];
}

test("blind ranking cannot solve a whole workshop task or beat the audit threshold", t => {
  const random = Math.random;
  let seed = 123456;
  Math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  try {
    for (const families of [WORKSHOP_EXERCISE_FAMILIES, LEGACY_EXERCISE_FAMILIES]) {
      const stats = { numbers: [0, 0], sums: [0, 0] };
      let draws = 0, binary = 0;
      for (const family of families) for (const task of family.tasks ?? [{id: family.id}]) {
        let blind = 0;
        const binaryKeys = new Set();
        for (let i = 0; i < 200; i++) {
          const q = family.generateTask ? family.generateTask(task.id) : family.generate(2 + i % 2);
          draws++;
          const options = q.choices.map(c => c.text);
          assert.equal(new Set(options).size, options.length);
          assert.equal(q.choices.filter(c => c.correct).length, 1);
          const key = q.choices.findIndex(c => c.correct);
          if (options.length === 2) {
            binary++;
            binaryKeys.add(options[key]);
            continue;
          }
          assert.equal(options.length, 4);
          const [kind, values] = score(options);
          if (!values) continue;
          const sorted = [...values].sort((a,b) => a-b);
          if (sorted[0] === sorted[1] || sorted[1] === sorted[2]) continue;
          stats[kind][1]++;
          if (values[key] === sorted[1]) { stats[kind][0]++; blind++; }
        }
        assert.ok(blind < 200, family.id + "/" + task.id);
        if (binaryKeys.size) assert.equal(binaryKeys.size, 2, family.id + "/" + task.id);
      }
      t.diagnostic(JSON.stringify({draws, binary, ...stats}));
      if (families === WORKSHOP_EXERCISE_FAMILIES) {
        for (const [hits, attempts] of Object.values(stats)) {
          assert.ok(attempts > 8000);
          assert.ok(hits / attempts < 0.35);
        }
      }
    }
  } finally { Math.random = random; }
});

test("basis corrections name the actual pair and the determinant selects exactly one answer", () => {
  const f = WORKSHOP_EXERCISE_FAMILIES.find(f => f.workshopId === "basis-extractor");
  for (let i = 0; i < 200; i++) {
    const q = f.generateTask("recognize-basis");
    assert.doesNotMatch(q.formula, /a =/);
    for (const c of q.choices) {
      const [x,y,z,t] = c.text.match(/-?\d+/g).map(Number);
      assert.equal(x*t - y*z !== 0, c.correct);
      if (c.correct) assert.ok(q.explanation.includes(c.text));
    }
  }
});

test("the number and size of independent generators agree with the double orthogonal", () => {
  const f = WORKSHOP_EXERCISE_FAMILIES.find(f => f.tasks.some(t => t.id === "double-orthogonal"));
  for (let i = 0; i < 200; i++) {
    const q = f.generateTask("double-orthogonal");
    const n = Number(q.formula.match(/ℝ\^\{(\d+)\}/)[1]);
    const rows = [...q.formula.matchAll(/\(([-0-9 ;]+)\)/g)].map(m => m[1].split(" ; ").map(Number));
    for (const [i,row] of rows.entries()) {
      assert.equal(row.length, n);
      assert.ok(row.slice(0, -1).every((x,j) => x === +(i === j)));
    }
    assert.equal(Number(q.choices.find(c => c.correct).text), rows.length);
  }
});
