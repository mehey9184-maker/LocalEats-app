import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const app=readFileSync("src/App.tsx","utf8");
const login=readFileSync("src/screens/auth/LoginScreen.tsx","utf8");
const adapter=readFileSync("src/lib/supabase.ts","utf8");
const reset=readFileSync("src/screens/auth/ResetPasswordScreen.tsx","utf8");

test("provider failure categories survive the sign-in adapter instead of collapsing to credentials",()=>{
 assert.match(adapter,/auth\/network-request-failed/);
 assert.match(adapter,/auth\/too-many-requests/);
 assert.match(login,/AUTH_NETWORK/);
 assert.match(login,/AUTH_RATE_LIMITED/);
});

test("password update cannot report success if no provider account is present",()=>{
 assert.match(adapter,/if\s*\(!auth\.currentUser\s*\|\|\s*!password\)/);
 assert.match(reset,/signOutError/);
});

test("normal sign-in never replaces saved profile or sends a profile update",()=>{
 assert.doesNotMatch(login,/upsertProfileWithRPC/);
 assert.doesNotMatch(login,/localStorage\.setItem\("userProfile"/);
 assert.doesNotMatch(login,/setUserProfile\??\.?\(/);
});

test("cart restoration and writes use affirmative recovery permission and do not clear transaction state",()=>{
 assert.match(app,/readRememberedCart\(/);
 assert.match(app,/persistRememberedCart\(/);
 assert.match(app,/ENTRY_CHANGED/);
});

test("private profile editors are account-matched and keyed to the account",()=>{
 assert.match(app,/<CompleteProfileScreen\s+key=\{session\?\.user\?\.id\}/);
 assert.match(app,/<ProfileScreen\s+key=\{session\?\.user\?\.id\}/);
 assert.match(app,/<CompleteProfileScreen[\s\S]{0,250}userProfile=\{visibleCustomerProfile\}/);
 assert.match(app,/<ProfileScreen[\s\S]{0,500}userProfile=\{visibleCustomerProfile\}/);
});

test("profile reads merge explicit server clears rather than truthy cached defaults",()=>{
 assert.match(app,/mergeHostedProfile\(/);
 assert.doesNotMatch(app,/phone: data\.phone \|\| prev\.phone/);
 assert.doesNotMatch(app,/latitude: data\.current_latitude \|\| data\.latitude/);
});

import {readRememberedCart,persistRememberedCart,saveEntryChoices,cookieChoice} from "../src/services/entryConsent.ts";
import {mergeHostedProfile} from "../src/services/customerProfileHydration.ts";
test("basket recovery remains disabled until explicit preference, revocation clears only basket",()=>{
 const map=new Map([["cart",'[{"id":"old"}]'],["pickup_recovery","fixture-order"]]);
 const storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
 const basket=[{id:"new"}];
 assert.deepEqual(readRememberedCart(storage),[]);
 persistRememberedCart(storage,basket);assert.equal(map.has("cart"),false);
 saveEntryChoices(storage,"fixture",cookieChoice(true));
 persistRememberedCart(storage,basket);assert.deepEqual(readRememberedCart(storage),basket);
 saveEntryChoices(storage,"fixture",cookieChoice(false));
 persistRememberedCart(storage,basket);assert.equal(map.has("cart"),false);
 assert.equal(map.get("pickup_recovery"),"fixture-order");assert.equal(basket.length,1);
});
test("server null/empty fields clear cached profile fields, zero coordinates are not lost",()=>{
 const before={id:"fixture-a",fullName:"Fixture",email:"a@example.test",phone:"+27712345678",city:"Fixture City",address:"Fixture Address",country:"South Africa",role:"user",photoURL:"fixture-photo",latitude:4,longitude:5};
 const after=mergeHostedProfile(before,"fixture-a",{phone:null,address:"",photo_url:null,latitude:null,longitude:0});
 assert.equal(after.phone,"");assert.equal(after.address,"");assert.equal(after.photoURL,"");
 assert.equal(after.latitude,undefined);assert.equal(after.longitude,0);assert.equal(after.city,"Fixture City");
 const switched=mergeHostedProfile(before,"fixture-b",{fullName:"Other Fixture"});
 assert.equal(switched.id,"fixture-b");assert.equal(switched.phone,"");assert.equal(switched.address,"");assert.equal(switched.photoURL,"");assert.equal(switched.latitude,undefined);
});
