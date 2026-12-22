import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(p,'utf8');
test('Customer surfaces share a scoped, accessible LocalEats visual system',()=>{
 const css=read('src/index.css');
 assert.match(css,/--le-action:\s*#c2410c/);
 assert.match(css,/\.le-polish-card/);assert.match(css,/\.le-polish-dialog/);
 for(const p of ['components/PickupCheckoutSheet','components/CustomerCommunityIntro','components/CookieConsentBanner','components/PopiaLegalDrawer','screens/OrderRating','components/CartDrawer','screens/PickupTrackingScreen','screens/NotificationsScreen','components/CustomerActionCards','components/AppNotificationToast']){
  assert.match(read('src/'+p+'.tsx'),/le-polish/,p);
 }
 assert.match(css,/prefers-reduced-motion: reduce[\s\S]*\.le-polish/);
});
test('checkout progress is drawn from actual stages and respects reduced motion',()=>{
 const s=read('src/components/PickupCheckoutSheet.tsx'),css=read('src/index.css');
 assert.match(s,/success \? 4 : p.stage === "review" \? 3 : 2/);
 assert.match(s,/le-step-filled/);assert.match(css,/scaleX\(0\)/);assert.match(css,/scaleX\(1\)/);
});
test('primary cart action remains clear with no low-contrast gradient and controls fit touch',()=>{
 const s=read('src/components/CartDrawer.tsx');
 assert.match(s,/le-polish-primary/);assert.doesNotMatch(s,/bg-gradient-to-r from-orange-600 to-amber-500/);
 assert.match(s,/min-h-\[44px\] min-w-\[44px\]/);
});
