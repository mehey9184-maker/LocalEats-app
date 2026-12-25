import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const app=readFileSync('src/App.tsx','utf8'), map=readFileSync('src/components/MapComponents.tsx','utf8');
const home=app.slice(app.indexOf('function HomeScreen'),app.indexOf('function QRScannerModal'));
const sheet=app.slice(app.lastIndexOf('{/* Bottom Sheet */}'));
const discover=readFileSync('src/screens/DiscoverMealsScreen.tsx','utf8');
test('F4-L01 shop suggestions retain stable IDs and location context',()=>{
 assert.doesNotMatch(home,/shops\.find\(s => s\.name === name\)/);
 assert.match(home,/key=\{`store-\$\{shop\.id\}`\}/);
 assert.match(home,/shop\.address/);
});
test('F5-L01 geolocation failure distinguishes unavailable, timeout and denied',()=>{
 assert.match(app,/pickupLocationFailure\(error\.code\)/);
});
test('F6-L01 pagination announces position and returns focus to result heading',()=>{
 assert.match(discover,/resultsHeadingRef/);
 assert.match(discover,/aria-live="polite"[^>]*>\{visiblePage\*PAGE_SIZE/);
 assert.match(discover,/changePage/);
});
test('F7-L01 map uses instant viewport adjustment when reduced motion requested',()=>{
 assert.match(map,/useReducedMotion/);
 assert.match(map,/moveCustomerMap\(map,/);
 assert.match(map,/motion-safe:animate-spin/);
});
test('F7-L02 customer marker states it is a pickup location',()=>{
 assert.doesNotMatch(map,/Verified customer delivery spot/);
 assert.match(map,/Device location for pickup/);
});
test('F7-L03 selected shop sheet accessible dismissal and favourite state',()=>{
 assert.match(sheet,/aria-label="Close selected shop"/);
 assert.match(sheet,/aria-pressed=\{favorites.includes\(activeShop.id\)\}/);
 assert.match(sheet,/aria-label=\{`\$\{favorites.includes\(activeShop.id\)/);
 assert.match(sheet,/onKeyDown=/);
});
test('geolocation error semantics never conflate unavailable and timeout',async()=>{
 const {pickupLocationFailure}=await import('../src/services/pickupLocationFailure.ts');
 assert.match(pickupLocationFailure(1).issue,/access denied/);
 assert.match(pickupLocationFailure(3).issue,/timed out/);
 assert.match(pickupLocationFailure(2).issue,/unavailable/);
 assert.match(pickupLocationFailure(undefined).issue,/unavailable/);
});
test('map motion preserves both exact focus and zoom; reduced mode never flies',async()=>{
 const {moveCustomerMap}=await import('../src/services/customerMapMotion.ts');
 const calls=[],map={stop:()=>calls.push(['stop']),setView:(...args)=>calls.push(['setView',...args]),flyTo:(...args)=>calls.push(['flyTo',...args])};
 const point={lat:-26.01,lng:28.18};
 moveCustomerMap(map,point,16,0.8,true);
 assert.deepEqual(calls,[['stop'],['setView',point,16,{animate:false}]]);
 calls.length=0;
 moveCustomerMap(map,point,16,0.8,false);
 assert.deepEqual(calls,[['flyTo',point,16,{animate:true,duration:0.8}]]);
});
