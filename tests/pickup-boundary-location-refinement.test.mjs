import test from "node:test";
import assert from "node:assert/strict";
import * as quality from "../src/services/pickupLocationQuality.ts";
import {isWithinPickupArea} from "../src/services/pickupMapping.ts";
const sample=(accuracy,timestamp=Date.now())=>({coords:{latitude:-26.024,longitude:27.92,accuracy},timestamp});
test("292m is accepted as a fresh measurement only within the conservative 4 km boundary",()=>{
 const loc=quality.readFreshPickupLocation(sample(292));
 assert.ok(loc);const shops=[2.5,3.707,3.709,3.8,4.1,4.5].map(distance=>({distance,menu:[{id:"test"}]}));
 const shown=quality.applyPickupLocationUncertainty(shops,loc);
 assert.deepEqual(shown.map(s=>isWithinPickupArea(s)),[true,true,false,false,false,false]);
 assert.equal(shown[3].distance,undefined);
 assert.equal(shown[5].distance,4.5);
 assert.equal(shown[0].menu,shops[0].menu);
 assert.equal(quality.readFreshPickupLocation(sample(501)),null);
 assert.equal(quality.readFreshPickupLocation(sample(292,Date.now()-120001)),null);
});
test("prefer a refined fix, clean up watch, and never publish after cancelling",async()=>{
 const {acquirePickupLocation}=await import("../src/services/pickupLocationAcquisition.ts");
 let watched,cleared=0,received=[];
 const geo={getCurrentPosition(ok){ok(sample(292))},watchPosition(ok){watched=ok;return 7},clearWatch(id){assert.equal(id,7);cleared++}};
 let cancel=acquirePickupLocation(geo,{position:p=>received.push(p.coords.accuracy),error:()=>assert.fail("unexpected error"),progress:()=>{}},{deadlineMs:50,refineMs:20});
 assert.deepEqual(received,[]); watched(sample(80));assert.deepEqual(received,[80]);assert.equal(cleared,1);
 cancel();watched(sample(40));assert.deepEqual(received,[80]);
 cancel=acquirePickupLocation(geo,{position:p=>received.push(p.coords.accuracy),error:()=>assert.fail("unexpected error"),progress:()=>{}},{deadlineMs:50,refineMs:20});
 cancel();watched(sample(60));assert.deepEqual(received,[80]);assert.equal(cleared,2);
});
test("bounded wait falls back to 292m and rejects over-500m without leaving a live watcher",async()=>{
 const {acquirePickupLocation}=await import("../src/services/pickupLocationAcquisition.ts");
 let cleared=0;
 for(const accuracy of [292,600]){
  const actual=await new Promise((resolve,reject)=>acquirePickupLocation({getCurrentPosition(ok){ok(sample(accuracy))},watchPosition(){return 9},clearWatch(){cleared++}},{position:p=>resolve(quality.readFreshPickupLocation(p)?.accuracy??null),error:reject,progress:()=>{}},{deadlineMs:35,refineMs:5}));
  assert.equal(actual,accuracy===292?292:null);
 }assert.equal(cleared,2);
});
test("a permission denial revokes even a previously usable sample",async()=>{
 const {acquirePickupLocation}=await import("../src/services/pickupLocationAcquisition.ts");
 let errorCb,cleared=0,errors=[];
 acquirePickupLocation({getCurrentPosition(ok){ok(sample(292))},watchPosition(_ok,err){errorCb=err;return 4},clearWatch(){cleared++}},{position:()=>assert.fail("denied location must not be used"),error:e=>errors.push(e.code),progress:()=>{}},{deadlineMs:40,refineMs:20});
 errorCb({code:1,message:"denied"});assert.deepEqual(errors,[1]);assert.equal(cleared,1);
});
test("a preferred 200m reading finishes without starting a watch",async()=>{
 const {acquirePickupLocation}=await import("../src/services/pickupLocationAcquisition.ts");
 let received=[];
 acquirePickupLocation({getCurrentPosition(ok){ok(sample(200))},watchPosition(){assert.fail("precise fix should finish immediately")},clearWatch(){}},{position:p=>received.push(p.coords.accuracy),error:()=>assert.fail("unexpected"),progress:()=>{}});
 assert.deepEqual(received,[200]);
});
