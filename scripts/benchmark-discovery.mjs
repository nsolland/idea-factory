import {discover} from "../dist/src/exploration/discovery.js";
import {createTransitionModel} from "../dist/src/exploration/index.js";
import {fixture} from "./discovery-fixtures.mjs";
const n=Number(process.argv[2]??30);
if(!Number.isSafeInteger(n)||n<1||n>100)throw new Error("seeds must be 1..100");
const results=[];
for(const kind of ["threshold","linear","gated","null","noise","constant","shift"]){
  const rows=[];
  for(let seed=0;seed<n;seed++){
    const input=fixture(seed,kind),r=discover(input);
    // Independently evaluate the emitted rules using the simulator, not the regression code.
    let replayMse=null;
    if(r.mechanism){
      const model=createTransitionModel({...input.problem,mechanisms:[r.mechanism]});
      const errors=input.holdout.flatMap(g=>g.transitions.map(o=>(model(o.before,o.world,o.policy,[0],o.shock).after.reserve-o.after.reserve)**2));
      replayMse=errors.reduce((a,b)=>a+b,0)/errors.length;
      if(Math.abs(replayMse-r.holdout.correctedMse)>1e-8)throw new Error("Compiled rule does not reproduce fitted model");
    }
    rows.push({seed,status:r.status,form:r.training.selected?.form??null,improvement:r.holdout.improvementOverBestControl,replayMse});
  }
  const supported=rows.filter(r=>r.status==="holdout-supported-hypothesis");
  results.push({kind,seeds:n,supported:supported.length,rejected:rows.filter(r=>r.status==="holdout-rejected").length,
    noCandidate:rows.filter(r=>r.status==="no-structural-candidate").length,
    meanImprovement:supported.length?supported.reduce((s,r)=>s+r.improvement,0)/supported.length:null,
    observationsPerSeed:400,rows});
}
console.log(JSON.stringify(results,null,2));
