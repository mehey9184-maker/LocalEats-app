import test from 'node:test';
import assert from 'node:assert/strict';
import {pickupCartIntent,pickupCartMatchesIntent} from '../src/services/pickupMapping.ts';
import {readFileSync} from 'node:fs';
const a={id:'kota',shopId:'shop-a',quantity:1,price:25,specialInstructions:'No spice'};
const b={...a,shopId:'shop-b'};
const original=pickupCartIntent([a],{lat:0,lng:0},'Example','0712345678','cash');
test('confirmed pickup clears only its own unchanged cart',()=>{
 assert.equal(pickupCartMatchesIntent([a],original),true);
 assert.equal(pickupCartMatchesIntent([b],original),false);
 assert.equal(pickupCartMatchesIntent([{...a,quantity:2}],original),false);
 assert.equal(pickupCartMatchesIntent([{...a,specialInstructions:'Extra spice'}],original),false);
 assert.equal(pickupCartMatchesIntent([a],null),false);
 assert.equal(pickupCartMatchesIntent([a],{...original,items:null}),false);
});
test('comparison reuses the exact quote grouping and tolerates cart item order',()=>{
 const extra={...a,id:'chips',quantity:2,specialInstructions:''};
 const intent=pickupCartIntent([a,extra],{lat:0,lng:0},'Example','0712345678','cash');
 assert.equal(pickupCartMatchesIntent([extra,a],intent),true);
 assert.equal(pickupCartMatchesIntent([extra,{...a,selectedCustomizations:[{}]}],intent),false);
});
test('pickup checkout does not request riders or contain legacy order writes',()=>{
 const checkout=readFileSync('src/screens/CheckoutScreen.tsx','utf8');
 const service=readFileSync('src/services/customerPickup.ts','utf8');
 assert.doesNotMatch(checkout,/rider_profiles|Delivery Unavailable|Delivery Zone|processCheckout|FirestoreService|offline_orders_queue/);
 assert.match(checkout,/return <PickupCheckoutSheet/);
 assert.match(service,/if\(!pickupOrderingEnabled\(\)\)blockPickupSubmission\(\)/);
});
test('retired legacy queues are not replayed by reconnect or manual refresh; recovery stays fenced',()=>{
 const app=readFileSync('src/App.tsx','utf8');
 assert.doesNotMatch(app,/syncOfflineOrders|processPendingCancellationsQueue|processNetworkQueue|const cancelOrder =/);
 const manual=app.slice(app.indexOf('const handleManualSync'),app.indexOf('// Connectivity monitoring consolidated'));
 assert.match(manual,/await fetchShopsData\(3, true\)/);
 assert.doesNotMatch(manual,/offline_orders_queue|sessionStorage|setCart|\.insert\(|\.upsert\(/);
 const checkout=readFileSync('src/screens/CheckoutScreen.tsx','utf8');
 assert.match(checkout,/capturePickupSession\(\)/);
 assert.match(checkout,/if\(!current\(\)\)return;\s*const shopName=shops.find/);
 assert.match(checkout,/completionRef.current=\(\)=>\{\s*if\(!current\(\)\)return;/);
 assert.match(checkout,/setCart\(latest=>!current\(\)\?latest:submittedUnits.length\?removeSubmittedUnits/);
});
