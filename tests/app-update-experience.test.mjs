import test from "node:test";import assert from "node:assert/strict";import {verifyPrecachedAssets,verifyRootAppUpdate,VERIFY_UPDATE,installVerifiedApp} from "../src/services/appUpdateVerify.ts";
const origin="https://customer.example";
const matching=(url)=>new Response("ok",{headers:{"content-type":url.endsWith(".js")?"application/javascript":url.endsWith(".css")?"text/css":"text/html"}});
test("verification progress counts actual confirmed assets, not invented bytes",async()=>{
 const events=[];await verifyPrecachedAssets([{url:"index.html"},{url:"assets/app.js"},{url:"assets/app.css"}],origin,async url=>matching(url),x=>events.push(x));
 assert.deepEqual(events,[{checked:0,total:3},{checked:1,total:3},{checked:2,total:3},{checked:3,total:3}]);
});
test("missing static asset, foreign origin or private API path blocks readiness",async()=>{
 const events=[];await assert.rejects(verifyPrecachedAssets(["index.html","assets/app.js"],origin,async url=>url.endsWith("js")?undefined:matching(url),x=>events.push(x)),/missing/);
 assert.equal(events.at(-1).checked,1);
 for(const manifest of [["assets/app.js"],["index.html","https://evil.test/a.js"],["index.html","/api/v1/orders"]])await assert.rejects(verifyPrecachedAssets(manifest,origin,async url=>matching(url),()=>{}));
});
test("only root worker, complete progress and same controller can trigger readiness",async()=>{
 const verified=[];const container={controller:{scriptURL:origin+"/sw.js",postMessage(m,[port]){
  assert.equal(m.type,VERIFY_UPDATE);
  port.postMessage({type:VERIFY_UPDATE,status:"progress",checked:1,total:1});
  port.postMessage({type:VERIFY_UPDATE,status:"ready"});
 }}};
 await verifyRootAppUpdate(container,origin,x=>verified.push(x),new AbortController().signal,100);
 assert.deepEqual(verified,[{checked:1,total:1}]);
 container.controller={scriptURL:origin+"/sw.js",postMessage(m,[port]){port.postMessage({type:VERIFY_UPDATE,status:"ready"})}};
 await assert.rejects(verifyRootAppUpdate(container,origin,()=>{},new AbortController().signal,100),/not fully verified/);
 container.controller={scriptURL:origin+"/firebase-messaging-sw.js"};
 await assert.rejects(verifyRootAppUpdate(container,origin,()=>{},new AbortController().signal,100),/unavailable/);
});
test("timeout and cancellation cannot reload",async()=>{
 const c={controller:{scriptURL:origin+"/sw.js",postMessage(){}}};
 await assert.rejects(verifyRootAppUpdate(c,origin,()=>{},new AbortController().signal,10),/timed out/);
 const controller=new AbortController();const result=verifyRootAppUpdate(c,origin,()=>{},controller.signal,100);controller.abort();
 await assert.rejects(result,/cancelled/);
});

test("wrong MIME type cannot promote an HTML fallback to a script",async()=>{
 const removed=[];await assert.rejects(verifyPrecachedAssets(["index.html","assets/app.js"],origin,async()=>new Response("<html>bad fallback</html>",{headers:{"content-type":"text/html"}}),()=>{},async url=>removed.push(url)),/unexpected format/);assert.deepEqual(removed,["assets/app.js"]);
});
test("a failed download or local static check never activates a candidate worker",async()=>{
 for(const failure of ["download","verify",null]){
  const calls=[];
  await (failure?assert.rejects:async p=>p)(installVerifiedApp(async()=>{calls.push("download");if(failure==="download")throw Error("bad download")},async()=>{calls.push("verify");if(failure==="verify")throw Error("bad verify")},async()=>{calls.push("activate")}));
  assert.deepEqual(calls,failure==="download"?["download"]:failure==="verify"?["download","verify"]:["download","verify","activate"]);
 }
});
test("verified update screen receives the target worker release notes, not the old tab's notes",async()=>{
 const release={version:"4.1.0",changes:["Clearer update reminders","Release notes in Settings"]};
 const received=[];
 const container={controller:{scriptURL:origin+"/sw.js",postMessage(_m,[port]){
  port.postMessage({type:VERIFY_UPDATE,status:"release",release});
  port.postMessage({type:VERIFY_UPDATE,status:"progress",checked:1,total:1});
  port.postMessage({type:VERIFY_UPDATE,status:"ready"});
 }}};
 await verifyRootAppUpdate(container,origin,()=>{},new AbortController().signal,100,note=>received.push(note));
 assert.deepEqual(received,[release]);
});
test("a verified worker must still control the page at the moment of reopening",async()=>{
 const {verifiedWorkerStillCurrent}=await import("../src/services/appUpdateVerify.ts");
 const first={scriptURL:origin+"/sw.js"},second={scriptURL:origin+"/sw.js"};
 const container={controller:first},ctrl=new AbortController();
 assert.equal(verifiedWorkerStillCurrent(container,first,ctrl.signal),true);
 container.controller=second;assert.equal(verifiedWorkerStillCurrent(container,first,ctrl.signal),false);
 container.controller=first;ctrl.abort();assert.equal(verifiedWorkerStillCurrent(container,first,ctrl.signal),false);
});
test("verified prior release is an explicit recovery choice, not automatic readiness",async()=>{
 const release={version:"4.0.0",changes:["Previous release"]};
 const container={controller:{scriptURL:origin+"/sw.js",postMessage(_m,[port]){port.postMessage({type:VERIFY_UPDATE,status:"rollback_available",release});}}};
 const result=await verifyRootAppUpdate(container,origin,()=>{},new AbortController().signal,100);
 assert.deepEqual(result,{kind:"rollback_available",release});
 container.controller.postMessage=(_m,[port])=>port.postMessage({type:VERIFY_UPDATE,status:"rollback_available",release:{version:"invalid",changes:[]}});
 await assert.rejects(verifyRootAppUpdate(container,origin,()=>{},new AbortController().signal,100),/Previous release could not be verified/);
});
