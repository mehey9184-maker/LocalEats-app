import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {createRequire} from 'node:module';
async function service(enabled){
 const result=await build({entryPoints:['src/services/customerPickup.ts'],bundle:true,write:false,platform:'node',format:'cjs',packages:'external',define:{'import.meta.env':JSON.stringify({VITE_PICKUP_ORDERING_ENABLED:enabled,VITE_LOCALEATS_API_URL:'http://127.0.0.1:1',PROD:false})},plugins:[{name:'isolated-provider',setup(b){
 b.onLoad({filter:/[\\/]lib[\\/]firebase\.ts$/},()=>({contents:'export const auth={get currentUser(){return {uid:globalThis.testPickupUid}}};',loader:'js'}));
 b.onLoad({filter:/[\\/]pickup[\\/]client\.ts$/},()=>({contents:'export const createPickupApi=()=>({quote:(payload)=>globalThis.testPickupQuote(payload),create:(payload)=>globalThis.testPickupCreate(payload),recovery:()=>globalThis.testRecoveryRead(),reserveRecovery:(x)=>globalThis.testRecoveryReserve(x),resolveRecovery:(x)=>globalThis.testRecoveryResolve(x)});',loader:'js'}));
 }}]});const mod={exports:{}};new Function('require','module','exports',result.outputFiles[0].text)(createRequire(import.meta.url),mod,mod.exports);return mod.exports;
}
const empty={phase:'clear',revision:0,key:null,order_id:null};
let ledger=new Map();
globalThis.testRecoveryRead=async()=>globalThis.testRecoveryState??ledger.get(globalThis.testPickupUid)??empty;
globalThis.testRecoveryReserve=async({revision,request})=>{
 const uid=globalThis.testPickupUid,state=await globalThis.testRecoveryRead();
 if(state.phase!=='clear'&&state.key!==request.idempotency_key)throw Error('Previous order needs your attention');
 if(state.phase!=='clear')return state;
 if(state.revision!==revision)throw Error('Revision changed');
 const reserved={phase:'reserved',revision:revision+1,key:request.idempotency_key,order_id:null};ledger.set(uid,reserved);return reserved;
};
globalThis.testRecoveryResolve=async({revision,key,action,order_id})=>{
 const uid=globalThis.testPickupUid,state=await globalThis.testRecoveryRead();
 if(state.revision!==revision||state.key!==key||state.order_id!==order_id||state.phase!==(action==='discard'?'reserved':'committed'))throw Error('Revision changed');
 const clear={...empty,revision:revision+1};ledger.set(uid,clear);return clear;
};
const durable=new Map();globalThis.localStorage={getItem:k=>durable.get(k)??null,setItem:(k,v)=>durable.set(k,v),removeItem:k=>durable.delete(k)};
const store=new Map();globalThis.sessionStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)};
const fixtureItems=[{menu_item_id:'fixture-meal',quantity:1}];
const review={intent:{items:fixtureItems,idempotency_key:'12345678-1234-4123-8123-123456789abc',shop_id:'fixture-shop',payment_method:'cash'},quote:{can_submit:true,payment_methods:["cash","card_machine"],total_minor:2500,pricing_fingerprint:'a'.repeat(64)}};
test('default-off activation cannot send or fabricate an order',async()=>{
 store.clear();durable.clear();ledger.clear();globalThis.testRecoveryState=null;globalThis.testPickupUid='fixture-customer';let calls=0;globalThis.testPickupCreate=()=>{calls++;};const api=await service('false');await assert.rejects(()=>api.submitPickupQuote(review),/not enabled/);assert.equal(calls,0);assert.equal(store.size,0);
});
test('lost response retains exact consent and identity-scoped request for recovery',async()=>{
 store.clear();durable.clear();ledger.clear();globalThis.testRecoveryState=null;globalThis.testPickupUid='fixture-customer';const requests=[];let lose=true;globalThis.testPickupCreate=async payload=>{requests.push(payload);if(lose)throw Error('connection lost');return {order:{id:'persisted-id',user_id:'fixture-customer',shop_id:'fixture-shop',delivery_type:'collection',total_price:25,payment_method:'cash',items:fixtureItems},replayed:true};};const api=await service('true');
 await assert.rejects(()=>api.submitPickupQuote(review),/connection lost/);assert.equal(store.size,1);
 await assert.rejects(()=>api.submitPickupQuote({...review,intent:{...review.intent,idempotency_key:'changed'}}),/unresolved/);assert.equal(requests.length,1);
 globalThis.testPickupUid='other-customer';await assert.rejects(()=>api.submitPickupQuote(null),/Review a quote/);assert.equal(requests.length,1);
 globalThis.testPickupUid='fixture-customer';lose=false;assert.equal((await api.submitPickupQuote(null)).id,'persisted-id');assert.deepEqual(requests[0],requests[1]);assert.equal(store.size,0);assert.equal(durable.size,0);assert.equal(requests[1].consent.total_minor,2500);
});
test('foreign or malformed persistence response never clears unresolved request',async()=>{
 store.clear();durable.clear();ledger.clear();globalThis.testRecoveryState=null;globalThis.testPickupUid='fixture-customer';globalThis.testPickupCreate=async()=>({order:{id:'foreign',user_id:'other',shop_id:'fixture-shop',delivery_type:'collection'},replayed:false});const api=await service('true');await assert.rejects(()=>api.submitPickupQuote(review),/not confirmed/);assert.equal(store.size,1);
});

