import { readFileSync } from "node:fs";
import { evaluateIdea } from "./evaluate.js";
import type { Idea } from "./evaluate.js";
try {
  const [file, runs] = process.argv.slice(2);
  if (!file) throw new Error("Usage: npm run evaluate -- <idea.json> [runs]");
  const idea = JSON.parse(readFileSync(file,"utf8")) as Idea;
  console.log(JSON.stringify(evaluateIdea(idea,runs===undefined?100:Number(runs)),null,2));
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode=1;
}
