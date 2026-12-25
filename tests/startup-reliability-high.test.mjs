import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {saveEntryChoices,cookieChoice,ENTRY_COOKIES,ENTRY_PRIVACY} from "../src/services/entryConsent.ts";
const app=readFileSync("src/App.tsx","utf8");
const auth=readFileSync("src/lib/supabase.ts","utf8");
const consent=readFileSync("src/components/CustomerEntryConsent.tsx","utf8");
const recovery=readFileSync("src/components/ErrorBoundary.tsx","utf8");
test("startup tolerates denied storage and does not persist a redundant token",()=>{
 const startup=app.slice(app.indexOf("const hasToken"),app.indexOf('const handleJwtExpired'));
 assert.doesNotMatch(startup,/Object\.keys\(localStorage\)|localStorage\.(getItem|setItem|removeItem)/);
 assert.doesNotMatch(startup,/session\.access_token/);
});
test("startup handles unresolved auth by bounded retry, no reload-only loop",()=>{
 assert.match(auth,/withSessionDeadline\(supabase\.auth\.getSession\(\),\s*timeoutMs\)/);
 assert.match(app,/setAuthRestoreAttempt\(/);
 const gate=app.slice(app.indexOf("if (isRestoringSession) {"),app.indexOf("if (isRestoringSession) {")+2000);
 assert.doesNotMatch(gate,/window\.location\.reload\(\)/);
 assert.match(gate,/Retry/);
});
test("failed mandatory acknowledgment never stores optional consent first",()=>{
 const data=new Map();
 const storage={getItem:k=>data.get(k)??null,setItem(k,v){if(k===ENTRY_PRIVACY)throw Error("storage failed"); data.set(k,v);}};
 assert.throws(()=>saveEntryChoices(storage,"fixture",cookieChoice(true)));
 assert.equal(data.has(ENTRY_COOKIES),false);
});
test("consent save failure offers actual retry and account exit instead of dismissing acknowledgement",()=>{
 assert.match(consent,/Retry saving/);
 assert.match(consent,/Sign out/);
 assert.match(consent,/await onLeave\(/);
 assert.doesNotMatch(consent,/onCancel=\{e=>e\.preventDefault\(\)\}[\s\S]*onClick=\{onFinished\}/);
});
test("recovery never clears all storage or all origin caches",()=>{
 assert.doesNotMatch(recovery,/localStorage\.clear\(|sessionStorage\.clear\(|\.unregister\(/);
 assert.match(recovery,/confirm\(/);
 assert.match(recovery,/clearStartupCaches/);
});

test("a stalled session promise rejects promptly rather than resolving as a guest",async()=>{
 const {withSessionDeadline}=await import("../src/services/startupSafety.ts");
 await assert.rejects(withSessionDeadline(new Promise(()=>{}),15),/ACCOUNT_CHECK_TIMEOUT/);
 assert.equal(await withSessionDeadline(Promise.resolve("known"),150),"known");
 await assert.rejects(withSessionDeadline(Promise.reject(Error("offline")),150),/offline/);
});
test("unavailable browser storage does not throw and recovery preserves account and pending commands",async()=>{
 const {startupStorageKeys,removeStartupStorage,clearStartupCaches}=await import("../src/services/startupSafety.ts");
 const denied=()=>{throw Error("blocked storage")};
 assert.deepEqual(startupStorageKeys(denied),[]);
 assert.doesNotThrow(()=>removeStartupStorage("legacy",denied));
 assert.doesNotThrow(()=>clearStartupCaches(denied));
 const retained=["cart","dark_mode","localeats_popia_consent","localeats_cookie_preferences","pickup-create:fixture","pickup-cancel:fixture","pickup-create-pending:fixture","userProfile","cached_orders"];
 const entries=new Map([...retained,"cached_shops","localeats:public-directory:names-only:v1"].map(key=>[key,"fixture"]));
 const storage={get length(){return entries.size},key:i=>[...entries.keys()][i]??null,getItem:k=>entries.get(k)??null,removeItem:k=>entries.delete(k)};
 clearStartupCaches(()=>storage);
 assert.deepEqual([...entries.keys()],retained);
});
