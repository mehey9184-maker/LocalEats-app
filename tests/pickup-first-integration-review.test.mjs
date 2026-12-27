import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {readRememberedCart,persistRememberedCart,cookieChoice,ENTRY_COOKIES} from '../src/services/entryConsent.ts';
import {restorePickupCart} from '../src/services/pickupCartRules.ts';
import {pickupQuoteAmounts} from '../src/services/pickupSummary.ts';
import {createPublicMenuCache} from '../src/services/publicMenuCache.ts';
import {createApprovedShopReadCache} from '../src/services/approvedShopReadCache.ts';
import {createPickupApi,PickupApiError} from '../src/pickup/client.ts';
import {createStaticReleaseRecovery} from '../src/services/staticReleaseRecovery.ts';
function storage(){
 const data=new Map([[ENTRY_COOKIES,JSON.stringify(cookieChoice(true))]]);
 return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
}
const row={id:'x',shop_id:'A',price:30,is_available:true,name:'Kota'};
const item={id:'x',shopId:'A',name:'Kota',quantity:1,price:30,specialInstructions:'No onion',image:''};
test('optional recovery retains current account/valid lines; failed write cannot revive this account’s old cart or erase another’s',()=>{
 const s=storage();persistRememberedCart(s,[item],'account:A');
 assert.equal(restorePickupCart(readRememberedCart(s,'account:A')).items[0].specialInstructions,'No onion');
 s.setItem=()=>{throw Error('quota');};
 persistRememberedCart(s,[item],'account:B');
 assert.equal(readRememberedCart(s,'account:A').length,1);
 persistRememberedCart(s,[{...item,quantity:2}],'account:A');
 assert.deepEqual(readRememberedCart(s,'account:A'),[]);
});
test('arithmetic mismatch is rejected despite a matching quote subtotal',()=>{
 const lines=[{menu_item_id:'x',name:'Kota',quantity:2,unit_minor:3000,line_minor:3000}];
 assert.throws(()=>pickupQuoteAmounts({lines,subtotal_minor:3000,service_fee_minor:0,total_minor:3000}),/zero-fee/);
});
test('duplicate, unavailable-type or blank-name menu lines cannot enter the verified cache',async()=>{
 let calls=0;
 const results=[[row,row],[{...row,is_available:'true'}],[{...row,name:' '}],[row]];
 const cache=createPublicMenuCache(async()=>({menu_items:results[calls++]}));
 for(let i=0;i<3;i++)await assert.rejects(cache.read('A'),/invalid/);
 assert.deepEqual((await cache.read('A')).menu_items,[row]);assert.equal(calls,4);
});
test('timed-out shared menu frees waiters; late result cannot populate a newer cache',async t=>{
 t.mock.timers.enable({apis:['setTimeout']});
 let finish,calls=0;
 const cache=createPublicMenuCache(async()=>++calls===1?new Promise(r=>finish=r):{menu_items:[row]});
 const waiting=[cache.read('A'),cache.read('A')].map(p=>assert.rejects(p,/timed out/));
 t.mock.timers.tick(5000);await Promise.all(waiting);
 await cache.read('A');finish({menu_items:[]});await new Promise(r=>setImmediate(r));
 assert.deepEqual((await cache.read('A')).menu_items,[row]);assert.equal(calls,2);
});
test('directory retries one dropped public GET across shared waiters, never a POST',async()=>{
 let calls=0;
 const api=createPickupApi('',async()=>'fixture',async(_,opts)=>{
  calls++;if(calls!==2)throw Error('dropped');
  assert.equal(opts.method,'GET');return Response.json({success:true,shops:[]});
 });
 const cache=createApprovedShopReadCache(signal=>api.approvedShops(signal));
 await Promise.all([cache.read(),cache.read()]);assert.equal(calls,2);
 await assert.rejects(api.create({}),{code:'CONNECTION_LOST'});assert.equal(calls,3);
});
test('rate limit does not retry; explicit caller signal is preserved',async()=>{
 let calls=0;const signal=new AbortController().signal;
 const api=createPickupApi('',async()=>{throw Error('public read no token');},async(_,opts)=>{
  calls++;assert.equal(opts.signal,signal);return Response.json({success:false},{status:429,headers:{'Retry-After':'60'}});
 });
 await assert.rejects(api.approvedShops(signal));await assert.rejects(api.approvedShops(signal),{code:'RATE_LIMITED'});assert.equal(calls,1);
 const read=createApprovedShopReadCache(async()=>{throw new PickupApiError(429,'RATE_LIMITED','Wait');});
 await assert.rejects(read.read(),{code:'RATE_LIMITED'});
});
test('standalone directory timeout can release a transport that ignores abortion',async t=>{
 t.mock.timers.enable({apis:['setTimeout']});
 let finish,calls=0,signal;
 const api=createPickupApi('',async()=>'',async(_,opts)=>{
  if(++calls===1){signal=opts.signal;return new Promise(r=>finish=r);}
  return Response.json({success:true,shops:[{id:'new'}]});
 });
 const failure=assert.rejects(api.approvedShops(),{code:'CATALOG_TIMEOUT'});
 t.mock.timers.tick(8000);await failure;assert.equal(signal.aborted,true);
 await api.approvedShops();finish(Response.json({success:true,shops:[]}));
 assert.equal(calls,2);
});
test('static release reuses only digest-verified immutable files; revisioned HTML still fetched and tampered bytes repaired',async()=>{
 const memory=new Map(),origin='https://fixture.invalid',calls=[];
 const storage={keys:async()=>[...memory.keys()],delete:async k=>memory.delete(k),open:async name=>{
  if(!memory.has(name))memory.set(name,new Map());const c=memory.get(name);
  return {match:async k=>c.get(k)?.clone(),put:async(k,v)=>c.set(k,v.clone())};
 }};
 const net=async request=>{
  assert.equal(request.credentials,'omit');const pathname=new URL(request.url).pathname;calls.push(pathname);
  return new Response(pathname==='/index.html'?'<html><head><script type="module" src="/assets/app-abcdefgh.js"></script></head><body>fixture</body></html>':'console.log("fixture")',{headers:{'content-type':pathname==='/index.html'?'text/html':'application/javascript'}});
 };
 const release=version=>createStaticReleaseRecovery({origin,storage,network:net,manifest:[{url:'index.html',revision:version},{url:'assets/app-abcdefgh.js',revision:null}],release:{version,changes:['fixture']}});
 const old=release('1.0.0');await old.install();await old.activate();calls.length=0;
 const newer=release('1.1.0');await newer.install();await newer.activate();
 assert.deepEqual(calls,['/index.html']);
 const status=await newer.status();const current=memory.get('localeats-static-release-v1-'+status.selected.id);
 current.set(origin+'/assets/app-abcdefgh.js',new Response('changed',{headers:{'content-type':'application/javascript'}}));
 calls.length=0;
 const fixed=release('1.2.0');await fixed.install();await fixed.activate();
 assert.deepEqual(calls,['/assets/app-abcdefgh.js','/index.html']);
 assert.equal((await fixed.status()).current.version,'1.2.0');
});
test('Firebase auth/FCM remain in session module; legacy Firestore writes remain blocked in one deferred service',()=>{
 const session=readFileSync('src/lib/firebase.ts','utf8'),store=readFileSync('src/lib/firestore.ts','utf8');
 assert.match(session,/firebase\/auth/);assert.match(session,/firebase\/messaging/);assert.doesNotMatch(session,/firebase\/firestore/);
 assert.match(store,/firebase\/firestore/);assert.equal((store.match(/return rejectLegacyOrderWrite\(\)/g)||[]).length,3);
});
