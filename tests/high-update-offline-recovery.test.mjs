import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {build} from 'esbuild';
import {createRequire} from 'node:module';
import {createApprovedShopReadCache} from '../src/services/approvedShopReadCache.ts';
import * as updater from '../src/services/appUpdateVerify.ts';
const origin='https://customer.example';
const bundle=await build({entryPoints:['src/utils.ts'],write:false,bundle:true,platform:'node',format:'cjs',packages:'external'});
const utility={exports:{}};
new Function('require','module','exports',bundle.outputFiles[0].text)(createRequire(import.meta.url),utility,utility.exports);

test('F18-H01: ordinary cleanup preserves active/previous static and unrelated caches and IndexedDB', async()=>{
 const oldWindow=globalThis.window,oldCaches=globalThis.caches;
 const deleted=[],dbDeleted=[];
 globalThis.window={caches:{},indexedDB:{databases:async()=>[{name:'leaflet-primary'},{name:'supabase-user-session'}],deleteDatabase:n=>dbDeleted.push(n)}};
 globalThis.caches={keys:async()=>['workbox-precache-v2','localeats-release-4.3.1','localeats-release-4.3.0','unrelated-app','localeats-api-old'],delete:async n=>{deleted.push(n);return true;}};
 try{await utility.exports.cleanCacheStorage();assert.deepEqual(deleted,['localeats-api-old']);assert.deepEqual(dbDeleted,[]);}
 finally{globalThis.window=oldWindow;globalThis.caches=oldCaches;}
});
test('F19-H01: entering offline initializes recovery via the same catalog state path, without an offline event',()=>{
 const app=readFileSync('src/App.tsx','utf8');
 const effect=app.slice(app.indexOf('// Public listing is GET-only.'),app.indexOf('// Public listing is GET-only.')+750);
 assert.match(effect,/navigator\.onLine===false[\s\S]*?fetchShopsData\(\)/);
 assert.match(app,/if\(typeof navigator!=="undefined" && navigator\.onLine===false\)\{[\s\S]*?setLoadingShops\(false\)[\s\S]*?setFetchError\(/);
});
test('F19-H02: stalled shared directory read times out, aborts, clears pending and permits a new read',async()=>{
 let calls=0,firstSignal;
 const cache=createApprovedShopReadCache(signal=>{calls++;if(calls===1){firstSignal=signal;return new Promise(()=>{});}return Promise.resolve({shops:[{id:'synthetic'}]});},Date.now,15);
 let timer;const hang=new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('test deadline guard')),200);});
 try{await assert.rejects(Promise.race([cache.read(),hang]),/directory.*too long/i);assert.equal(firstSignal.aborted,true);assert.deepEqual(await cache.read(),{shops:[{id:'synthetic'}]});assert.equal(calls,2);}
 finally{clearTimeout(timer);}
});
test('F18-H02: missing immutable static asset repairs once and re-verifies before ready',async()=>{
 const manifest=['index.html','assets/app-abcdefgh.js'];const cache=new Map([['index.html',new Response('<html></html>',{headers:{'content-type':'text/html'}})]]);const restored=[];
 assert.equal(typeof updater.verifyAndRepairPrecachedAssets,'function');
 await updater.verifyAndRepairPrecachedAssets(manifest,origin,async url=>cache.get(url),()=>{},async(url,response)=>{restored.push(url);cache.set(url,response);},async(request)=>{
  assert.equal(request.credentials,'omit');assert.equal(request.redirect,'error');assert.equal(request.cache,'no-store');
  return new Response('/* fixture */',{headers:{'content-type':'application/javascript'}});
 });
 assert.deepEqual(restored,['assets/app-abcdefgh.js']);
});
test('F18-H02: missing HTML cannot be silently substituted with another release',async()=>{
 let networkRequests=0,restores=0;
 await assert.rejects(updater.verifyAndRepairPrecachedAssets(['index.html','assets/app-abcdefgh.js'],origin,async()=>undefined,()=>{},async()=>{restores++;},async()=>{networkRequests++;return new Response('unexpected');}),/missing/);
 assert.equal(networkRequests,0);assert.equal(restores,0);
});
test('F18-H02: invalid static response, offline or stalled repair never verifies',async()=>{
 const html=()=>new Response('<html></html>',{headers:{'content-type':'text/html'}});
 const manifest=['index.html','assets/app-abcdefgh.js'];
 for(const network of [async()=>html(),async()=>{throw Error('offline');},async()=>new Promise(()=>{})]){
  let restores=0;const progress=[];
  await assert.rejects(updater.verifyAndRepairPrecachedAssets(manifest,origin,async url=>url==='index.html'?html():undefined,p=>progress.push(p),async()=>{restores++;},network,15));
  assert.equal(restores,0);
  assert.equal(progress.at(-1).checked,1);
 }
});
test('F19-H02: real public API request carries abort signal and does not request auth',async()=>{
 const {createPickupApi}=await import('../src/pickup/client.ts'); const signal=new AbortController().signal;
 let observed;
 const api=createPickupApi(origin,async()=>{throw Error('must not get auth token');},async(_url,init)=>{observed=init;return new Response(JSON.stringify({success:true,shops:[]}),{headers:{'content-type':'application/json'}});});
 assert.deepEqual((await api.approvedShops(signal)).shops,[]);
 assert.equal(observed.signal,signal);assert.equal(observed.headers.Authorization,undefined);assert.equal(observed.cache,'no-store');
});
