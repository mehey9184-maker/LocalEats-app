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
test('same menu revision skips repeated downloads, changed shop alone reloads',async()=>{
 const {createPublicMenuCache}=await import('../src/services/publicMenuCache.ts');
 let now=0; const reads=[];
 const cache=createPublicMenuCache(async id=>{reads.push(id);return {menu_items:[{id:'i',shop_id:id,price:reads.length,name:'Kota',is_available:true}]};},()=>now);
 await Promise.all([cache.read('a',undefined,4),cache.read('b',undefined,7)]);
 now+=10*60_000;
 await Promise.all([cache.read('a',undefined,4),cache.read('b',undefined,7)]);
 assert.deepEqual(reads,['a','b']);
 await Promise.all([cache.read('a',undefined,5),cache.read('b',undefined,7)]);
 assert.deepEqual(reads,['a','b','a']);
 cache.invalidate();
 await cache.read('a',undefined,5);
 assert.deepEqual(reads,['a','b','a','a']);
});
test('changed revision never coalesces with an older in-flight menu',async()=>{
 const {createPublicMenuCache}=await import('../src/services/publicMenuCache.ts');
 let release;let calls=0;
 const cache=createPublicMenuCache(async id=>{
  const price=++calls;
  if(price===1)await new Promise(r=>release=r);
  return {menu_items:[{id:'i',shop_id:id,price,name:'Kota',is_available:true}]};
 });
 const older=cache.read('a',undefined,1);
 const newer=await cache.read('a',undefined,2);
 release(); await older;
 assert.equal(newer.menu_items[0].price,2);
 assert.equal((await cache.read('a',undefined,2)).menu_items[0].price,2);
 assert.equal(calls,2);
});
test('invalid revision still falls back to short TTL; valid revision has 30-minute safety expiry',async()=>{
 const {createPublicMenuCache}=await import('../src/services/publicMenuCache.ts');
 let now=0,reads=0;
 const cache=createPublicMenuCache(async id=>{reads++;return {menu_items:[]};},()=>now);
 for(const revision of [undefined,-1,'garbage']){await cache.read('a',undefined,revision);now+=181000;}
 assert.equal(reads,3);
 await cache.read('a',undefined,0); now+=30*60_000; await cache.read('a',undefined,0);
 assert.equal(reads,5);
});
test('both catalog readers propagate revision, use same menu cache, and refresh changed shop only',async()=>{
 const {createPublicMenuCache}=await import('../src/services/publicMenuCache.ts');
 const {createNearbyCatalogReader}=await import('../src/services/nearbyCatalogCache.ts');
 const {createPublicBrowseCatalogReader}=await import('../src/services/publicBrowseCatalog.ts');
 let time=0, reads=[];
 const rows=Array.from({length:8},(_,i)=>({id:'s'+i,menu_revision:0,is_active:true}));
 const list=()=>Promise.resolve({shops:structuredClone(rows)});
 const menuCache=createPublicMenuCache(async id=>{reads.push(id);return {menu_items:[{id:'k',shop_id:id,name:'Kota',price:25,is_available:true}]}},()=>time);
 const browse=createPublicBrowseCatalogReader({shops:list,menu:(id,_signal,revision)=>menuCache.read(id,undefined,revision)},(shop,items)=>({...shop,menu:items}),{},()=>time);
 const nearby=createNearbyCatalogReader({shops:list,menu:(id,revision)=>menuCache.read(id,undefined,revision)},(shop,items)=>({...shop,menu:items}),()=>time);
 await browse(); assert.equal(reads.length,8);
 for(let minute=1;minute<=10;minute++){
  time+=60000;if(minute===5)rows[3].menu_revision++;
  await (minute%2===0?browse():nearby({lat:-26,lng:28}));
 }
 assert.equal(reads.length,9);
 assert.deepEqual(reads.filter(id=>id==='s3'),['s3','s3']);
 for(const row of rows.filter(row=>row.id!=='s3'))assert.equal(reads.filter(id=>id===row.id).length,1);
});
test('same bounded workload compares old TTL fallback with versioned refresh',async()=>{
 const {createPublicMenuCache}=await import('../src/services/publicMenuCache.ts');
 const run=async versioned=>{
  let now=0,downloads=0;
  const cache=createPublicMenuCache(async id=>{downloads++;return {menu_items:[]}},()=>now);
  for(let minute=0;minute<=10;minute++){
   now=minute*60000;
   await Promise.all(Array.from({length:8},(_,i)=>cache.read('s'+i,undefined,versioned?(i===3 && minute>=5?1:0):undefined)));
  }
  return downloads;
 };
 assert.equal(await run(false),32);
 assert.equal(await run(true),9);
});

