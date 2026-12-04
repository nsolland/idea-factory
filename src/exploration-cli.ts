import { readFileSync } from "node:fs";
import { explore, replay } from "./exploration/index.js";
import type { Problem, Candidate } from "./exploration/index.js";
try {
  const [file,arg,receiptFile] = process.argv.slice(2);
  if (!file) throw new Error("Usage: npm run explore -- <problem.json> [budget] OR <problem.json> replay <candidate.json>");
  const problem=JSON.parse(readFileSync(file,"utf8")) as Problem;
  const result=arg==="replay" ? replay(problem,JSON.parse(readFileSync(receiptFile,"utf8")) as Candidate) : explore(problem,arg===undefined?200:Number(arg));
  console.log(JSON.stringify(result,null,2));
} catch(e) { console.error(e instanceof Error?e.message:String(e));process.exitCode=1; }
