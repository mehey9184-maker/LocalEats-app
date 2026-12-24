import {execFileSync} from "node:child_process";
import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
const base=process.argv[2];
if(!/^[a-f0-9]{40}$/i.test(base??""))throw Error("Missing exact PR base SHA");
const run=(args)=>execFileSync("git",args,{encoding:"utf8"}).trim();
const paths=run(["diff","--name-only",base,"HEAD","--","src","public","index.html","vite.config.ts","package.json","package-lock.json"]);
if(!paths){console.log("No customer runtime changes");process.exit(0);}
const file="src/releases/customer.json";
const exists=run(["ls-tree",base,"--",file]);
if(!exists){console.log("Initial release ledger recorded");process.exit(0);}
const old=JSON.parse(run(["show",base+":"+file])).releases;
const latest=JSON.parse(readFileSync(file,"utf8")).releases;
const parts=v=>v.split(".").map(Number);
const a=parts(latest[0].version),b=parts(old[0].version);
assert.ok((a[0]-b[0]||a[1]-b[1]||a[2]-b[2])>0,"Customer runtime changes require a higher semantic version");
assert.deepEqual(latest.slice(-old.length),old,"Previous release entries must be preserved");
console.log("Customer release advanced from "+old[0].version+" to "+latest[0].version);