test('revision-aware explicit refresh preserves verified menus but never unknown revisions',async()=>{
 const {createPublicMenuCache}=await import('../src/services/publicMenuCache.ts');
 let calls=0,now=1000;
 const cache=createPublicMenuCache(async id=>({menu_items:[{id:'meal',shop_id:id,price:++calls,is_available:true,name:'Kota'}]}),()=>now);
 const a=await cache.read('shop-a',undefined,4);
 await cache.read('shop-b');
 cache.invalidate({retainVersioned:true});
 assert.deepEqual(await cache.read('shop-a',undefined,4),a);
 assert.equal(calls,2);
 await cache.read('shop-a',undefined,5);
 await cache.read('shop-b');
 assert.equal(calls,4);
 now+=30*60_000;
 cache.invalidate({retainVersioned:true});
 await cache.read('shop-a',undefined,5);
 assert.equal(calls,5);
 cache.invalidate();
 await cache.read('shop-a',undefined,5);
 assert.equal(calls,6);
});

test('20-shop forced refresh reads directory and only changed verified menus through batched HTTP client',async()=>{
 const {createPickupApi}=await import('../src/pickup/client.ts');
 const {createNearbyCatalogReader}=await import('../src/services/nearbyCatalogCache.ts');
 const {createApprovedShopReadCache}=await import('../src/services/approvedShopReadCache.ts');
 const {createPublicMenuCache}=await import('../src/services/publicMenuCache.ts');
 let calls=0,downloads=0;const rows=Array.from({length:20},(_,i)=>({id:'s'+i,menu_revision:1,is_active:true}));
 const menu=id=>[{id:'food',shop_id:id,name:'Kota',price:24+rows.find(s=>s.id===id).menu_revision,is_available:true}];
 const api=createPickupApi('https://fixture.invalid',async()=>{throw Error('public reads must not require auth')},async url=>{
  calls++;const u=new URL(url);let body;
  if(u.pathname.endsWith('/catalog/shops'))body={success:true,shops:rows};
  else if(u.pathname.endsWith('/catalog/menus')){const ids=u.searchParams.get('ids').split(',');downloads+=ids.length;body={success:true,menus:ids.map(shop_id=>({shop_id,menu_items:menu(shop_id)}))};}
  else {downloads++;body={success:true,menu_items:menu(u.pathname.split('/').at(-2))};}
  return new Response(JSON.stringify(body),{headers:{'content-type':'application/json'}});
 },{batchCatalogMenus:true});
 const directory=createApprovedShopReadCache(()=>api.approvedShops());
 const cache=createPublicMenuCache(id=>api.menu(id));
 const reader=createNearbyCatalogReader({shops:()=>directory.read(),priorityMenu:(id,r)=>cache.read(id,id=>api.priorityMenu(id),r),menu:(id,r)=>cache.read(id,undefined,r)},(s,items)=>({...s,menu:items}));
 const point={lat:-26,lng:28};
 const refresh=()=>{directory.invalidate();cache.invalidate({retainVersioned:true});return reader(point,{force:true});};
 const initial=await reader(point);assert.equal(initial.shops.length,20);assert.equal(downloads,20);
 calls=downloads=0;await refresh();assert.equal(calls,1);assert.equal(downloads,0);
 rows[0].menu_revision=2;
 calls=downloads=0;const changed=await refresh();assert.equal(calls,2);assert.equal(downloads,1);assert.equal(changed.shops[0].menu[0].price,26);
 rows.splice(5,1);
 const revoked=await refresh();assert.equal(revoked.shops.length,19);assert(!revoked.shops.some(s=>s.id==='s5'));
});
