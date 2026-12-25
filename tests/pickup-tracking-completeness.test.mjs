import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {readTrackingPickups} from '../src/services/pickupTrackingCompleteness.ts';
import {build} from 'esbuild';
import {createRequire} from 'node:module';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
const row=(i,status='collected')=>({id:`pickup-${i}`,user_id:'customer',shop_id:'shop',delivery_type:'collection',status,created_at:'2026-12-25T10:00:00.000Z',payment_status:'unpaid',total_price:25,revision:1,items:[{name:'Meal',quantity:1}]});
const recent=Array.from({length:50},(_,i)=>row(i));
const options={uid:'customer',current:()=>true,signal:new AbortController().signal};
const resultFor=(orders)=>({success:true,complete:true,active_count:orders.length,orders});
test('short recent list is complete without an additional read',async()=>{
 const result=await readTrackingPickups([row(0,'pending')],()=>{throw Error('unexpected read')},options);
 assert.equal(result.complete,true);assert.equal(result.orders[0].status,'pending');
});
test('full page finds an arbitrarily older active order in a single bounded authoritative read',async()=>{
 let calls=0;const result=await readTrackingPickups(recent,async signal=>{calls++;assert.equal(signal,options.signal);return resultFor([row(400,'pending')])},options);
 assert.equal(calls,1);assert.equal(result.complete,true);assert.deepEqual(result.orders.map(x=>x.id),['pickup-400']);
});
test('authoritative empty response supersedes stale recent active record',async()=>{
 const result=await readTrackingPickups([row(0,'pending'),...recent.slice(1)],async()=>resultFor([]),options);
 assert.equal(result.complete,true);assert.deepEqual(result.orders,[]);
});
test('old API, failed response, incomplete counts and capacity overflow never imply empty',async()=>{
 const fallback=[row(0,'pending'),...recent.slice(1)];
 for(const payload of [{orders:[]},{success:true,complete:false,active_count:0,orders:[]},{success:true,complete:true,active_count:1,orders:[]},{success:true,complete:true,active_count:101,orders:Array.from({length:101},(_,i)=>row(i,'pending'))}]){
  const result=await readTrackingPickups(fallback,async()=>payload,options);assert.equal(result.complete,false);assert.equal(result.orders.length,1);
 }
 const failed=await readTrackingPickups(fallback,async()=>{throw Error('offline')},options);assert.equal(failed.complete,false);assert.equal(failed.orders.length,1);
});
test('account mismatch, duplicate rows, terminal status and malformed order detail are rejected',async()=>{
 const same=row(50,'pending');
 for(const orders of [[{...same,user_id:'other'}],[same,same],[row(51,'collected')],[{...same,total_price:null}],[{...same,items:[{name:'Meal',quantity:0}]}]]){
  const result=await readTrackingPickups(recent,async()=>resultFor(orders),options);assert.equal(result.complete,false);assert.equal(result.orders.length,0);
 }
});
test('superseded account and cancelled request cannot publish active data',async()=>{
 let current=true;const changed=await readTrackingPickups(recent,async()=>{current=false;return resultFor([row(400,'pending')])},{...options,current:()=>current});assert.deepEqual(changed,{orders:[],complete:false});
});
test('client calls active-pickups with authenticated uncached GET and session fence',async()=>{
 const {createPickupApi}=await import('../src/pickup/client.ts');let calls=0;
 const api=createPickupApi('https://orders.example.test',async()=> 'fixture-token',async(url,init)=>{calls++;assert.equal(new URL(url).pathname,'/api/v1/orders/active-pickups');assert.equal(init.method,'GET');assert.equal(init.cache,'no-store');assert.equal(init.headers.Authorization,'Bearer fb-fixture-token');return Response.json(resultFor([row(400,'pending')]))});
 const result=await readTrackingPickups(recent,signal=>api.activePickups(signal,options.current),options);assert.equal(calls,1);assert.equal(result.complete,true);
});
const artifact=await build({stdin:{contents:'export {PickupTrackingScreen} from "./src/screens/PickupTrackingScreen";export {ActiveOrderMiniTracker} from "./src/components/ActiveOrderMiniTracker";',resolveDir:process.cwd()},bundle:true,write:false,platform:'node',format:'cjs',packages:'external'});
const mod={exports:{}};new Function('require','module','exports',artifact.outputFiles[0].text)(createRequire(import.meta.url),mod,mod.exports);
test('Tracking never implies an empty active list when older data is unverified',()=>{
 const html=renderToStaticMarkup(React.createElement(mod.exports.PickupTrackingScreen,{signedIn:true,orders:[],error:false,refreshing:false,trackingComplete:false,shops:[],changesEnabled:false,onCancel:async()=>{},hasPendingCancellation:()=>false,onRetry(){},onBack(){},onHistory(){},onSignIn(){},onBrowse(){}}));
 assert.match(html,/Older pickups could not be fully checked/);assert.doesNotMatch(html,/No active pickups/);
});
test('Home ready tracker marks last-known data and does not claim current Ready',()=>{
 const props={orders:[row(0,'ready')],shops:[{id:'shop',name:'Fixture shop'}],currentScreen:'home',onOpenTracking(){}};
 const stale=renderToStaticMarkup(React.createElement(mod.exports.ActiveOrderMiniTracker,{...props,statusStale:true}));
 assert.match(stale,/Status not current/);assert.match(stale,/Last known: Ready for pickup/);
 const fresh=renderToStaticMarkup(React.createElement(mod.exports.ActiveOrderMiniTracker,props));assert.doesNotMatch(fresh,/Status not current/);
});
test('pickup App no longer mounts the legacy courier message listener; ready hint stays mounted',()=>{
 const app=readFileSync('src/App.tsx','utf8');assert.doesNotMatch(app,/GlobalChatListener/);assert.match(app,/onForegroundMessage/);assert.match(app,/localeats-pickup-ready/);
});
