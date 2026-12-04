import {readFileSync} from "node:fs";
import {explore} from "../dist/src/exploration/index.js";
const seeds=Number(process.argv[2]??30), budget=Number(process.argv[3]??200);
if(!Number.isSafeInteger(seeds)||seeds<1||seeds>100)throw new Error("seeds must be 1..100");
const avg=xs=>xs.reduce((a,b)=>a+b,0)/xs.length;
const results=[];
for(const name of ["resource-dynamics","market-dynamics"]){
  const p=JSON.parse(readFileSync("examples/"+name+".json","utf8"));
  const rows=[];
  for(let seed=0;seed<seeds;seed++){
    const r=explore({...p,seed},budget);
    rows.push({
      seed,
      randomStress:r.random.best.severity,adaptiveStress:r.adaptive.best.severity,
      randomOpportunity:r.random.bestOpportunity.opportunity,adaptiveOpportunity:r.adaptive.bestOpportunity.opportunity,
      randomCells:r.random.distinctCells,adaptiveCells:r.adaptive.distinctCells,
      randomUnique:r.random.uniqueCandidates,adaptiveUnique:r.adaptive.uniqueCandidates,
      randomRollouts:r.random.policyRollouts,adaptiveRollouts:r.adaptive.policyRollouts,
      ablationRollouts:r.random.ablationPolicyRollouts+r.adaptive.ablationPolicyRollouts,
      baselineRollouts:r.baselinePolicyRollouts
    });
  }
  const compare=(a,b)=>({randomMean:avg(rows.map(r=>r[a])),adaptiveMean:avg(rows.map(r=>r[b])),
    adaptiveWins:rows.filter(r=>r[b]>r[a]).length,randomWins:rows.filter(r=>r[b]<r[a]).length,ties:rows.filter(r=>r[b]===r[a]).length});
  results.push({example:name,seeds,budget,objective:p.objective,
    stress:compare("randomStress","adaptiveStress"),opportunity:compare("randomOpportunity","adaptiveOpportunity"),
    diversity:compare("randomCells","adaptiveCells"),uniqueCandidates:compare("randomUnique","adaptiveUnique"),searchPolicyRollouts:rows.reduce((n,r)=>n+r.randomRollouts+r.adaptiveRollouts,0),
    additionalAblationRollouts:rows.reduce((n,r)=>n+r.ablationRollouts,0),baselineRollouts:rows.reduce((n,r)=>n+r.baselineRollouts,0),rows});
}
console.log(JSON.stringify(results,null,2));
