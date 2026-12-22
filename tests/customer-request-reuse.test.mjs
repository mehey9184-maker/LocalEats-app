import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createApprovedShopReadCache} from '../src/services/approvedShopReadCache.ts';
test('location-free and GPS discovery share one approved public shop read',async()=>{
 let reads=0, time=100;
 const read=createApprovedShopReadCache(async()=>{reads++;return {shops:[{id:'demo',is_active:true}]};},()=>time);
 const [a,b]=await Promise.all([read.read(),read.read()]);
 assert.equal(reads,1);a.shops[0].id='mutated';assert.equal(b.shops[0].id,'demo');
 time+=1000; assert.equal((await read.read()).shops[0].id,'demo');assert.equal(reads,1);
 time+=15000;await read.read();assert.equal(reads,2);
 read.invalidate();await read.read();assert.equal(reads,3);
});
test('expired or failed data is not replayed',async()=>{
 let time=0,fail=false;
 const cache=createApprovedShopReadCache(async()=>{if(fail)throw Error('offline');return {shops:[]};},()=>time);
 await cache.read();time=16000;fail=true;await assert.rejects(cache.read(),/offline/);
});
test('both catalog readers use the common approved listing cache',()=>{
 const s=readFileSync(new URL('../src/services/customerPickup.ts',import.meta.url),'utf8');
 assert.match(s,/shops:\s*\(\)\s*=>\s*approvedShopReads\.read\(\)/);
 assert.match(s,/const listing\s*=\s*await approvedShopReads\.read\(\)/);
});
test('secondary screens use existing deferred loading boundary',()=>{
 const s=readFileSync(new URL('../src/App.tsx',import.meta.url),'utf8');
 for(const component of ['NotificationsScreen','OrderRating','SettingsScreen','ContactScreen','OrderHistoryScreen']){
  assert.match(s,new RegExp('const '+component+' = lazy'));
 }
});
