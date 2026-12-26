import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import {readFileSync} from 'node:fs';
import {readCustomerAlertPreference,saveCustomerAlertPreference,customerAlertDeviceId,parseCustomerAlertState} from '../src/services/customerAlertPreference.ts';
import {createPickupApi} from '../src/pickup/client.ts';
const binding='550e8400-e29b-41d4-a716-000000000003',other='550e8400-e29b-41d4-a716-000000000004';
test('device identity and proof are private stable UUIDs; opt-out is durable and account scoped; missing storage fails closed',()=>{
 const map=new Map(),store={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};const a=customerAlertDeviceId(store);assert.ok(a.id);assert.ok(a.proof);assert.notEqual(a.id,a.proof);assert.deepEqual(customerAlertDeviceId(store),a);
 assert.equal(readCustomerAlertPreference('A',store),'unconfigured');assert.equal(saveCustomerAlertPreference('A','disabled',store),true);assert.equal(readCustomerAlertPreference('A',store),'disabled');assert.equal(readCustomerAlertPreference('B',store),'unconfigured');assert.equal(readCustomerAlertPreference('A',{getItem(){throw Error('blocked')}}),'unknown');
});
test('old API, malformed or disabled binding cannot be reported as connected',()=>{
 assert.equal(parseCustomerAlertState({success:true}),null);assert.equal(parseCustomerAlertState({success:true,alert:{revision:1,preference:'disabled',binding}}),null);assert.equal(parseCustomerAlertState({success:true,alert:{revision:1,preference:'disabled',binding:null}}).preference,'disabled');
});
test('device and proof travel only in authenticated request body, not URL; current session fence prevents stale operation',async()=>{
 let transport=0,current=true;const device={id:binding,proof:other};const api=createPickupApi('https://example.invalid',async()=> 'fixture',async(url,init)=>{transport++;assert.equal(url,'https://example.invalid/api/v1/customer-pickup-alerts/state');assert.deepEqual(JSON.parse(init.body),{device_id:binding,device_proof:other,installation_id:other});assert.equal(init.headers.Authorization,'Bearer fb-fixture');assert.equal(init.cache,'no-store');return Response.json({success:true,alert:{revision:0,preference:'unconfigured',binding:null}});});
 assert.equal(parseCustomerAlertState(await api.customerAlertState(device,other,()=>current)).revision,0);current=false;await assert.rejects(api.customerAlertState(device,other,()=>current),/session changed/i);assert.equal(transport,1);
});
test('mock provider delayed account-A event cannot display after account switch or opt-out; only currently bound event displays; promo stays suppressed',async()=>{
 let current=binding,handler,shown=0;const self={location:{origin:'https://example.invalid'},caches:{match:async()=>({text:async()=>current})},registration:{showNotification:async()=>{shown++}},addEventListener:(k,fn)=>{if(k==='push')handler=fn}};
 vm.runInNewContext(readFileSync('public/firebase-messaging-sw.js','utf8'),{self,URL,importScripts(){},firebase:{initializeApp(){},messaging(){}}});
 const send=async(data)=>{const promises=[];handler({data:{json:()=>({from:'281496568360',data})},waitUntil:p=>promises.push(p)});await Promise.all(promises);};
 const event={type:'pickup_ready',event_id:'one',pickup_binding:binding};await send(event);assert.equal(shown,1);current=other;await send(event);assert.equal(shown,1);await send({...event,pickup_binding:other});assert.equal(shown,2);current='disabled';await send({...event,pickup_binding:other});assert.equal(shown,2);await send({type:'pickup_ready',event_id:'legacy'});await send({type:'marketing',event_id:'promo',pickup_binding:other});assert.equal(shown,2);
});
test('automatic registration checks local and authoritative preference before obtaining provider token; all prompts respect opt-out',()=>{
 const source=readFileSync('src/lib/firebase.ts','utf8');const register=source.slice(source.indexOf('export async function registerAndSyncPushToken'));assert.ok(register.indexOf('customerAlertState(')<register.indexOf('requestNotificationPermissionAndGetToken()'));assert.match(register,/state.preference==='disabled'&&!explicit/);
 const app=readFileSync('src/App.tsx','utf8');assert.match(app,/localOffIntent.current===uid/);assert.match(app,/postOrderPushPrompt.uid === session\?\.user\?\.id && !orderAlertsDisabled/);assert.match(app,/!orderAlertsDisabled && pickupAttentionCount/);assert.match(app,/clearCustomerPushBinding\(\)/);
});
