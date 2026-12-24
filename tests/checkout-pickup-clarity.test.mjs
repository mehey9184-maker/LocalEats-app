import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
test('pickup estimates never promise an unverified bulk discount, ETA or offline submission',()=>{
 const checkout=readFileSync('src/screens/CheckoutScreen.tsx','utf8');
 const sheet=readFileSync("src/components/PickupCheckoutSheet.tsx","utf8");
 assert.doesNotMatch(checkout,/0\.85|deliveryType|Delivery Zone/);
 assert.doesNotMatch(checkout,/Your order will be queued locally|your order will be queued locally|Ready ~20m/);
 assert.match(sheet,/Offline\. Cart saved\. Reconnect to order/);
 assert.match(checkout,/quotedPickup\?\.total \?\? estimatedTotalAmount/);
});
