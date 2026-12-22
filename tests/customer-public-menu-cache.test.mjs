import {test} from 'node:test';
import assert from 'node:assert/strict';
test('public menu downloads coalesce and remain reusable across GPS changes until short TTL',async()=>{
 const {createPublicMenuCache}=await import('../src/services/publicMenuCache.ts');
 let now=0,requests=0;const cache=createPublicMenuCache(async id=>({menu_items:[{id:'item',shop_id:id,price:++requests,is_available:true,name:'Kota'}]}),()=>now);
 const first=await Promise.all(Array.from({length:12},()=>cache.read('shop-a')));
 assert.equal(requests,1);assert.equal(first[0].menu_items[0].price,1);
 now+=60000;await cache.read('shop-a');assert.equal(requests,1);
 await cache.read('shop-b');assert.equal(requests,2);
 now+=180001;await cache.read('shop-a');assert.equal(requests,3);
 cache.invalidate();await cache.read('shop-a');assert.equal(requests,4);
});
test('invalid data and unverified shop responses are never cached, refresh fails closed',async()=>{
 const {createPublicMenuCache}=await import('../src/services/publicMenuCache.ts');
 let calls=0;const cache=createPublicMenuCache(async id=>{calls++;if(calls===1)return {menu_items:[{id:'x',shop_id:'other',price:10,name:'Kota',is_available:true}]};if(calls===2)throw Error('offline');return {menu_items:[{id:'x',shop_id:id,price:11,name:'Kota',is_available:true}]}});
 await assert.rejects(cache.read('shop-a'),/invalid/);await assert.rejects(cache.read('shop-a'),/offline/);
 assert.equal((await cache.read('shop-a')).menu_items[0].price,11);assert.equal(calls,3);
});
test('catalog refresh follows browse screens, opt-in nearby alerts, and visibility; diagnostics only on Settings',async()=>{
 const {readFileSync}=await import('node:fs');const app=readFileSync(new URL('../src/App.tsx',import.meta.url),'utf8');
 assert.match(app,/const catalogScreenActive=\["home","explore","discover","store-info"\]/);
 assert.match(app,/if\(!catalogReadNeeded\)return/);
 assert.match(app,/catalogScreenActive\|\|nearbyShopAlerts/);
 assert.match(app,/useNetworkHeartbeat\(15000, currentScreen === "settings"\)/);
 assert.match(app,/shouldPollCustomerHistory\(verifiedRows,historyScreenRef\.current,lastRefreshStarted,Date\.now\(\)\)/);
});
