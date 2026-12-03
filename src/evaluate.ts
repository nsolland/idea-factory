import { runParallelFutures } from "./parallel-futures/index.js";
import type { SimulationScenario } from "./parallel-futures/index.js";

export type Hypothesis = {
  claim: string;
  status: "untested" | "supported" | "contradicted";
  evidence: string[];
  nextTest: string;
};
export type Idea = { title: string; hypotheses: Hypothesis[]; scenario: SimulationScenario };

export function evaluateIdea(idea: Idea, runs = 100) {
  if (!idea.title?.trim() || !Array.isArray(idea.hypotheses) || !idea.hypotheses.length)
    throw new Error("A title and at least one hypothesis are required");
  if (!Number.isSafeInteger(runs) || runs < 1 || runs > 10000)
    throw new Error("runs must be an integer from 1 to 10000");
  for (const h of idea.hypotheses) {
    if (!h.claim?.trim() || !h.nextTest?.trim() || !Array.isArray(h.evidence) ||
        h.evidence.some(e => typeof e !== "string" || !e.trim()) ||
        !["untested","supported","contradicted"].includes(h.status))
      throw new Error("Invalid hypothesis");
    if (h.status !== "untested" && !h.evidence.length)
      throw new Error("Supported or contradicted hypotheses require evidence references");
  }
  if (!Number.isSafeInteger(idea.scenario.seed + runs - 1)) throw new Error("Seed range overflow");
  const scores = new Map<string, {scores:number[]; wins:number}>();
  for (let i=0; i<runs; i++) {
    const receipt = runParallelFutures({...idea.scenario, seed:idea.scenario.seed+i});
    const best = receipt.comparison[0].score;
    const winners = receipt.comparison.filter(x=>x.score===best);
    for (const b of receipt.branches) {
      if (!Number.isFinite(b.score)) throw new Error("Non-finite simulation score");
      const v = scores.get(b.branchId) ?? {scores:[],wins:0};
      v.scores.push(b.score);
      if (b.score === best) v.wins += 1/winners.length;
      scores.set(b.branchId,v);
    }
  }
  const comparison = [...scores].map(([branchId,v]) => {
    const s = [...v.scores].sort((a,b)=>a-b);
    return {branchId, mean:s.reduce((a,b)=>a+b,0)/runs,
      p10:s[Math.floor((runs-1)*.1)], p90:s[Math.floor((runs-1)*.9)],
      modeledWinShare:v.wins/runs};
  }).sort((a,b)=>b.mean-a.mean || a.branchId.localeCompare(b.branchId));
  return {title:idea.title, runs, firstSeed:idea.scenario.seed,
    assumptions:idea.scenario.assumptions, scenario:idea.scenario, hypotheses:idea.hypotheses,
    comparison, nextTests:idea.hypotheses.filter(h=>h.status!=="supported").map(h=>h.nextTest),
    status:idea.hypotheses.some(h=>h.status==="contradicted")?"revise":
      idea.hypotheses.some(h=>h.status==="untested")?"test":"review_evidence",
    limitation:"Simulated scores depend on supplied assumptions and weights. They are not forecasts or evidence of market demand. Evidence references and labels are supplied by the user, not independently verified."};
}
