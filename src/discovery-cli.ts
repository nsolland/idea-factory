import {readFileSync} from "node:fs";
import {discover} from "./exploration/discovery.js";
import type {DiscoveryInput} from "./exploration/discovery.js";
try{
  const [file]=process.argv.slice(2);
  if(!file)throw new Error("Usage: npm run --silent discover -- <observations.json>");
  console.log(JSON.stringify(discover(JSON.parse(readFileSync(file,"utf8")) as DiscoveryInput),null,2));
}catch(e){console.error(e instanceof Error?e.message:String(e));process.exitCode=1;}
