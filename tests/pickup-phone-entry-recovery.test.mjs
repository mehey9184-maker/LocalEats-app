import test from "node:test";
import assert from "node:assert/strict";
import {build} from "esbuild";
import {readFileSync} from "node:fs";
const out=await build({entryPoints:["src/utils.ts"],bundle:true,write:false,format:"esm",platform:"node",logLevel:"silent"});
const u=await import("data:text/javascript;base64,"+Buffer.from(out.outputFiles[0].contents).toString("base64"));
test("ordinary local number keeps its leading zero and formats without inventing a prefix",()=>{
 assert.equal(u.formatSAPhone("0"),"0");
 assert.equal(u.formatSAPhone("0712345678"),"071 234 5678");
 assert.equal(u.formatSAPhone("+27712345678"),"+27 71 234 5678");
 assert.equal(u.validateSAPhone("071 234 5678"),true);
 assert.equal(u.validateSAPhone("+27 71 234 5678"),true);
 assert.equal(u.toDBPhone("071 234 5678"),"+27712345678");
});
test("reject an overlong or foreign pasted number as a whole, not a truncated valid telephone",()=>{
 for(const bad of ["07123456789","+277123456789","+34 56 789 09765","0712345678x","270712345678"]){
  const edit=u.editSAPhone("071 234 5678",bad);
  assert.equal(edit.value,"071 234 5678");assert.ok(edit.error);
  assert.equal(u.toDBPhone(bad),null);
 }
 assert.equal(u.editSAPhone("","0712345678").value,"071 234 5678");
 assert.equal(u.editSAPhone("","0712345678").error,null);
 assert.equal(u.editSAPhone("","+",).value,"+");
 assert.equal(u.editSAPhone("","").value,"");
});
test("all active phone entry points use bounded editing and show recovery",()=>{
 for(const file of ["src/App.tsx","src/screens/auth/SignUpScreen.tsx","src/screens/auth/CompleteProfileScreen.tsx","src/screens/CheckoutScreen.tsx"]){
  const text=readFileSync(file,"utf8");assert.match(text,/editSAPhone\(/,file);assert.match(text,/phoneEditError/,file);
 }
});
test("location quality preserves strict freshness and offers concrete recovery on the same screen",()=>{
 const app=readFileSync("src/App.tsx","utf8"), failure=readFileSync("src/services/pickupLocationFailure.ts","utf8");
 assert.match(app,/pickupLocationQualityRecovery\(position\)/);
 assert.match(failure,/browser.*precise location|precise location.*browser/i);
 assert.match(failure,/window|outside/i);
});
