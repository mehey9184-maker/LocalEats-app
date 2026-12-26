import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read = path => readFileSync(path,'utf8');
test('checkout starts after cart and only reports completion after verified success',()=>{
 const s=read('src/components/PickupCheckoutSheet.tsx');
 assert.match(s,/success\s*\?\s*4\s*:\s*p\.stage\s*===\s*"review"\s*\?\s*3\s*:\s*2/);
 assert.match(s,/role="progressbar"/);assert.match(s,/aria-valuemax=\{4\}/);
});
test('new account welcome is coordinated after privacy and cookies and can be skipped',()=>{
 const s=read('src/components/StartupExperience.tsx');
 assert.match(s,/guidedEntry\?!entryNeeded&&entry\.privacy&&Boolean\(entry\.cookies\):privacyReady && cookieReady/);
 assert.match(s,/entryNeeded&&entryUid&&<CustomerEntryConsent/);
 const intro=read('src/components/CustomerCommunityIntro.tsx');
 assert.match(intro,/Continue to LocalEats/);assert.match(intro,/showModal\(\)/);assert.doesNotMatch(intro,/<iframe/);
});
test('cookie choices use simple descriptions with one-tap explicit acceptance',()=>{
 const s=read('src/components/CookieConsentBanner.tsx');
 assert.match(s,/Accept All/);assert.match(s,/Essential Only/);
 assert.doesNotMatch(s,/POPIA & GDPR Compliant Privacy Controls/);
 assert.match(s,/Remember your cart/);
});
