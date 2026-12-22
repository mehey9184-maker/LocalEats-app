import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const recovery=readFileSync("src/components/ErrorBoundary.tsx","utf8");
const cookies=readFileSync("src/components/CookieConsentBanner.tsx","utf8");
const profile=readFileSync("src/screens/auth/CompleteProfileScreen.tsx","utf8");
test("soft recovery preserves existing privacy and cookie choices, without creating consent",()=>{
 const soft=recovery.slice(recovery.indexOf("private handleSoftRecover"),recovery.indexOf("private handleDeepReset"));
 assert.match(soft,/localeats_popia_consent/);
 assert.match(soft,/localeats_cookie_preferences/);
 assert.doesNotMatch(soft,/setItem\([^)]*(acknowledged|analytics)/);
});
test("optional cookie defaults are nonessential off and saved preferences can be reopened",()=>{
 const defaults=cookies.slice(cookies.indexOf("const DEFAULT_PREFERENCES"),cookies.indexOf("export const CookieConsentBanner"));
 for(const key of ["analytics","persistence","personalization"])assert.match(defaults,new RegExp(key+": false"));
 assert.match(cookies,/localeats_open_cookie_preferences/);
});
test("profile editing no longer shows a prechecked fake agreement",()=>{
 assert.doesNotMatch(profile,/id="terms"[\s\S]{0,80}defaultChecked/);
});
test("soft recovery preserves unknown-outcome pickup commands instead of inviting duplicate submission",()=>{
 const soft=recovery.slice(recovery.indexOf("private handleSoftRecover"),recovery.indexOf("private handleDeepReset"));
 assert.match(soft,/pickup-create:/);assert.match(soft,/pickup-cancel:/);assert.doesNotMatch(soft,/sessionStorage.clear\(/);
});
