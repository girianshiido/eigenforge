import test from "node:test";
import assert from "node:assert/strict";
import { INSTRUMENTS } from "../app/game-economy.ts";
import { advanced } from "../app/workshop-exercises/advanced.ts";
import { workshopRoutes } from "../app/adaptive-practice.ts";
import { restoreState } from "../app/save-state.ts";
import { advancedQuestion, finalSession, recordStudy, report, reviewSession, reviewGroups } from "../app/study.ts";

const correct = q => q.choices.findIndex(c => c.correct);
const answer = q => q.choices[correct(q)].text;
const matrix = q => q.formula.match(/⟦([^⟧]*)⟧/)[1].split(";").map(row => row.split(",").map(Number));
const classification = (low, high) => high < 0 ? "Définie négative" : high === 0 ? "Négative non définie"
  : low < 0 ? "Indéfinie" : low === 0 ? "Positive non définie" : "Définie positive";

test("68 défis distincts et variables, sans toucher aux 340 tâches de référence", () => {
  assert.deepEqual(Object.keys(advanced).sort(), INSTRUMENTS.map(w=>w.id).sort());
  assert.equal(workshopRoutes.length,340);
  for (const [i,w] of INSTRUMENTS.entries()) {
    const variants = new Set();
    for(let draw=0;draw<100;draw++) {
      const q = advancedQuestion(i);
      assert.equal(q.workshopId,w.id);
      assert.equal(q.taskKind,"advanced");
      assert.ok(q.explanation && q.prompt && q.formula);
      assert.doesNotMatch(JSON.stringify(q),/NaN|undefined|Infinity|⟬[^⟭]+¦0⟭/);
      assert.ok([2,4].includes(q.choices.length));
      assert.equal(q.choices.filter(c=>c.correct).length,1);
      assert.equal(new Set(q.choices.map(c=>c.text)).size,q.choices.length,w.id);
      if (["matrix-rank-reducer","image-forge","spectral-chamber"].includes(w.id))
        assert.ok(q.choices.every(c=>Number(c.text)>=0 && Number(c.text)<=3));
      variants.add(q.formula + q.prompt + answer(q));
    }
    assert.ok(variants.size>1,w.id);
  }
});

test("recalcul des déterminants, des adjoints et de la positivité à partir des données affichées", () => {
  for (let n=0;n<150;n++) {
    const q = advancedQuestion(39);
    const [[a,b,c],[d,e,f],[g,h,i]] = matrix(q);
    assert.equal(+answer(q),a*(e*i-f*h)-b*(d*i-f*g)+c*(d*h-e*g));
    const adj = advancedQuestion(64);
    const A = matrix(adj);
    const G = matrix({formula:adj.formula.split("\n")[1]});
    const B = matrix({formula:answer(adj)});
    for (let r=0;r<2;r++) for (let s=0;s<2;s++)
      assert.equal(A[0][r]*G[0][s]+A[1][r]*G[1][s],G[r][0]*B[0][s]+G[r][1]*B[1][s]);
    const pos = advancedQuestion(67);
    const [[x,y],[z,t]] = matrix(pos);
    assert.equal(y,z);
    assert.equal(answer(pos),classification(x*t-y*z,1));
  }
});

test("les trois étapes de synthèse portent sur une même matrice et se corrigent indépendamment", () => {
  for (let i=0;i<120;i++) {
    const [sym,base,sign] = finalSession().questions;
    const [[a,b],[c,d]] = matrix(base);
    assert.equal(b,c);
    assert.equal(a,d);
    assert.equal(+answer(sym)+Number(sym.formula.match(/t \+ (\d+)/)[1]),b);
    assert.equal(base.formula,sign.formula);
    assert.ok(answer(base).startsWith("(⟬1¦√2⟭(1 ; "+(a+b>a-b?1:-1)+")"));
    assert.equal(answer(sign),classification(Math.min(a+b,a-b),Math.max(a+b,a-b)));
  }
});

test("ouvrir le réseau ne valide aucune tâche ; réviser ne consomme ni anomalie ni série", () => {
  const s = {...restoreState(null), highestWorkshop:67, anomalies:2, streak:2,
    pendingQuestion: workshopRoutes[0].generate()};
  assert.deepEqual(report(s.questionHistory),{confirmed:0,succeeded:0,total:340});
  const session=reviewSession(s.questionHistory,workshopRoutes);
  assert.equal(session.questions.length,5);
  const first=session.questions[0];
  const failed=recordStudy(s,session,0,[(correct(first)+1)%first.choices.length]);
  assert.equal(reviewGroups(failed.questionHistory,workshopRoutes)[0].pool[0].key,workshopRoutes[0].key);
  const next=recordStudy(failed,session,0,[correct(first)]);
  assert.deepEqual({...next,questionHistory:s.questionHistory},s);
  assert.deepEqual(report(next.questionHistory),{confirmed:0,succeeded:1,total:340});
  assert.equal(reviewGroups(next.questionHistory,workshopRoutes).some(g=>g.label==="À confirmer"),false);
  let progress=next;
  for(const task of workshopRoutes.slice(1,6)){
    const run=reviewSession(progress.questionHistory,[task]);
    progress=recordStudy(progress,run,0,[correct(run.questions[0])]);
  }
  assert.equal(reviewGroups(progress.questionHistory,workshopRoutes).find(g=>g.label==="À confirmer").pool.length,1);
});

test("défis et meilleur score restent séparés du socle, y compris au rechargement", () => {
  const s={...restoreState(null),highestWorkshop:67};
  const q=advancedQuestion(67);
  const run={kind:"advanced",questions:[q]};
  const won=recordStudy(s,run,0,[correct(q)]);
  assert.equal(recordStudy(won,run,0,[correct(q)]),won);
  const final=finalSession();
  const answers=final.questions.map(correct);
  assert.equal(recordStudy(won,final,1,answers.slice(0,2)),won);
  const best=recordStudy(won,final,2,answers);
  const replay=recordStudy(best,final,2,answers.map(x=>(x+1)%4));
  const loaded=restoreState(JSON.stringify(replay));
  assert.equal(loaded.finalBest,3);
  assert.deepEqual(loaded.advancedSolved,[q.workshopId]);
  assert.deepEqual(loaded.questionHistory,s.questionHistory);
  const old=restoreState(JSON.stringify({...s,highestWorkshop:0,advancedSolved:["bogus",q.workshopId],finalBest:5}));
  assert.deepEqual(old.advancedSolved,[]);
  assert.equal(old.finalBest,null);
});
