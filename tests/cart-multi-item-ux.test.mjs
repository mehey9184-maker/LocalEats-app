import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
const sheet=readFileSync('src/components/BottomSheet.tsx','utf8'),cart=readFileSync('src/components/CartDrawer.tsx','utf8'),checkout=readFileSync('src/screens/CheckoutScreen.tsx','utf8');
test('basket is a bounded flex sheet with one independently scrollable item list and an accessible separate checkout footer',()=>{
 assert.match(cart,/contentLayout="split"/);assert.match(cart,/maxHeight="max-h-\[88dvh\]"/);
 assert.match(sheet,/contentLayout === "split"[\s\S]{0,120}min-h-0[\s\S]{0,80}overflow-hidden/);
 assert.match(cart,/flex-1 min-h-0 overflow-y-auto overscroll-contain/);
 assert.match(cart,/shrink-0 pb-\[calc\(1rem\+env\(safe-area-inset-bottom,0px\)\)\]/);
});
test('checkout has one confirmation action and no floating duplicate or overlapping footer',()=>{
 const pickupSheet=readFileSync('src/components/PickupCheckoutSheet.tsx','utf8');
 assert.equal((checkout.match(/onPlace=\{\(\)=>void submitReviewedPickup\(false\)\}/g)||[]).length,1);
 assert.doesNotMatch(checkout,/STICKY FLOATING MOBILE BOTTOM CHECKOUT CTA BAR|sticky bottom-0 z-30|isCheckoutScrollCollapsed/);
 assert.match(pickupSheet,/disabled=\{p.busy\|\|!p.online\|\|\(!!p.quote&&!p.canSubmit\)\}/);
 assert.match(pickupSheet,/p.quote.lines.map/);
});
