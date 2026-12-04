import {createHash} from "node:crypto";
import {createTransitionModel} from "./index.js";
import type {Problem,State,Mechanism,Rule,Condition,Effect} from "./index.js";

export type Observation={before:State;after:State;world:number;policy:number;mechanisms?:number[];shock?:number};
export type Group={id:string;transitions:Observation[]};
export type DiscoveryInput={
  schemaVersion:"mechanism-discovery.v1";problem:Problem;target:string;
  training:Group[];holdout:Group[];
};
type Row={x:State;y:number};
type Form={kind:"constant"|"linear"|"threshold"|"gated-linear";source?:string;gate?:Condition};
type Fit={form:Form;intercept:number;slope:number;trainMse:number;criterion:number};
const fail=(m:string):never=>{throw new Error(m);};
const finite=(x:unknown):x is number=>typeof x==="number"&&Number.isFinite(x)&&Math.abs(x)<=1e12;
const mean=(xs:number[])=>xs.reduce((a,b)=>a+b,0)/xs.length;
const hash=(x:unknown)=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
const mse=(rows:Row[],f:(x:State)=>number)=>mean(rows.map(r=>(r.y-f(r.x))**2));
function active(g:Condition,x:State){return g.op==="gte"?x[g.metric]>=g.value:x[g.metric]<g.value;}
function feature(f:Form,x:State){
  if(f.kind==="constant")return 0;
  if(f.kind==="linear")return x[f.source!];
  if(f.kind==="threshold")return active(f.gate!,x)?1:0;
  return active(f.gate!,x)?x[f.source!]:0;
}
const predict=(f:Fit,x:State)=>f.intercept+f.slope*feature(f.form,x);
function fit(form:Form,rows:Row[]):Fit|undefined{
  const xs=rows.map(r=>feature(form,r.x)), mx=mean(xs),my=mean(rows.map(r=>r.y));
  const varx=mean(xs.map(x=>(x-mx)**2));
  if(form.kind!=="constant"&&varx<=1e-20)return;
  const slope=form.kind==="constant"?0:mean(xs.map((x,i)=>(x-mx)*(rows[i].y-my)))/varx;
  const intercept=my-slope*mx;
  const trainMse=mse(rows,x=>intercept+slope*feature(form,x));
  const k=form.kind==="constant"?1:form.kind==="linear"?2:form.kind==="threshold"?3:4;
  // Complexity penalty includes selected threshold / gate. Selection never reads holdout.
  const criterion=rows.length*Math.log(Math.max(trainMse,1e-24))+k*Math.log(rows.length);
  if(![intercept,slope,trainMse,criterion].every(Number.isFinite))return;
  return {form,intercept,slope,trainMse,criterion};
}
function rulesFor(target:string,f:Fit):Rule[]{
  const rules:Rule[]=[];
  if(f.intercept!==0)rules.push({id:"offset",effects:[{metric:target,delta:f.intercept}]});
  const effect:Effect={metric:target,delta:f.form.kind==="threshold"?f.slope:0};
  if(f.form.kind==="linear"||f.form.kind==="gated-linear"){effect.source=f.form.source;effect.scale=f.slope;}
  if(f.slope!==0)rules.push({id:"discovered-response",...(f.form.gate?{when:[f.form.gate]}:{}),effects:[effect]});
  return rules;
}
export function discover(input:DiscoveryInput){
  if(!input||input.schemaVersion!=="mechanism-discovery.v1"||typeof input.target!=="string")fail("Invalid discovery input");
  const p=input.problem, transition=createTransitionModel(p), keys=Object.keys(p.initial);
  if(!keys.includes(input.target))fail("Unknown target metric");
  if(keys.length>16)fail("Discovery supports up to 16 metrics");
  if(p.mechanisms.length>=12)fail("Reserve one mechanism slot for discovery");
  const seen=new Set<string>();
  let count=0;
  function groups(gs:Group[]){
    if(!Array.isArray(gs)||gs.length<3||gs.length>100)fail("Require 3..100 independent groups per split");
    return gs.map(g=>{
      if(!g||typeof g.id!=="string"||!g.id.trim()||seen.has(g.id))fail("Duplicate or invalid observation group");
      seen.add(g.id);
      if(!Array.isArray(g.transitions)||g.transitions.length<4||g.transitions.length>1000)fail("Require 4..1000 transitions per group");
      count+=g.transitions.length;if(count>5000)fail("Discovery transition limit exceeded");
      return {id:g.id,rows:g.transitions.map(o=>{
        if(!o||!o.before||!o.after||Object.keys(o.before).length!==keys.length||Object.keys(o.after).length!==keys.length||
          !keys.every(k=>Object.hasOwn(o.before,k)&&Object.hasOwn(o.after,k)&&finite(o.before[k])&&finite(o.after[k])))fail("Malformed observation");
        const {snapshot,after}=transition(o.before,o.world,o.policy,o.mechanisms??[],o.shock);
        const y=o.after[input.target]-after[input.target];
        if(!finite(y)||!keys.every(k=>finite(snapshot[k])))fail("Observation residual out of range");
        return {x:snapshot,y};
      })};
    });
  }
  const train=groups(input.training), rows=train.flatMap(g=>g.rows);
  if(rows.length<30)fail("Require at least 30 training transitions");
  const constant=fit({kind:"constant"},rows)!;
  const baseTrain=mse(rows,()=>0);
  let best:Fit|undefined;
  let tested=0;
  function consider(form:Form){
    const f=fit(form,rows);if(!f)return;tested++;
    if(!best||f.criterion<best.criterion)best=f;
  }
  for(const source of keys)consider({kind:"linear",source});
  for(const metric of keys){
    const values=rows.map(r=>r.x[metric]).sort((a,b)=>a-b);
    const gates=new Set<number>();
    for(const q of [.1,.25,.5,.75,.9]){
      const i=Math.floor((values.length-1)*q),v=values[i],next=values.find(x=>x>v);
      if(next!==undefined)gates.add(v+(next-v)/2);
    }
    for(const value of gates)for(const op of ["gte","lt"] as const){
      const gate={metric,op,value};
      const support=rows.filter(r=>active(gate,r.x)).length;
      const minimum=Math.max(8,Math.ceil(rows.length*.1));
      if(support<minimum||rows.length-support<minimum)continue;
      consider({kind:"threshold",gate});
      for(const source of keys)consider({kind:"gated-linear",source,gate});
    }
  }
  // The final model is locked before the holdout is even parsed.
  const chosen=best as Fit|undefined;
  const trainSelected=!!chosen&&chosen.criterion<constant.criterion&&chosen.trainMse<=constant.trainMse*.9&&baseTrain>1e-18;
  const held=groups(input.holdout), hr=held.flatMap(g=>g.rows);
  if(hr.length<30)fail("Require at least 30 holdout transitions");
  const selected=trainSelected?chosen!:undefined;
  const baseline=mse(hr,()=>0),bias=mse(hr,x=>predict(constant,x));
  const corrected=selected?mse(hr,x=>predict(selected,x)):undefined;
  const groupResults=held.map(g=>({id:g.id,n:g.rows.length,baseline:mse(g.rows,()=>0),constant:mse(g.rows,x=>predict(constant,x)),
    corrected:selected?mse(g.rows,x=>predict(selected,x)):null}));
  const improved=groupResults.filter(g=>g.corrected!==null&&g.corrected<Math.min(g.baseline,g.constant)).length;
  const reference=Math.min(baseline,bias);
  const supported=corrected!==undefined&&reference>1e-18&&corrected<=reference*.9&&improved>=Math.ceil(held.length*2/3);
  let mechanism:Mechanism|null=null;
  if(supported&&selected){
    const rules=rulesFor(input.target,selected);
    const id="discovered-"+hash({target:input.target,rules}).slice(0,16);
    if(p.mechanisms.some(m=>m.id===id))fail("Discovered mechanism already exists");
    mechanism={id,hypothesis:"Unmodeled response in "+input.target+" follows "+JSON.stringify(selected.form),
      nextTest:"Independently vary the proposed source/gate while holding competing explanations fixed; repeat in a new observation group.",rules};
  }
  const status=supported?"holdout-supported-hypothesis":trainSelected?"holdout-rejected":"no-structural-candidate";
  const payload={schemaVersion:"mechanism-discovery-receipt.v1",problemHash:hash(p),inputHash:hash(input),
    target:input.target,status,training:{groups:train.length,transitions:rows.length,baselineMse:baseTrain,constantMse:constant.trainMse,
      testedForms:tested,selected: selected??null},
    holdout:{groups:held.length,transitions:hr.length,baselineMse:baseline,constantMse:bias,correctedMse:corrected??null,
      improvementOverBestControl:corrected!==undefined&&reference>1e-18?1-corrected/reference:null,improvedGroups:improved,groupResults},
    mechanism,limitation:"Predictive residual structure, not causal proof. Independent groups and accurate observed state/context are caller responsibilities. The bounded grammar uses observed metrics, affine responses and threshold-gated responses; latent variables and arbitrary mechanisms may remain undiscovered. Holdout must not be reused for subsequent selection."};
  return {...payload,receiptHash:hash(payload)};
}
