import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {persistCustomerPreference} from "../src/services/customerDefaults.ts";
const app=readFileSync("src/App.tsx","utf8"),profile=app.slice(app.indexOf("function ProfileScreen"),app.indexOf("function ProfileScreen")+26000);
const map=readFileSync("src/components/MapComponents.tsx","utf8");
const settings=readFileSync("src/screens/SettingsScreen.tsx","utf8");
const guide=readFileSync("src/components/AppHelp.tsx","utf8");
test("optional profile address label and read-only city are associated and pickup wording is truthful",()=>{
 assert.match(profile,/htmlFor="profile-address-search"/);
 assert.match(profile,/inputId="profile-address-search"/);
 assert.match(profile,/htmlFor="profile-city"/);
 assert.match(profile,/id="profile-city"/);
 assert.match(profile,/Optional saved address/);
 assert.doesNotMatch(profile,/Delivery Address & Pin|Optional delivery details/);
 assert.match(map,/id=\{inputId\}/);
});
test("unchanged profile does not present an enabled save button",()=>{
 assert.match(profile,/disabled=\{isSaving\|\|!isDirty\}/);
 assert.match(profile,/No unsaved changes/);
});
test("preference persistence distinguishes success, explicit removal and actual storage failure",()=>{
 const data=new Map(),storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
 assert.equal(persistCustomerPreference("theme",true,()=>storage),true);
 assert.equal(data.get("theme"),"true");
 assert.equal(persistCustomerPreference("theme",null,()=>storage),true);
 assert.equal(data.has("theme"),false);
 assert.equal(persistCustomerPreference("data",true,()=>{throw Error("blocked")}),false);
 assert.equal(persistCustomerPreference("data",true,()=>({...storage,setItem:()=>{}})),false);
});
test("settings long names can wrap within the card without shrinking the disclosure target",()=>{
 assert.match(settings,/min-w-0 flex-1 items-center gap-3\.5/);
 assert.match(settings,/break-words \[overflow-wrap:anywhere\]/);
 assert.match(settings,/w-5 h-5 shrink-0 text-slate-400/);
});
test("muted preview is explicitly disabled and decorative bouncing respects reduced motion",()=>{
 assert.match(guide,/disabled=\{soundsMuted\}/);
 assert.match(guide,/aria-pressed=\{soundsMuted\}/);
 assert.match(guide,/Unmute to preview/);
 assert.match(guide,/motion-safe:group-hover:animate-bounce/);
 assert.match(guide,/motion-safe:animate-bounce/);
 assert.doesNotMatch(guide,/[ "](?:group-hover:)?animate-bounce[ "]/);
});
