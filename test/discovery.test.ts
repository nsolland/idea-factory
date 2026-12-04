import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {discover} from "../src/exploration/discovery.js";
import type {DiscoveryInput} from "../src/exploration/discovery.js";
import {createTransitionModel,explore,replay} from "../src/exploration/index.js";
import type {Problem} from "../src/exploration/index.js";
function fixture(kind:"threshold"|"null"|"constant"|"shift"="threshold"):DiscoveryInput{
  const problem:Problem=JSON.parse(readFileSync("examples/resource-dynamics.json","utf8"));
  problem.mechanisms=[];
  const model=createTransitionModel(problem);
  const groups=(split:string)=>Array.from({length:3},(_,g)=>({id:split+g,transitions:Array.from({length:20},(_,i)=>{
    const before={reserve:50+g,demand:1+i%10,backlog:(i*7+g)%13};
    const world=g%2,policy=i%2;
    const {snapshot,after}=model(before,world,policy);
    if(kind==="threshold")after.reserve+=snapshot.demand>=6?4:0;
    if(kind==="constant")after.reserve+=3;
    if(kind==="shift")after.reserve+=(split==="train"?1:-1)*(snapshot.demand>=6?4:0);
    return {before,after,world,policy};
  })}));
  return {schemaVersion:"mechanism-discovery.v1",problem,target:"reserve",training:groups("train"),holdout:groups("holdout")};
}
test("discovers missing threshold, compiles to real engine, does not mutate inputs",()=>{
  const input=fixture(),copy=structuredClone(input),r=discover(input);
  assert.equal(r.status,"holdout-supported-hypothesis");
  assert.equal(r.training.selected?.form.kind,"threshold");
  assert.ok(r.holdout.improvementOverBestControl!>.99);
  assert.deepEqual(discover(input),r);assert.deepEqual(input,copy);
  const model=createTransitionModel({...input.problem,mechanisms:[r.mechanism!]});
  for(const g of input.holdout)for(const o of g.transitions)
    assert.ok(Math.abs(model(o.before,o.world,o.policy,[0]).after.reserve-o.after.reserve)<1e-8);
  const extended={...input.problem,mechanisms:[r.mechanism!]};
  const receipt=explore(extended,50);
  assert.equal(receipt.hypotheses[0].status,"untested");
});
test("null, constant bias and reversed holdout do not emit structural mechanisms",()=>{
  for(const kind of ["null","constant","shift"] as const){
    const r=discover(fixture(kind));
    assert.equal(r.mechanism,null);
    assert.equal(r.status,kind==="shift"?"holdout-rejected":"no-structural-candidate");
  }
});
test("holdout cannot affect candidate selection",()=>{
  const input=fixture(),a=discover(input);
  for(const g of input.holdout)for(const o of g.transitions)o.after.reserve+=100;
  const b=discover(input);
  assert.deepEqual(a.training,b.training);assert.equal(b.mechanism,null);
});
test("duplicate groups, insufficient data and unknown contexts fail closed",()=>{
  const a=fixture();
  assert.throws(()=>discover({...a,holdout:a.training}),/Duplicate/);
  assert.throws(()=>discover({...a,training:a.training.slice(0,1)}),/groups/);
  assert.throws(()=>discover({...a,target:"missing"}),/target/);
  a.training[0].transitions[0].world=99;
  assert.throws(()=>discover(a),/context/);
});
test("one-step model matches replay including shock timing and mechanism",()=>{
  const p=fixture().problem,c={world:1,mechanisms:[],events:[{step:0,shock:0},{step:5,shock:1}]};
  const a=replay(p,c),step=createTransitionModel(p);
  for(let q=0;q<p.policies.length;q++){
    let s=p.initial;
    for(let t=0;t<p.horizon;t++){
      s=step(s,c.world,q,[],c.events.find(e=>e.step===t)?.shock).after;
      assert.deepEqual(s,a.policies[q].history[t]);
    }
  }
});
