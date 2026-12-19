import test from "node:test";
import assert from "node:assert/strict";
import { advanceClock, openStorage, readSave, SAVE_KEY } from "../app/game-storage.ts";
import { INITIAL_STATE } from "../app/save-state.ts";
import { production } from "../app/economy-state.ts";

function mock() {
  const values = new Map();
  return { getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key) };
}
function sample() {
  const s = structuredClone(INITIAL_STATE);
  s.lastTick = Date.now();
  s.instruments[0] = 2;
  s.highestWorkshop = 0;
  s.streak = 2;
  s.totalInvariants = s.invariants = 7;
  return s;
}

test("a truncated save recovers the previous valid generation, including streak", () => {
  const store = mock(), session = openStorage(() => store), a = sample();
  assert.equal(session.write(a), null);
  assert.equal(session.write({ ...a, invariants: 3 }), null);
  store.setItem(SAVE_KEY, '{"saveVersion":3,');
  const recovered = openStorage(() => store);
  assert.ok(recovered.recovered);
  assert.equal(recovered.game.invariants, 7);
  assert.equal(recovered.game.streak, 2);
  assert.equal(recovered.write(recovered.game), null);
  assert.equal(openStorage(() => store).game.invariants, 7);
});

test("store access denial, quota, unsupported versions and corruption do not erase data", () => {
  const blocked = openStorage(() => { throw Error("blocked"); });
  assert.equal(blocked.write(sample()), "unavailable");
  const store = mock();
  const broken = JSON.stringify({ saveVersion: 3, coordinates: 2 });
  store.setItem(SAVE_KEY, broken);
  const session = openStorage(() => store);
  assert.equal(session.write(sample()), "corrupt");
  assert.equal(store.getItem(SAVE_KEY), broken);
  assert.equal(session.write(sample(), "import"), null);
  const raw = store.getItem(SAVE_KEY);
  assert.ok(readSave(raw));
  assert.equal(readSave(JSON.stringify({ ...sample(), instruments: [] })), null);
  assert.equal(readSave(JSON.stringify({ ...sample(), coordinatesWhole: "-1" })), null);
  store.setItem = () => { throw Error("quota"); };
  assert.equal(session.write({ ...sample(), streak: 1 }), "quota");
  assert.equal(store.getItem(SAVE_KEY), raw);
  const newer = mock();
  newer.setItem(SAVE_KEY, '{"saveVersion":4}');
  assert.equal(openStorage(() => newer).write(sample()), "newer");
});

test("a stale tab cannot overwrite a purchase, import or resurrect a reset", () => {
  const store = mock(), game = sample();
  const first = openStorage(() => store), stale = openStorage(() => store);
  first.write(game);
  assert.equal(stale.write(sample()), "conflict");
  const other = openStorage(() => store);
  assert.equal(first.write({ ...game, invariants: 0 }, "import"), null);
  assert.equal(other.write(game), "conflict");
  const third = openStorage(() => store);
  store.setItem("eigenforge-v2", JSON.stringify(game));
  assert.equal(first.write({ ...INITIAL_STATE, lastTick: Date.now() }, "reset"), null);
  assert.equal(third.write(game), "conflict");
  assert.equal(store.getItem("eigenforge-v2"), null);
  assert.equal(store.getItem(SAVE_KEY + "-backup"), null);
  assert.equal(openStorage(() => store).game.totalInvariants, 0);
});

test("legacy fallback is preserved through migration", () => {
  const store = mock();
  const raw = JSON.stringify({ ...sample(), saveVersion: 2 });
  store.setItem("eigenforge-v2", raw);
  store.setItem(SAVE_KEY, "{}");
  const session = openStorage(() => store);
  assert.ok(session.migrated && session.recovered);
  assert.equal(session.game.totalInvariants, 7);
  assert.equal(session.write(session.game), null);
  assert.equal(store.getItem("eigenforge-v2"), raw);
});

test("sleep and reload credit identical elapsed income once and respect bonus expiry and the 2 h cap", () => {
  const s = sample();
  s.boostUntil = s.lastTick + 30000;
  for (const seconds of [10, 600, 7200, 43200]) {
    const now = s.lastTick + 1000 * seconds;
    const resumed = advanceClock(s, now);
    const reloaded = advanceClock(readSave(JSON.stringify(s)), now);
    assert.equal(resumed.gain, production(s) * (Math.min(seconds, 7200) + Math.min(seconds, 30)));
    assert.equal(resumed.gain, reloaded.gain);
    assert.equal(advanceClock(resumed.game, now).gain, 0);
  }
});
