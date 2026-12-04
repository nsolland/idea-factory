import {readFileSync} from "node:fs";
import {createTransitionModel} from "../dist/src/exploration/index.js";
export function fixture(seed=42,kind="threshold"){
  const problem=JSON.parse(readFileSync("examples/resource-dynamics.json","utf8"));
  problem.mechanisms=[]; // The ground-truth mechanism is withheld from the learner.
  const baseline=createTransitionModel(problem);
  let state=seed>>>0;
  const rand=()=>{state=(Math.imul(1664525,state)+1013904223)>>>0;return state/4294967296;};
  function groups(split){
    return Array.from({length:5},(_,g)=>({id:split+"-"+g,transitions:Array.from({length:40},(_,i)=>{
      // Independently controlled starting states, balanced source levels and known interventions.
      const before={reserve:25+rand()*50,demand:1+(i%10),backlog:rand()*10};
      const world=g%2,policy=i%2,shock=i%7===0?1:undefined;
      const {snapshot,after}=baseline(before,world,policy,[],shock);
      let missing=0;
      if(kind==="threshold")missing=snapshot.demand>=6?4:0;
      else if(kind==="linear")missing=-0.75*snapshot.demand;
      else if(kind==="gated")missing=snapshot.demand>=6?0.8*snapshot.backlog:0;
      else if(kind==="shift")missing=(split==="train"?1:-1)*(snapshot.demand>=6?4:0);
      else if(kind==="constant")missing=3;
      if(kind!=="null")after.reserve+=missing+(rand()-.5)*.2;
      return {before,after,world,policy,...(shock===undefined?{}:{shock})};
    })}));
  }
  return {schemaVersion:"mechanism-discovery.v1",problem,target:"reserve",training:groups("train"),holdout:groups("holdout")};
}
