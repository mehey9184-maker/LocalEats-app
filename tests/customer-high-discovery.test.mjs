import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const app=readFileSync('src/App.tsx','utf8');
const locationBlock=app.slice(app.indexOf('const requestLocation ='),app.indexOf('  useEffect(() => {',app.indexOf('const requestLocation =')));
const sheet=app.slice(app.lastIndexOf('{/* Bottom Sheet */}'));
test('F5-H01 location acquisition uses freshness and accuracy checks, not cached approximation',()=>{
 assert.doesNotMatch(locationBlock,/maximumAge:\s*300000/);
 assert.match(locationBlock,/readFreshPickupLocation\(position\)/);
 assert.match(app,/pickupLocationExpiryDelay\(userLocation\)/);
 assert.match(app,/applyPickupLocationUncertainty\(shops,userLocation\)/);
});
test('F7-H01 selected map shop has only genuine rating labels',()=>{
 assert.doesNotMatch(sheet,/120\+ reviews/);
 assert.match(sheet,/shopRatingLabel\(activeShop\)/);
});
test('F7-H02 selected map shop offers native direct menu navigation',()=>{
 assert.match(sheet,/<button\s+type="button"\s+onClick=\{\(\)=>onStoreInfo\(activeShop\.id\)\}/);
 assert.match(sheet,/View menu/);
});

test('location quality rejects expired, future, missing, out-of-range and imprecise samples',async()=>{
 const {readFreshPickupLocation,pickupLocationExpiryDelay,PICKUP_LOCATION_MAX_AGE_MS}=await import('../src/services/pickupLocationQuality.ts');
 const now=1_000_000;
 const base={coords:{latitude:-26.01,longitude:28.18,accuracy:20},timestamp:now};
 const fresh=readFreshPickupLocation(base,now);
 assert.deepEqual(fresh,{lat:-26.01,lng:28.18,accuracy:20,observedAt:now});
 assert.equal(pickupLocationExpiryDelay(fresh,now+PICKUP_LOCATION_MAX_AGE_MS),0);
 for(const position of [
  {...base,timestamp:now-PICKUP_LOCATION_MAX_AGE_MS},
  {...base,timestamp:now+1},
  {...base,timestamp:undefined},
  {...base,coords:{...base.coords,accuracy:500}},
  {...base,coords:{...base.coords,accuracy:undefined}},
  {...base,coords:{...base.coords,accuracy:-1}},
  {...base,coords:{...base.coords,latitude:120}},
 ]) assert.equal(readFreshPickupLocation(position,now),null);
});
test('uncertainty spanning 4 km hides pickup claim without changing measured distances, menu or strict radius',async()=>{
 const {applyPickupLocationUncertainty}=await import('../src/services/pickupLocationQuality.ts');
 const {isWithinPickupArea,isOutsidePickupArea}=await import('../src/services/pickupMapping.ts');
 const loc={lat:-26.01,lng:28.18,accuracy:20,observedAt:1_000_000};
 const shops=[3.95,3.99,4,4.01,4.05].map(distance=>({distance,menu:[{id:'meal'}]}));
 const shown=applyPickupLocationUncertainty(shops,loc);
 assert.deepEqual(shown.map(s=>s.distance),[3.95,undefined,undefined,undefined,4.05]);
 assert.equal(shown[2].menu,shops[2].menu);
 assert.equal(shops[2].distance,4);
 assert.equal(isWithinPickupArea(shown[0]),true);
 assert.equal(isWithinPickupArea(shown[2]),false);
 assert.equal(isOutsidePickupArea(shown[2]),false);
 assert.equal(isOutsidePickupArea(shown[4]),true);
});
