import test from "node:test";
import assert from "node:assert/strict";
import {shouldRefreshPickupLocation} from "../src/services/pickupLocationRefresh.ts";
import {readFreshPickupLocation,pickupLocationExpiryDelay} from "../src/services/pickupLocationQuality.ts";
import {acquirePickupLocation} from "../src/services/pickupLocationAcquisition.ts";

const now=1_000_000, base={allowed:true,visible:true,online:true,inFlight:false,location:null,lastAttempt:null,failures:0,now};
const check=overrides=>shouldRefreshPickupLocation({...base,...overrides});
test("permission and visibility gate automatic acquisition; never retry denied, offline, hidden or duplicate work",()=>{
 assert.equal(check({}),true);
 for(const override of [{allowed:false},{visible:false},{online:false},{inFlight:true},{failures:2},{lastAttempt:now-1000}])assert.equal(check(override),false);
 assert.equal(check({lastAttempt:now-30000,failures:1}),true);
});
test("refresh before expiry, retain the genuine two-minute age/accuracy safeguard",()=>{
 const loc=age=>({lat:-26,lng:28,accuracy:100,observedAt:now-age});
 assert.equal(check({location:loc(89_999)}),false);
 assert.equal(check({location:loc(90_000)}),true);
 assert.equal(pickupLocationExpiryDelay(loc(120_000),now),0);
 assert.equal(readFreshPickupLocation({timestamp:now-120_000,coords:{latitude:-26,longitude:28,accuracy:100}},now),null);
});
test("use a recent device-provided fix only on initial acquisition; refinements and renewal request fresh GPS",()=>{
 const options=[],position={timestamp:Date.now(),coords:{latitude:-26,longitude:28,accuracy:75}};
 const geo={getCurrentPosition(ok,_err,opts){options.push(opts);ok(position)},watchPosition(){throw Error("unexpected")},clearWatch(){}};
 const callbacks={position:p=>assert.equal(p,position),error:()=>assert.fail("unexpected"),progress:()=>{}};
 acquirePickupLocation(geo,callbacks,undefined,{allowRecentFix:true});
 acquirePickupLocation(geo,callbacks);
 assert.equal(options[0].maximumAge,15000);assert.equal(options[1].maximumAge,0);
 assert.ok(options.every(o=>o.enableHighAccuracy));
});