test('replayed order with wrong total or payment choice retains original consent',async()=>{
 for(const mismatch of [{total_price:26,payment_method:'cash'},{total_price:25,payment_method:'card_machine'}]){
  store.clear();durable.clear();ledger.clear();globalThis.testRecoveryState=null;globalThis.testPickupUid='fixture-customer';
  globalThis.testPickupCreate=async()=>({order:{id:'mismatch',user_id:'fixture-customer',shop_id:'fixture-shop',delivery_type:'collection',...mismatch},replayed:true});
  const api=await service('true');
  await assert.rejects(()=>api.submitPickupQuote(review),/does not match the confirmed total or payment choice/);
  assert.equal(store.size,1);
  assert.equal(JSON.parse(store.get('pickup-create:fixture-customer')).consent.total_minor,2500);
 }
});

test('cancelling a quote aborts its request and leaves checkout free to fetch a fresh quote', async () => {
  const { createPickupApi } = await import('../src/pickup/client.ts');
  const controller = new AbortController();
  const reason = new Error('Price check stopped');
  const paths = [];
  const api = createPickupApi('', async () => 'fixture-token', async (path, options) => {
    paths.push(path);
    if (options.signal) {
      assert.equal(options.signal, controller.signal);
      return new Promise((_, reject) => {
        options.signal.addEventListener('abort', () => reject(options.signal.reason), { once: true });
      });
    }
    return Response.json({ success: true, quote: { total_minor: 2500 } });
  });

  const pending = api.quote({ shop_id: 'fixture-shop' }, controller.signal);
  await Promise.resolve();
  controller.abort(reason);
  await assert.rejects(pending, error => error === reason);
  assert.equal((await api.quote({ shop_id: 'fixture-shop' })).quote.total_minor, 2500);
  assert.deepEqual(paths, ['/api/v1/orders/quote', '/api/v1/orders/quote']);
});

test("new pickup submission requires explicit server eligibility",async()=>{
  store.clear();durable.clear();ledger.clear();globalThis.testRecoveryState=null;
  globalThis.testPickupUid='fixture-customer';
  let calls=0;
  globalThis.testPickupCreate=async()=>{calls++;throw Error('Unexpected create');};
  const api=await service('true');
  for(const can_submit of [undefined,false,'true']){
    await assert.rejects(()=>api.submitPickupQuote({...review,quote:{...review.quote,can_submit}}),/not available/);
  }
  assert.equal(calls,0);
  assert.equal(store.size,0);
});


test('restart with lost tab reads reservation and cannot blindly place a new order',async()=>{
 store.clear();durable.clear();ledger.clear();globalThis.testRecoveryState=null;globalThis.testPickupUid='fixture-customer';
 let calls=0;globalThis.testPickupCreate=async()=>{calls++;throw Error('connection lost');};
 const api=await service('true');await assert.rejects(()=>api.submitPickupQuote(review),/connection lost/);
 assert.equal(durable.size,0);store.clear();
 const restarted=await service('true');
 const state=await restarted.getPickupCreateRecovery();assert.equal(state.phase,'reserved');
 const newReview={...review,intent:{...review.intent,idempotency_key:'550e8400-e29b-41d4-a716-446655440000'}};
 await assert.rejects(()=>restarted.submitPickupQuote(newReview),/Previous order/);
 await assert.rejects(()=>restarted.submitPickupQuote(null),/Review a quote/);assert.equal(calls,1);
 await restarted.resolvePickupCreateRecovery(state,'discard');
 assert.equal((await restarted.getPickupCreateRecovery()).phase,'clear');
});

test('server-backed ordering does not depend on browser storage, but missing recovery service fails closed',async()=>{
 store.clear();durable.clear();ledger.clear();globalThis.testRecoveryState=null;globalThis.testPickupUid='fixture-customer';let calls=0;
 globalThis.testPickupCreate=async()=>{calls++;return {order:{id:'persisted-id',user_id:'fixture-customer',shop_id:'fixture-shop',delivery_type:'collection',total_price:25,payment_method:'cash',items:fixtureItems},replayed:false};};
 const saved=globalThis.sessionStorage,read=globalThis.testRecoveryRead;
 globalThis.sessionStorage={getItem(){throw Error('storage unavailable');},setItem(){throw Error('storage unavailable');}};
 try{
  const api=await service('true');globalThis.testRecoveryRead=async()=>{throw Error('recovery unavailable');};
  await assert.rejects(()=>api.submitPickupQuote(review),/recovery unavailable/);assert.equal(calls,0);
  globalThis.testRecoveryRead=read;await api.submitPickupQuote(review);assert.equal(calls,1);
 } finally{globalThis.sessionStorage=saved;globalThis.testRecoveryRead=read;}
});

