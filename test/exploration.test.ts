import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { explore,replay } from "../src/exploration/index.js";
import type {Problem,Candidate} from "../src/exploration/index.js";

const sample=(name="resource-dynamics"):Problem=>JSON.parse(readFileSync("examples/"+name+".json","utf8"));
const blank:Candidate={world:0,mechanisms:[],events:[]};
test("paired budget, reproducibility and no mutation",()=>{
  const p=sample(); const copy=structuredClone(p);
  const a=explore(p,120), b=explore(p,120);
  assert.deepEqual(a,b);assert.deepEqual(p,copy);
  for(const r of [a.random,a.adaptive]){
    assert.equal(r.evaluations,120);assert.ok(r.uniqueCandidates>=1 && r.uniqueCandidates<=120);assert.equal(r.policyRollouts,240);
    assert.equal(r.best.outcomes.length,2);
    assert.ok(r.best.severity>=0);assert.ok(r.bestOpportunity.opportunity>=0);
    assert.ok(r.distinctCells>=2);
    assert.equal(r.ablations.length+r.opportunityAblations.length,r.ablationEvaluations);
  }
  assert.equal(a.hypotheses.every(h=>h.status==="untested"),true);
});
test("structural hypothesis and alternative world are executable",()=>{
  const p=sample();
  const events=[{step:0,shock:0},{step:1,shock:0},{step:2,shock:0}];
  const a=replay(p,{world:1,mechanisms:[0,1],events});
  const b=replay(p,{world:1,mechanisms:[],events});
  const c=replay(p,{world:0,mechanisms:[],events});
  assert.notEqual(a.policies[0].outcome.score,b.policies[0].outcome.score);
  assert.notEqual(b.policies[0].outcome.score,c.policies[0].outcome.score);
  assert.equal(a.policies[0].history.length,p.horizon);
  assert.ok(a.policies[1].outcome.score>a.policies[0].outcome.score);
});
test("same shocks applied to every policy and snapshot effects are simultaneous",()=>{
  const p=sample();
  p.horizon=1;p.maxShocks=1;p.initial={reserve:50,demand:3,backlog:0};
  const a=replay(p,{world:0,mechanisms:[],events:[{step:0,shock:0}]});
  assert.deepEqual(a.policies[0].outcome.final,{reserve:50,demand:5,backlog:0});
  assert.deepEqual(a.policies[0].outcome.final,a.policies[1].outcome.final);
});
test("best result and ablations replay exactly",()=>{
  const p=sample(),r=explore(p,100).adaptive;
  const base=replay(p,blank).policies.map(x=>x.outcome.score);
  const outcomes=replay(p,r.best.candidate).policies.map(x=>x.outcome);
  assert.deepEqual(outcomes,r.best.outcomes);
  for(const a of r.ablations){
    const scores=replay(p,a.candidate).policies.map(x=>x.outcome.score);
    assert.equal(a.severity,Math.max(...scores.map((s,i)=>base[i]-s)));
    assert.equal(a.delta,r.best.severity-a.severity);
    assert.deepEqual(a.policyScoreDeltas,scores.map((s,i)=>({policy:p.policies[i].id,delta:s-outcomes[i].score})));
  }
});
test("opportunities and distinct market outcomes are explored",()=>{
  const p=sample("market-dynamics");
  const r=explore(p,150);
  assert.ok(r.adaptive.bestOpportunity.opportunity>0);
  assert.ok(r.adaptive.best.severity>0);
  assert.ok(r.adaptive.distinctCells>2);
  assert.deepEqual(replay(p,r.adaptive.bestOpportunity.candidate).policies.map(x=>x.outcome),r.adaptive.bestOpportunity.outcomes);
  const base=replay(p,blank).policies.map(x=>x.outcome.score);
  for(const a of r.adaptive.opportunityAblations){
    const scores=replay(p,a.candidate).policies.map(x=>x.outcome.score);
    assert.equal(a.opportunity,Math.max(...scores.map((s,i)=>s-base[i])));
    assert.equal(a.delta,r.adaptive.bestOpportunity.opportunity-a.opportunity);
  }
});
test("negative control: no effective events or mechanisms gives zero improvement",()=>{
  const p=sample();p.worlds=p.worlds.slice(0,1);p.mechanisms=[];p.shocks=[];p.maxShocks=0;
  const r=explore(p,20);
  for(const m of [r.adaptive,r.random]){assert.equal(m.best.severity,0);assert.equal(m.bestOpportunity.opportunity,0);assert.equal(m.distinctCells,2);}
});
test("malformed inputs and replay candidates fail closed",()=>{
  const p=sample();
  assert.throws(()=>explore({...p,horizon:0},20));
  assert.throws(()=>explore(p,0));
  assert.throws(()=>explore({...p,weights:{bogus:1}},20));
  assert.throws(()=>explore({...p,objective:"bad" as any},20));
  assert.throws(()=>explore({...p,mechanisms:[p.mechanisms[0],p.mechanisms[0]]},20));
  assert.throws(()=>explore({...p,shocks:[{id:"a",assumption:"a",effects:[{metric:"reserve",delta:Infinity}]}]},20));
  assert.throws(()=>replay(p,{world:99,mechanisms:[],events:[]}));
  assert.throws(()=>replay(p,{world:0,mechanisms:[0,0],events:[]}));
  assert.throws(()=>replay(p,{world:0,mechanisms:[],events:[{step:0,shock:0},{step:0,shock:1}]}));
});
test("returned candidate mutations do not corrupt subsequent runs",()=>{
  const p=sample();
  const a=explore(p,1);a.random.best.candidate.events.push({step:0,shock:0});
  assert.deepEqual(explore(p,1).random.best.candidate,blank);
});
