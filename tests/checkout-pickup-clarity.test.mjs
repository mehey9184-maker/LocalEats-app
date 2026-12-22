import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
test('pickup estimates never promise an unverified bulk discount, ETA or offline submission',()=>{
 const checkout=readFileSync('src/screens/CheckoutScreen.tsx','utf8');
 assert.match(checkout,/deliveryType === "delivery" && item.quantity > 5 \? itemTotal \* 0.85 : itemTotal/);
 assert.doesNotMatch(checkout,/Your order will be queued locally|your order will be queued locally|Ready ~20m/);
 assert.match(checkout,/Reconnect before placing your pickup order/);
 assert.match(checkout,/quotedPickup\?\.total \?\? estimatedTotalAmount/);
});
