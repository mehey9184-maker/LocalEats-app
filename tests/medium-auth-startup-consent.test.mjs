import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const src=p=>readFileSync("src/"+p,"utf8");
const app=src("App.tsx"), login=src("screens/auth/LoginScreen.tsx");
test("startup deduplicates initial account work and ignores stale restored identity",()=>{
 assert.match(app,/runInitialAccountWork\(/);
 assert.match(app,/if \(!active \|\| \(session\?\.user\?\.id \? auth\.currentUser\?\.uid !== session\.user\.id : auth\.currentUser\)\)/);
});
test("intro and guide qualify pickup availability, one active-order predicate",()=>{
 for(const file of ["screens/SplashScreen.tsx","components/OnboardingTour.tsx","components/InteractiveTour.tsx","components/CustomerCommunityIntro.tsx","components/CustomerPromise.tsx"]) assert.match(src(file),/when (pickup )?ordering is available|when ordering opens/i);
 assert.match(app,/hasActivePickup\(orders\)/);
});
test("guide re-resolves target and measures actual guide card",()=>{
 const s=src("components/InteractiveTour.tsx");
 assert.match(s,/ResizeObserver/);assert.match(s,/MutationObserver/);
 assert.doesNotMatch(s,/const cardHeight = 220/);
});
test("signup explains optional verification without implying login blocked",()=>{
 assert.doesNotMatch(src("screens/auth/SetupPasswordScreen.tsx"),/before you can sign in/);
});
test("checkout intent is cancelled on explicit navigation away and login Google is single-flight",()=>{
 assert.match(app,/onBack=\{\(\) => \{signupDraft\.current=undefined;checkoutReturn\.current\.complete\(\)/);
 assert.match(login,/googleFlight\.current/);assert.match(login,/disabled=\{loading\|\|googleBusy\}/);
});
test("phone format does not silently truncate excess digits",()=>{
 assert.doesNotMatch(src("utils.ts"),/if \(cleaned\.length > 11\) cleaned = cleaned\.substring\(0, 11\)/);
});
test("new signup acknowledgment tracks interruption, optional choices remain device-scoped, Settings save errors visible",()=>{
 const consent=src("services/entryConsent.ts");
 assert.match(consent,/localeats_entry_pending/);assert.match(consent,/ENTRY_NOTICE_VERSION/);
 for(const file of ["components/CookieConsentBanner.tsx","components/PopiaLegalDrawer.tsx"])assert.match(src(file),/role="alert"/);
});

import {entryPending,hasActivePickup,saveEntryChoices,cookieChoice,readEntryChoices} from "../src/services/entryConsent.ts";
test("an interrupted new-account acknowledgment stays pending after freshness window; device choice remains optional",()=>{
 const records=new Map();const storage={getItem:key=>records.get(key)??null,setItem:(key,value)=>records.set(key,value)};
 assert.equal(entryPending(storage,"a",true),true);
 assert.equal(entryPending(storage,"a",false),true);
 assert.equal(entryPending(storage,"b",false),false);
 saveEntryChoices(storage,"a",cookieChoice(false));
 assert.equal(entryPending(storage,"a",false),false);
 assert.equal(readEntryChoices(storage,"b",true).privacy,false);
 assert.equal(readEntryChoices(storage,"a",true).cookies.persistence,false);
});
test("collected orders do not block consent and community welcome, unknown is conservative",()=>{
 for(const status of ["collected","completed","cancelled","delivered"])assert.equal(hasActivePickup([{status}]),false);
 for(const status of ["pending","accepted","ready",undefined])assert.equal(hasActivePickup([{status}]),true);
});
test("welcome hero offline asset is local, compact and credited",()=>{
 const photo=src("components/LocalKotaHeroPhoto.tsx");
 assert.match(photo,/LOCAL_KOTA_PHOTO_URL = "\/welcome-kota-v1.webp"/);
 assert.match(photo,/Palesalepheana/);
 const file=readFileSync("public/welcome-kota-v1.webp");
 assert.equal(file.subarray(0,4).toString(),"RIFF");
 assert.ok(file.length<100000);
 assert.match(readFileSync("public/welcome-kota-v1.LICENSE.txt","utf8"),/Attribution-ShareAlike 4.0/);
});
