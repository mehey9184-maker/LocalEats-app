import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {build} from "esbuild";
const app=readFileSync("src/App.tsx","utf8");
const map=readFileSync("src/components/MapComponents.tsx","utf8");
const contact=readFileSync("src/screens/ContactScreen.tsx","utf8");
const guide=readFileSync("src/components/AppHelp.tsx","utf8");
const settings=readFileSync("src/screens/SettingsScreen.tsx","utf8");
const source=app.slice(app.indexOf("function ProfileScreen"),app.indexOf("function ProfileScreen")+26000);
const b=await build({entryPoints:["src/services/customerProfileApi.ts"],bundle:true,write:false,format:"esm",platform:"node",logLevel:"silent"});
const {hostedProfileRequest}=await import("data:text/javascript;base64,"+Buffer.from(b.outputFiles[0].contents).toString("base64"));
test("profile token and network deadlines are bounded; expired token wait cannot dispatch a write",async()=>{
 let calls=0;
 const transport=async()=>{calls++;return new Promise(()=>{});};
 const identity={uid:"fixture",getIdToken:()=>new Promise(()=>{})};
 await assert.rejects(hostedProfileRequest("https://api.example.test",identity,"POST",{fullName:"Synthetic"},transport,true,10),e=>e.code==="PROFILE_API_TIMEOUT");
 assert.equal(calls,0);
});
test("profile form uses targeted draft hydration and accessible invalid field focus",()=>{
 assert.match(source,/mergeProfileDraft/);
 assert.match(source,/fullNameRef\.current\?\.focus\(/);
 assert.match(source,/phoneRef\.current\?\.focus\(/);
 assert.match(source,/aria-invalid=\{!!formErrors\.fullName\}/);
 assert.match(source,/aria-invalid=\{!!formErrors\.phone\}/);
});
test("no duplicate profile snapshot or old developer theme override",()=>{
 assert.doesNotMatch(app,/const \{ error \} = await upsertProfileWithRPC\(\{\s*user_id: session\.user\.id,\s*fullName: userProfile\.fullName/);
 assert.doesNotMatch(app,/localStorage\.getItem\("dev_forced_theme"\)/);
});
test("address picker does not claim invented map precision or query while typing",()=>{
 assert.doesNotMatch(map,/accuracyDetails\.pct|Manual Rooftop Pin|Geocoordinate Precision/);
 assert.match(map,/onClick=\{\(\)=>void handleSearch\(query\)\}/);
 assert.match(map,/searchError/);
});
test("contact validates actual reply address and labels each input",()=>{
 assert.doesNotMatch(contact,/anonymous@localeats\.co\.za/);
 assert.match(contact,/htmlFor="support-email"/);
 assert.match(contact,/htmlFor="support-message-body"/);
 assert.match(contact,/aria-invalid=\{!!errors\.email\}/);
 assert.match(contact,/SUPPORT_MESSAGE_MAX/);
});
test("guide uses an accessible modal and keyboard focus return; device alert management honest",()=>{
 assert.match(guide,/role="dialog"/);
 assert.match(guide,/aria-modal="true"/);
 assert.match(guide,/event\.key === "Escape"/);
 assert.match(settings,/block LocalEats alerts in your browser settings/i);
 assert.match(settings,/Opt-out requested · checking confirmation/);
 assert.match(settings,/offConfirmed\?"Pickup alerts off on this device"/);
 assert.match(settings,/Automatic registration is stopped here/);
});
test("dirty field merge retains current user edits and applies unrelated authoritative updates",async()=>{
 const {mergeProfileDraft}=await import("../src/services/profileDraft.ts");
 const previous={fullName:"Old",phone:"0710000000",address:"Old address",latitude:1,longitude:2};
 const draft={...previous,fullName:"Typed name",latitude:3};
 const next={...previous,fullName:"Server name",phone:"0720000000",address:"Server address",latitude:4,longitude:5};
 assert.deepEqual(mergeProfileDraft(draft,previous,next),{...draft,phone:next.phone});
 assert.deepEqual(mergeProfileDraft(previous,previous,next),next);
});
test("explicit address lookup cancellation, verified metres and malformed accuracy",async()=>{
 const {createAddressLookupController,addressAccuracyLabel,boundedAddressJson}=await import("../src/services/addressLookup.ts");
 const queue=createAddressLookupController(),first=queue.start(),second=queue.start();
 assert.equal(first.current(),false);assert.equal(first.signal.aborted,true);assert.equal(second.current(),true);
 assert.equal(addressAccuracyLabel(27,false),"GPS ±27 m");
 assert.equal(addressAccuracyLabel(3,true),"Selected map pin");
 assert.equal(addressAccuracyLabel(NaN,false),"Selected location · accuracy unknown");
 await assert.rejects(boundedAddressJson("https://example.test",second.signal,()=>new Promise(()=>{}),10),/timed out/);
});
test("contact email/length validation keeps user-provided data and never invents an address",async()=>{
 const {validateSupportDraft,SUPPORT_MESSAGE_MAX}=await import("../src/services/supportDraft.ts");
 assert.ok(validateSupportDraft({email:"",subject:"",message:"Hello"}).email);
 assert.ok(validateSupportDraft({email:"guest@example.test",subject:"",message:"x".repeat(SUPPORT_MESSAGE_MAX+1)}).message);
 assert.deepEqual(validateSupportDraft({email:"guest@example.test",subject:"Question",message:"Synthetic"}),{});
});
