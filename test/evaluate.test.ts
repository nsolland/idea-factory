import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { evaluateIdea, type Idea } from "../src/evaluate.js";
const fixture = (): Idea => JSON.parse(readFileSync("examples/service.json","utf8"));
test("deterministic multiple-seed comparison",()=>{
 const i=fixture(); const r=evaluateIdea(i,100);
 assert.deepEqual(r,evaluateIdea(i,100));
 assert.equal(r.status,"test");
 assert.ok(Math.abs(r.comparison.reduce((s,b)=>s+b.modeledWinShare,0)-1)<1e-9);
 assert.equal(r.nextTests.length,2);
});
test("simulation cannot validate untested hypotheses",()=>{
 const i=fixture(); i.hypotheses[0].status="supported";
 assert.throws(()=>evaluateIdea(i),/evidence references/);
});
test("contradicted hypothesis calls for revision",()=>{
 const i=fixture(); i.hypotheses[0].status="contradicted"; i.hypotheses[0].evidence=["synthetic test"];
 assert.equal(evaluateIdea(i,1).status,"revise");
});
test("invalid run counts fail closed",()=>{
 for(const n of [0,-1,10001,1.5,NaN]) assert.throws(()=>evaluateIdea(fixture(),n));
});
