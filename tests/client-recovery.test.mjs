import test from 'node:test';
import assert from 'node:assert/strict';
import {restoreCart,rememberCart} from '../src/services/cartRecovery.ts';
import {cookieChoice,ENTRY_COOKIES} from '../src/services/entryConsent.ts';
import {cartAfterConfirmation,pickupCartIntent} from '../src/services/pickupMapping.ts';
import {verifyQuoteLines} from '../src/services/pickupSummary.ts';
import {createPublicMenuCache} from '../src/services/publicMenuCache.ts';
import {createApprovedShopReadCache} from '../src/services/approvedShopReadCache.ts';
import {createPickupApi} from '../src/pickup/client.ts';

function storage(){
 const data=new Map([[ENTRY_COOKIES,JSON.stringify(cookieChoice(true))]]);
 return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
}
const kota={id:'k',name:'Kota',shopId:'A',quantity:2,price:30,image:'',specialInstructions:'No onion'};
test('persist complete cart including separate instructions, never restore quote fields',()=>{
 const s=storage();
 const rows=Array.from({length:51},(_,i)=>({...kota,id:String(i),quote:'not authoritative'}));
 assert.equal(rememberCart(s,rows),true);
 const result=restoreCart(s);
 assert.equal(result.length,51);
 assert.equal(result[50].specialInstructions,'No onion');
 assert.ok(!('quote' in result[0]));
});
test('remembering is opt-in, and revoking clears the disk copy',()=>{
 const s=storage();rememberCart(s,[kota]);
 s.setItem(ENTRY_COOKIES,JSON.stringify(cookieChoice(false)));
 assert.deepEqual(restoreCart(s),[]);
 rememberCart(s,[kota]);assert.equal(s.getItem('cart'),null);
 s.removeItem(ENTRY_COOKIES);rememberCart(s,[kota]);assert.equal(s.getItem('cart'),null);
});
test('mixed shops, bad quantities, malformed data and over-limit totals fail together',()=>{
 const s=storage();
 for(const change of [{shopId:'B'},{quantity:0},{quantity:1.5},{quantity:19},{price:-1},{specialInstructions:{}}]){
  s.setItem('cart',JSON.stringify([kota,{...kota,...change}]));
  assert.deepEqual(restoreCart(s),[]);
 }
 s.setItem('cart','{');assert.deepEqual(restoreCart(s),[]);
});
test('storage failure does not revive an old cart',()=>{
 const s=storage();rememberCart(s,[kota]);
 s.setItem=()=>{throw Error('quota')};
 assert.equal(rememberCart(s,[{...kota,quantity:4}]),false);
 assert.deepEqual(restoreCart(s),[]);
});
test('verified retry clears only the same submitted lines and shop',()=>{
 const cart=[kota,{...kota,specialInstructions:'Extra sauce'}];
 const {items}=pickupCartIntent(cart,{lat:0,lng:0},'Fixture','0712345678','cash');
 assert.deepEqual(cartAfterConfirmation(cart,cart,'A',items),[]);
 assert.equal(cartAfterConfirmation(cart,cart,'B',items),cart);
 for(const edit of [{quantity:3},{specialInstructions:'New note'},{id:'another'}]){
  const changed=[{...kota,...edit},cart[1]];
  assert.equal(cartAfterConfirmation(changed,changed,'A',items),changed);
 }
 const later=[...cart];
 assert.equal(cartAfterConfirmation(later,cart,'A',items),later);
});
test('same total does not excuse wrong, duplicated or missing quote lines',()=>{
 const items=['a','b'].map(menu_item_id=>({menu_item_id,quantity:2}));
 const [a,b]=items.map(i=>({...i,unit_minor:1500,line_minor:3000}));
 verifyQuoteLines({lines:[b,a]},items);
 for(const lines of [[a,a],[a],[a,{...b,quantity:1,unit_minor:3000}],[a,{...b,unit_minor:1}],[a,{...b,menu_item_id:'x'}]])
   assert.throws(()=>verifyQuoteLines({lines},items),/did not match/);
});
const row={id:'x',shop_id:'A',price:30,is_available:true,name:'Kota'};
test('duplicate menu IDs cannot poison the next read',async()=>{
 let calls=0;
 const cache=createPublicMenuCache(async()=>({menu_items:++calls===1?[row,row]:[row]}));
 await assert.rejects(cache.read('A'),/invalid/);
 assert.deepEqual((await cache.read('A')).menu_items,[row]);
});
test('timed-out menu frees all waiters and ignores late data',async t=>{
 t.mock.timers.enable({apis:['setTimeout']});
 let finish,calls=0;
 const cache=createPublicMenuCache(async()=>++calls===1?new Promise(r=>finish=r):{menu_items:[row]});
 const waiting=[cache.read('A'),cache.read('A')].map(p=>assert.rejects(p,/timed out/));
 t.mock.timers.tick(5000);await Promise.all(waiting);
 await cache.read('A');finish({menu_items:[]});
 await new Promise(r=>setImmediate(r));
 assert.deepEqual((await cache.read('A')).menu_items,[row]);assert.equal(calls,2);
});
test('hung directory aborts, releases shared read and cannot overwrite a fresh result',async t=>{
 t.mock.timers.enable({apis:['setTimeout']});
 let finish,signal,calls=0;
 const api=createPickupApi('',async()=>'',async(_,opts)=>{
  if(++calls===1){signal=opts.signal;return new Promise(r=>finish=r);}
  return Response.json({success:true,shops:[{id:'new'}]});
 });
 const cache=createApprovedShopReadCache(()=>api.approvedShops());
 const failure=assert.rejects(cache.read(),{code:'CATALOG_TIMEOUT'});
 t.mock.timers.tick(8000);await failure;assert.equal(signal.aborted,true);
 await cache.read();finish(Response.json({success:true,shops:[]}));
 await new Promise(r=>setImmediate(r));
 assert.equal((await cache.read()).shops[0].id,'new');assert.equal(calls,2);
});
test('dropped directory GET retries once across readers, never retries a POST',async()=>{
 let calls=0;
 const api=createPickupApi('',async()=>'fixture',async(_,opts)=>{
  calls++;if(calls!==2)throw Error('dropped');
  assert.equal(opts.method,'GET');return Response.json({success:true,shops:[]});
 });
 const cache=createApprovedShopReadCache(()=>api.approvedShops());
 await Promise.all([cache.read(),cache.read()]);assert.equal(calls,2);
 await assert.rejects(api.create({}),{code:'CONNECTION_LOST'});assert.equal(calls,3);
});
test('rate limit prevents a retry burst',async()=>{
 let calls=0;
 const api=createPickupApi('',async()=>'',async()=>{calls++;return Response.json({success:false},{status:429,headers:{'Retry-After':'60'}})});
 await assert.rejects(api.approvedShops());await assert.rejects(api.approvedShops(),{code:'RATE_LIMITED'});
 assert.equal(calls,1);
});
