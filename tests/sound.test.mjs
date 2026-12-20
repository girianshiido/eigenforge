import { readFileSync } from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import { SoundEngine, soundTones, readSound, DEFAULT_SOUND } from "../app/sound.ts";

function fixture(options = {}) {
  const oscillators = [], gains = [];
  let hidden = false, writes = [], created = 0;
  let storage = options.storage ?? null;
  const param = () => ({
    value: 0, events: [],
    setValueAtTime(...args) { this.events.push(args); },
    linearRampToValueAtTime(...args) { this.events.push(args); },
    exponentialRampToValueAtTime(...args) { this.events.push(args); },
    setTargetAtTime(...args) { this.events.push(args); },
  });
  const context = {
    state: "running", currentTime: 0, destination: {},
    resume: () => { context.state = "running"; return Promise.resolve(); },
    suspend: () => { context.state = "suspended"; return Promise.resolve(); },
    createGain() {
      const gain = { gain: param(), connect() {}, disconnect() { this.disconnected = true; } };
      gains.push(gain); return gain;
    },
    createOscillator() {
      const node = { frequency: param(), connect() {}, disconnected: false,
        disconnect() { this.disconnected = true; },
        start(t) { this.startTime = t; },
        stop(t) { this.stopTime = t; this.stopped = true; },
      };
      oscillators.push(node); return node;
    },
  };
  const engine = new SoundEngine({
    hidden: () => hidden,
    create: () => { created++; if(options.unsupported) throw Error("No audio"); return context; },
    read: () => { if(options.blocked) throw Error("storage"); return storage; },
    write: s => { if(options.blocked) throw Error("storage"); storage = s; writes.push(s); },
  });
  return { engine, context, oscillators, gains, writes, hidden: v => { hidden = v; }, created: () => created };
}

test("les huit motifs sont courts, distincts et les émissions varient", () => {
  const motifs = new Set();
  for (const cue of ["emit","build","upgrade","correct","streak","wrong","cycle","basis"]) {
    const notes = soundTones(cue);
    motifs.add(JSON.stringify(notes));
    for (const n of notes) {
      assert.ok(n.frequency >= 100 && n.frequency <= 1500);
      assert.ok(n.delay >= 0 && n.delay + n.duration < 1.3);
      assert.ok(n.level > 0 && n.level <= 0.15);
    }
  }
  assert.equal(motifs.size,8);
  assert.notDeepEqual(soundTones("emit",0),soundTones("emit",1));
});

test("préférences persistées, bornées et résilientes au stockage défaillant", () => {
  assert.deepEqual(readSound("bad"),DEFAULT_SOUND);
  assert.equal(readSound('{"volume":30}').volume,1);
  assert.equal(readSound('{"volume":-5}').volume,0);
  assert.equal(readSound('{"volume":"loud","enabled":0}').enabled,true);
  const f=fixture({blocked:true});
  assert.doesNotThrow(()=>{f.engine.load();f.engine.set({enabled:false});f.engine.play("emit");});
  assert.equal(f.created(),0);
  const stored=fixture({storage:'{"enabled":false,"volume":0.4}'});
  stored.engine.load();stored.engine.play("emit");
  assert.equal(stored.created(),0);
  stored.engine.set({enabled:true});stored.engine.play("emit");
  assert.equal(JSON.parse(stored.writes.at(-1)).volume,0.4);
});

test("aucun contexte au chargement ; clics bornés, enveloppes sans boucle et nettoyage", () => {
  const f=fixture();f.engine.load();
  assert.equal(f.created(),0);
  f.engine.play("emit");
  f.engine.play("emit");
  assert.equal(f.oscillators.length,1);
  assert.equal(f.created(),1);
  for(const node of f.oscillators) {
    assert.ok(node.startTime>=0 && node.stopTime>node.startTime);
  }
  for (let i=0;i<60;i++) f.engine.play("basis");
  assert.ok(f.oscillators.length<=32);
  f.engine.set({enabled:false});
  assert.ok(f.oscillators.every(o=>o.stopped && o.disconnected));
  const count=f.oscillators.length;
  f.engine.play("streak");
  assert.equal(f.oscillators.length,count);
  f.engine.set({enabled:true,volume:0});
  f.engine.play("build");assert.equal(f.oscillators.length,count);
});

test("masquer la page coupe les notes et ne rejoue rien au retour", async () => {
  const f=fixture();
  f.engine.play("basis");f.hidden(true);f.engine.background();
  assert.ok(f.oscillators.every(o=>o.disconnected));
  const count=f.oscillators.length;
  f.engine.play("cycle");assert.equal(f.oscillators.length,count);
  f.hidden(false);await Promise.resolve();
  assert.equal(f.oscillators.length,count);
  f.engine.play("build");await Promise.resolve();
  assert.equal(f.oscillators.length,count+3);
});

test("reprise différée annulée par mute, changement de préférence ou mise en arrière-plan", async () => {
  for (const action of ["mute","reload","hide"]) {
    const f=fixture();f.context.state="suspended";
    let resolve;
    f.context.resume=()=>new Promise(r=>{resolve=r;});
    f.engine.play("cycle");
    if(action==="mute") f.engine.set({enabled:false});
    if(action==="reload") f.engine.load();
    if(action==="hide") { f.hidden(true); f.engine.background(); }
    resolve();await Promise.resolve();
    assert.equal(f.oscillators.length,0);
  }
});

test("audio indisponible ou reprise refusée : pas d’exception, état signalé", async () => {
  const f=fixture({unsupported:true});
  assert.doesNotThrow(()=>f.engine.play("correct"));
  assert.equal(f.engine.snapshot().unavailable,true);
  const denied=fixture();
  denied.context.state="suspended";
  denied.context.resume=()=>Promise.reject(Error("denied"));
  denied.engine.play("correct");
  await Promise.resolve();
  assert.equal(denied.engine.snapshot().unavailable,true);
  assert.equal(denied.oscillators.length,0);
});

test("les événements sonores sont explicites, hors des horloges et des achats automatiques", () => {
  const page=readFileSync(new URL("../app/page.tsx",import.meta.url),"utf8");
  assert.match(page,/if \(next === previous\) return;/);
  assert.match(page,/setGame\(next\);\s+sound.play\(cue\)/);
  assert.match(page,/sound.play\("emit"\)/);
  const automatic=readFileSync(new URL("../app/game-actions.ts",import.meta.url),"utf8")
    + readFileSync(new URL("../app/economy-state.ts",import.meta.url),"utf8");
  assert.doesNotMatch(automatic,/sound\.play|from ["'].*sound/);
});
