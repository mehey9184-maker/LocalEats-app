import test from "node:test";
import assert from "node:assert/strict";
import {evaluatePickupDistance,FLEXIBLE_PICKUP_DISTANCE_DEFAULT} from "./policy.mjs";
const base={basePickupEligible:true,pilotDistanceEligible:false,distanceKm:6,locationSource:"device",collectedAtSameShop:false,confirmedForCurrentIntent:false};
const enabled={enabled:true,maxExtendedKm:12,repeatWarningKm:10}; // Fictional fixture, not a business decision.
test("default OFF preserves the existing pilot gate",()=>{
 assert.equal(FLEXIBLE_PICKUP_DISTANCE_DEFAULT,false);
 assert.equal(evaluatePickupDistance(base).decision,"browse_only");
 assert.equal(evaluatePickupDistance({...base,pilotDistanceEligible:true}).decision,"allow");
});
test("new customer beyond 4km receives explicit confirmation; exact intent confirmation allows",()=>{
 assert.equal(evaluatePickupDistance(base,enabled).decision,"confirm_pickup");
 assert.equal(evaluatePickupDistance({...base,confirmedForCurrentIntent:true},enabled).decision,"allow");
});
test("previously collected at this shop bypasses routine confirmation, not an unusual distance warning",()=>{
 assert.equal(evaluatePickupDistance({...base,collectedAtSameShop:true},enabled).decision,"allow");
 assert.equal(evaluatePickupDistance({...base,collectedAtSameShop:true,distanceKm:11},enabled).decision,"confirm_pickup");
});
test("manual area is approximate and requires explicit pickup intent",()=>{
 assert.equal(evaluatePickupDistance({...base,pilotDistanceEligible:false,locationSource:"selected_area",distanceKm:3,collectedAtSameShop:true},enabled).decision,"confirm_pickup");
});
test("unknown location, invalid threshold and excessive distance do not authorize a pickup",()=>{
 for(const x of [{...base,locationSource:"unknown"},{...base,distanceKm:NaN},{...base,distanceKm:-1},{...base,distanceKm:13}]){
  assert.equal(evaluatePickupDistance(x,enabled).decision,"browse_only");
 }
 assert.equal(evaluatePickupDistance(base,{enabled:true}).decision,"browse_only");
});
test("neither repeat status nor distance confirmation bypasses shop/account/order availability",()=>{
 assert.equal(evaluatePickupDistance({...base,basePickupEligible:false,pilotDistanceEligible:true,collectedAtSameShop:true,confirmedForCurrentIntent:true},enabled).decision,"blocked");
});
test("returning customer at a different shop is not automatically trusted",()=>{
 assert.equal(evaluatePickupDistance({...base,collectedAtSameShop:false},enabled).decision,"confirm_pickup");
});