test('explicit acknowledgement alone clears confirmed account state, including on another device',async()=>{
 store.clear();durable.clear();ledger.clear();globalThis.testRecoveryState=null;globalThis.testPickupUid='fixture-customer';
 const id='550e8400-e29b-41d4-a716-446655440001';let calls=0;
 globalThis.testPickupCreate=async payload=>{
  calls++;const r=await globalThis.testRecoveryRead();ledger.set(globalThis.testPickupUid,{...r,phase:'committed',revision:r.revision+1,order_id:id});
  return {order:{id,user_id:'fixture-customer',shop_id:payload.shop_id,delivery_type:'collection',total_price:25,payment_method:'cash',items:fixtureItems},replayed:false};
 };
 const api=await service('true');await api.submitPickupQuote(review);
 store.clear();const restarted=await service('true'),status=await restarted.getPickupCreateRecovery();
 assert.equal(status.order_id,id);assert.equal(status.phase,'committed');assert.equal(calls,1);
 await assert.rejects(()=>restarted.resolvePickupCreateRecovery({...status,order_id:'other'},'acknowledge'),/Revision changed/);
 assert.equal((await restarted.getPickupCreateRecovery()).phase,'committed');
 await restarted.resolvePickupCreateRecovery(status,'acknowledge');assert.equal((await restarted.getPickupCreateRecovery()).phase,'clear');
});

test("stale tab after discard cannot resurrect an old request",async()=>{
 store.clear();durable.clear();ledger.clear();globalThis.testRecoveryState=null;globalThis.testPickupUid='fixture-customer';
 let calls=0;globalThis.testPickupCreate=async()=>{calls++;throw Error('connection lost');};
 const api=await service('true');await assert.rejects(()=>api.submitPickupQuote(review),/connection lost/);
 const snapshot=store.get('pickup-create:fixture-customer'),state=await api.getPickupCreateRecovery();
 await api.resolvePickupCreateRecovery(state,'discard');
 store.set('pickup-create:fixture-customer',snapshot);
 await assert.rejects(()=>api.submitPickupQuote(null),/no longer reserved/);assert.equal(calls,1);
});

test('verified account recovery blocks a new order on a different device',async()=>{
 store.clear();durable.clear();ledger.clear();globalThis.testRecoveryState=null;globalThis.testPickupUid='fixture-customer';
 let calls=0;globalThis.testPickupCreate=async()=>{calls++;throw Error('Unexpected create');};
 globalThis.testRecoveryState={phase:'reserved',revision:1,key:'550e8400-e29b-41d4-a716-446655440000',order_id:null};
 const api=await service('true');
 await assert.rejects(()=>api.submitPickupQuote(review),/Previous order/);
 assert.equal(calls,0);
 globalThis.testRecoveryState=null;
});

test('two-item quote cannot silently reduce to one even when returned price is internally consistent',async()=>{
 const api=await service('true');
 const cart=[{id:'fixture-meal',name:'Meal',image:'',shopId:'fixture-shop',quantity:2,price:25}];
 globalThis.testPickupQuote=async()=>({quote:{can_submit:true,payment_methods:['cash'],total_minor:2500,subtotal_minor:2500,service_fee_minor:0,lines:[{menu_item_id:'fixture-meal',quantity:1,unit_minor:2500,line_minor:2500}]}});
 await assert.rejects(()=>api.quotePickupCart(cart,{lat:0,lng:0},'Example','0712345678','cash'),/different items or quantities/);
 globalThis.testPickupQuote=async()=>({quote:{can_submit:true,payment_methods:['cash'],total_minor:5000,subtotal_minor:5000,service_fee_minor:0,lines:[{menu_item_id:'fixture-meal',quantity:2,unit_minor:2500,line_minor:5000}]}});
 assert.equal((await api.quotePickupCart(cart,{lat:0,lng:0},'Example','0712345678','cash')).quote.total_minor,5000);
});
test('a persisted order with wrong quantity is unconfirmed and exact retry stays intact',async()=>{
 store.clear();durable.clear();ledger.clear();globalThis.testRecoveryState=null;globalThis.testPickupUid='fixture-customer';
 const api=await service('true');
 globalThis.testPickupCreate=async()=>({order:{id:'mismatch',user_id:'fixture-customer',shop_id:'fixture-shop',delivery_type:'collection',total_price:25,payment_method:'cash',items:[{menu_item_id:'fixture-meal',quantity:2}]},replayed:false});
 await assert.rejects(()=>api.submitPickupQuote(review),/different items or quantities/);
 assert.equal(JSON.parse(store.get('pickup-create:fixture-customer')).items[0].quantity,1);
});
