import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=p=>readFileSync(p,"utf8");
test("guide decorative pulse respects reduced motion while retaining its step indicator",()=>{
 const s=read("src/components/InteractiveTour.tsx");assert.match(s,/motion-reduce:animate-none/);assert.match(s,/currentStep \+ 1/);
});
test("public sharing uses the current existing brand asset instead of generic external photo",()=>{
 const s=read("index.html");assert.doesNotMatch(s,/picsum\.photos/);assert.match(s,/property="og:image" content="https:\/\/localeatssa\.co\.za\/pwa-icon-512\.png"/);
 assert.match(s,/property="twitter:image" content="https:\/\/localeatssa\.co\.za\/pwa-icon-512\.png"/);assert.ok(readFileSync("public/pwa-icon-512.png").length>0);
});
test("optional video offers clear return and continue without autoplay",()=>{
 const s=read("src/components/CustomerCommunityIntro.tsx");assert.match(s,/Continue to LocalEats/);assert.match(s,/return here/i);assert.doesNotMatch(s,/<iframe|autoPlay/);
});
test("signup and reset share validation with field-level errors and focus",()=>{
 for(const file of ["SetupPasswordScreen","ResetPasswordScreen"]){
  const s=read("src/screens/auth/"+file+".tsx");assert.match(s,/validateNewPassword\(/);
  assert.match(s,/passwordRef\.current\?\.focus\(\)/);assert.match(s,/confirmPasswordRef\.current\?\.focus\(\)/);
  assert.match(s,/aria-invalid/);assert.match(s,/role="alert"/);assert.match(s,/noValidate/);
 }
});
test("cookie reopen and initialization share version-aware parser",()=>{
 const s=read("src/components/CookieConsentBanner.tsx");assert.equal((s.match(/parseCookieChoices\(/g)||[]).length,2);
 assert.match(s,/\?\?DEFAULT_PREFERENCES/);
});

import {validateNewPassword,NEW_PASSWORD_MIN_LENGTH} from "../src/services/newPasswordValidation.ts";
import {parseCookieChoices,cookieChoice} from "../src/services/entryConsent.ts";
test("new-password form minimum and confirmation are identical across both forms",()=>{
 assert.equal(NEW_PASSWORD_MIN_LENGTH,8);
 assert.deepEqual(validateNewPassword("",""),{password:"Enter a password.",confirmation:"Confirm your password."});
 assert.equal(validateNewPassword("1234567","1234567").password,"Use at least 8 characters.");
 assert.equal(validateNewPassword("12345678","87654321").confirmation,"Passwords do not match.");
 assert.deepEqual(validateNewPassword("12345678","12345678"),{});
});
test("cookie parser preserves valid legacy/current choices and rejects malformed or unsupported versions",()=>{
 const valid=cookieChoice(false);assert.deepEqual(parseCookieChoices(JSON.stringify(valid)),valid);
 const {version,...legacy}=valid;assert.deepEqual(parseCookieChoices(JSON.stringify(legacy)),valid);
 for(const raw of ["{",null,JSON.stringify({...valid,version:2}),JSON.stringify({...valid,version:0}),JSON.stringify({...valid,essential:false}),JSON.stringify({...valid,analytics:"false"})])assert.equal(parseCookieChoices(raw),null);
});
