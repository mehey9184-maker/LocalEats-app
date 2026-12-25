import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {webcrypto} from 'node:crypto';
const worker=readFileSync('public/firebase-messaging-sw.js','utf8');
const app=readFileSync('src/App.tsx','utf8');
const settings=readFileSync('src/screens/SettingsScreen.tsx','utf8');
const binding="550e8400-e29b-41d4-a716-000000000003";
const order='aabbccdd-1111-4222-8333-123456789abc';
function harness({open=false,unsupported=false}={}){
 const handlers={},shown=[],messages=[],urls=[];
 const self={location:{origin:'https://localeatssa.co.za'},crypto:webcrypto,navigator:{},caches:{match:async()=>({text:async()=>binding})},registration:{showNotification:async(t,o)=>{if(unsupported&&o.actions?.length)throw Error('No actions');shown.push({t,o})}},addEventListener:(k,h)=>handlers[k]=h};
 vm.runInNewContext(worker,{self,URL,TextEncoder,Uint8Array,importScripts:()=>{},firebase:{initializeApp(){},messaging(){}},clients:{matchAll:async()=>open?[{url:'https://localeatssa.co.za/',focus:async()=>{},postMessage:m=>messages.push(m)}]:[],openWindow:async(url)=>urls.push(url)}});
 const fire=async(k,e)=>{const tasks=[];handlers[k]({...e,waitUntil:p=>tasks.push(p)});await Promise.all(tasks)};
 return {shown,messages,urls,push:async id=>fire('push',{data:{json:()=>({from:'281496568360',data:{type:'pickup_ready',event_id:id,order_id:order,pickup_binding:binding,url:'https://evil.invalid/'}})}}),click:async()=>fire('notificationclick',{action:'view_pickup',notification:{data:{type:'pickup_ready',url:'https://evil.invalid/'},close(){}}})};
}
test('same verified order uses one opaque notification tag; actions fall back safely',async()=>{
 const h=harness();await h.push('event-one');await h.push('event-two');assert.equal(h.shown.length,2);
 assert.equal(h.shown[0].o.tag,h.shown[1].o.tag);assert.notEqual(h.shown[0].o.tag,'localeats-pickup-event-one');
 assert.ok(h.shown[0].o.actions.some(a=>a.action==='view_pickup'));
 assert.doesNotMatch(JSON.stringify(h.shown),new RegExp(order));
 const fallback=harness({unsupported:true});await fallback.push('fixture');assert.equal(fallback.shown.length,1);assert.equal(fallback.shown[0].o.actions,undefined);
});
test('notification action opens the fixed internal pickup route, never a payload URL',async()=>{
 const cold=harness();await cold.click();assert.deepEqual(cold.urls,['https://localeatssa.co.za/?pickupAlert=1']);
 const warm=harness({open:true});await warm.click();assert.equal(warm.messages[0]?.type,'localeats-pickup-open');assert.deepEqual(warm.urls,[]);
});
test('foreground push does not display unknown or duplicate provider text; account-aware app badge and shop update opt-in',()=>{
 assert.match(app,/consumePickupAlert/);assert.match(app,/syncCustomerAppBadge/);assert.match(app,/reserveShopUpdate/);
 assert.doesNotMatch(app,/toast\.success\(title,[\s\S]*?description: body/);
 assert.match(settings,/Shop updates/);assert.match(settings,/once a week/);assert.match(settings,/while LocalEats is open/);
});

import {build} from 'esbuild';
const bundle=await build({entryPoints:['src/services/customerNotificationExperience.ts'],bundle:true,platform:'node',format:'cjs',write:false});
const m={exports:{}};new Function('module','exports',bundle.outputFiles[0].text)(m,m.exports);
const {readShopUpdatesPreference,saveShopUpdatesPreference,reserveShopUpdate,isShopUpdateTime,compareShopUpdates,pickupDirectionsUrl,consumePickupAlert,isCustomerPushOpenMessage,syncCustomerAppBadge}=m.exports;
const storage=()=>{const map=new Map();return {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)}};
test('optional updates require explicit per-account/device opt-in, a weekly cap and SAST quiet hours',()=>{
 const store=storage(),uid='example-person',t=Date.parse('2026-12-24T10:00:00+02:00'),week=7*86400000;
 assert.equal(readShopUpdatesPreference(uid,store),false);
 assert.equal(reserveShopUpdate(uid,store,t),false);
 assert.equal(saveShopUpdatesPreference(uid,true,store),true);
 assert.equal(isShopUpdateTime(Date.parse('2026-12-24T07:59:59+02:00')),false);
 assert.equal(isShopUpdateTime(Date.parse('2026-12-24T20:00:00+02:00')),false);
 assert.equal(reserveShopUpdate(uid,store,t),true);
 assert.equal(reserveShopUpdate(uid,store,t+week-1),false);
 assert.equal(reserveShopUpdate(uid,store,t+week),true);
 assert.equal(reserveShopUpdate('another-person',store,t),false);
 assert.equal(saveShopUpdatesPreference(uid,false,store),true);
 assert.equal(reserveShopUpdate(uid,store,t+2*week),false);
 assert.equal(reserveShopUpdate(uid,{getItem(){throw Error('storage denied')}},t),false);
});
const meal=(id)=>({id,name:'Example '+id,price:25,is_available:true});
const shop=(id,active=true,dist=1,menu=[meal('m1')])=>({id,name:id,is_active:active,distance:dist,menu});
test('only fresh real nearby listings, favourite reopens or new meals qualify; no first-load or location-change alert',()=>{
 const favorites=new Set(['a']);
 const first=compareShopUpdates(null,'one',[shop('a',false),shop('b')],favorites);
 assert.equal(first.candidate,undefined);
 const reopen=compareShopUpdates(first.baseline,'one',[shop('a'),shop('b'),shop('far',true,4.01)],favorites);
 assert.equal(reopen.candidate.kind,'reopened');
 const repeat=compareShopUpdates(reopen.baseline,'one',[shop('a'),shop('b')],favorites);
 assert.equal(repeat.candidate,undefined);
 const newmeal=compareShopUpdates(repeat.baseline,'one',[shop('a',true,1,[meal('m1'),meal('m2')]),shop('b')],favorites);
 assert.equal(newmeal.candidate.kind,'new_meal');
 const moved=compareShopUpdates(newmeal.baseline,'two',[shop('a'),shop('x')],favorites);
 assert.equal(moved.candidate,undefined);
 const newshop=compareShopUpdates(moved.baseline,'two',[shop('a'),shop('x'),shop('closed',false),shop('new')],favorites);
 assert.equal(newshop.candidate.kind,'new_shop');
 assert.equal(newshop.candidate.shop.id,'new');
});
test('fixed route strips only pickup hint; no external URL, and directions require real shop location',()=>{
 assert.deepEqual(consumePickupAlert('https://localeatssa.co.za/?shopId=abc&pickupAlert=1#foo'),{requested:true,cleanPath:'/?shopId=abc#foo'});
 assert.equal(consumePickupAlert('https://localeatssa.co.za/?pickupAlert=1&pickupAlert=0').requested,false);
 const event={origin:'https://localeatssa.co.za',source:{scriptURL:'https://localeatssa.co.za/firebase-messaging-sw.js'},data:{type:'localeats-pickup-open'}};
 assert.equal(isCustomerPushOpenMessage(event,event.origin),true);
 assert.equal(isCustomerPushOpenMessage({...event,source:{scriptURL:'https://evil.invalid/firebase-messaging-sw.js'}},event.origin),false);
 assert.equal(pickupDirectionsUrl({latitude:NaN,longitude:28}),undefined);
 assert.equal(pickupDirectionsUrl(undefined),undefined);
 assert.match(pickupDirectionsUrl({latitude:-26,longitude:28}),/^https:\/\/www.google.com\/maps\/dir\//);
});
test('badge updates serialize and clear when read, with no assumption of platform support',async()=>{
 const calls=[];const port={setAppBadge:async n=>calls.push(n),clearAppBadge:async()=>calls.push(0)};
 syncCustomerAppBadge(2,port);syncCustomerAppBadge(0,port);await new Promise(r=>setTimeout(r,0));
 assert.deepEqual(calls,[2,0]);syncCustomerAppBadge(1,{});
});
