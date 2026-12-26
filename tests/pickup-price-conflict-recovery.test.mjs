import test from 'node:test';
import assert from 'node:assert/strict';
import * as recovery from '../src/services/pickupPriceConflict.ts';
import {pickupCartIntent} from '../src/services/pickupMapping.ts';
const cart=[{id:'meal',shopId:'shop',name:'Meal',image:'',price:25,quantity:1}];
const pending={...pickupCartIntent(cart,{lat:0,lng:0},'Example','0712345678','cash'),consent:{currency:'ZAR',total_minor:2500}};
const reserved={phase:'reserved',revision:4,key:pending.idempotency_key,order_id:null};
const error={status:409,code:'PRICE_CHANGED',contractRejection:true};
test('only typed price conflict and exact reserved original basket can expose re-review',()=>{
 const match=recovery.pickupPriceConflictRequest(error,pending,cart,reserved);
 assert.deepEqual(match,{key:reserved.key,revision:4,previousTotalMinor:2500,paymentMethod:'cash'});
 for(const bad of [new Error('PRICE_CHANGED'),{...error,contractRejection:false},{...error,status:500},{...error,code:'OUTSIDE_PICKUP_PILOT'}])assert.equal(recovery.pickupPriceConflictRequest(bad,pending,cart,reserved),null);
 assert.equal(recovery.pickupPriceConflictRequest(error,pending,[{...cart[0],quantity:2}],reserved),null);
 assert.equal(recovery.pickupPriceConflictRequest(error,pending,cart,{...reserved,phase:'committed',order_id:'order'}),null);
 assert.equal(recovery.pickupPriceConflictRequest(error,pending,cart,{...reserved,key:'different'}),null);
});
test('explicit re-review rechecks exact reservation then guarded discard; never creates an order',async()=>{
 const request=recovery.pickupPriceConflictRequest(error,pending,cart,reserved);
 const calls=[];
 const next=await recovery.resolvePickupPriceConflict(request,{current:()=>true,read:async()=>{calls.push('read');return reserved;},discard:async(state)=>{calls.push(['discard',state.key,state.revision]);return {phase:'clear',key:null,order_id:null,revision:5};}});
 assert.deepEqual(calls,['read',['discard',reserved.key,4]]);assert.equal(next.kind,'cleared');
});
test('committed, changed revision, wrong key, clear or session change prevents discard',async()=>{
 const request=recovery.pickupPriceConflictRequest(error,pending,cart,reserved);
 let discardCalls=0;
 for(const latest of [{...reserved,phase:'committed',order_id:'order'},{...reserved,revision:5},{...reserved,key:'another'},{phase:'clear',key:null,order_id:null,revision:5}]){
  const result=await recovery.resolvePickupPriceConflict(request,{current:()=>true,read:async()=>latest,discard:async()=>{discardCalls++;}});
  assert.equal(result.kind,'changed');assert.deepEqual(result.state,latest);
 }
 let current=true;
 const cancelled=await recovery.resolvePickupPriceConflict(request,{current:()=>current,read:async()=>{current=false;return reserved;},discard:async()=>{discardCalls++;}});
 assert.equal(cancelled.kind,'changed');assert.equal(discardCalls,0);
});
test('ambiguous discard or invalid cleared result is never treated as resolved',async()=>{
 const request=recovery.pickupPriceConflictRequest(error,pending,cart,reserved);
 await assert.rejects(()=>recovery.resolvePickupPriceConflict(request,{current:()=>true,read:async()=>reserved,discard:async()=>{throw Error('Outcome unconfirmed');}}),/Outcome unconfirmed/);
 await assert.rejects(()=>recovery.resolvePickupPriceConflict(request,{current:()=>true,read:async()=>reserved,discard:async()=>({...reserved,phase:'clear',key:null,order_id:null})}),/not confirmed/);
});
