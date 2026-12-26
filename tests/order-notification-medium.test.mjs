import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {createRequire} from 'node:module';
import React from 'react';import {renderToStaticMarkup} from 'react-dom/server';import {build} from 'esbuild';
import {historyPickups,isFinishedPickup,readableHistoryItems,retainOlderHistoryOnArrival} from '../src/services/pickupOrderViews.ts';
import {pickupReminderDue,pickupReminderNextCheck,schedulePickupReminder} from '../src/services/pickupReminder.ts';
import {createNotificationInbox,notificationLedgerKey} from '../src/services/notificationInbox.ts';import {createPickupApi,pickupStatus} from '../src/pickup/client.ts';
const row=(id,status='collected',user_id='owner')=>({id,status,user_id,delivery_type:'collection',shop_id:'shop',revision:1,total_price:25,payment_status:'unpaid',items:[{name:'Meal',quantity:1}]});
const artifact=await build({stdin:{contents:'export {ActiveOrderMiniTracker} from "./src/components/ActiveOrderMiniTracker";export {NotificationsScreen} from "./src/screens/NotificationsScreen";export {OrderAlertActionCard} from "./src/components/CustomerActionCards";',resolveDir:process.cwd()},bundle:true,write:false,platform:'node',format:'cjs',packages:'external'});
const mod={exports:{}};new Function('require','module','exports',artifact.outputFiles[0].text)(createRequire(import.meta.url),mod,mod.exports);
test('all terminal pickup states disappear from the mini tracker; active states remain',()=>{
 for(const status of ['collected','cancelled','completed','rejected','declined','delivered','pending','preparing','ready_for_pickup']){
  const html=renderToStaticMarkup(React.createElement(mod.exports.ActiveOrderMiniTracker,{orders:[row('one',status)],shops:[],currentScreen:'home',onOpenTracking(){}}));
  assert.equal(html.includes('Track'),!isFinishedPickup({status}),status);
 }
});
test('virtual clock schedules snooze without render dependency, and acknowledged or expired reminders do not repeat',()=>{
 const at=1000;const snooze=schedulePickupReminder(at);assert.equal(pickupReminderNextCheck(snooze,undefined,at),601000);
 assert.equal(pickupReminderDue(snooze,undefined,600999),false);assert.equal(pickupReminderDue(snooze,undefined,601000),true);
 assert.equal(pickupReminderDue({automaticShown:true},undefined,601001),false);assert.equal(pickupReminderNextCheck({acknowledged:true},1000,0),undefined);
 assert.equal(pickupReminderDue(snooze,undefined,1501000),false);
 const hook=readFileSync('src/hooks/usePickupReadyReminder.ts','utf8');assert.match(hook,/setTimeout\(\(\)=>refreshAcknowledgement/);assert.match(hook,/document.addEventListener\("visibilitychange",wake\)/);
});
test('older active rows never move into history; same-account contiguous arrivals preserve prior loaded pages',()=>{
 const previous=['a','b','c'].map(id=>row(id));const next=['x','a','b'].map(id=>row(id));const older=[row('d'),row('e')];
 assert.deepEqual(retainOlderHistoryOnArrival(previous,next,older,'owner').map(o=>o.id),['c','d','e']);
 assert.equal(retainOlderHistoryOnArrival(previous,[row('x','collected','other')],older,'owner'),null);
 assert.equal(retainOlderHistoryOnArrival(previous,[row('z'),row('y')],older,'owner'),null);
 assert.deepEqual(historyPickups([row('new','pending')],[row('older','pending'),row('closed')]).map(o=>o.id),['closed']);
});
test('closure reason is explicit only for one authoritative event; quantities never fabricated',()=>{
 const closed=row('one','cancelled');assert.equal(pickupStatus(closed), 'Pickup closed');assert.equal(pickupStatus(closed,[{kind:'merchant_rejected'}]),'Rejected');assert.equal(pickupStatus(closed,[{kind:'customer_cancelled'}]),'Cancelled');assert.equal(pickupStatus(closed,[{kind:'merchant_rejected'},{kind:'customer_cancelled'}]),'Pickup closed');
 for(const quantity of [0,-1,null,undefined,1.5,'1'])assert.equal(readableHistoryItems([{name:'Meal',quantity}]),null);
 assert.deepEqual(readableHistoryItems([{name:'Meal',quantity:2}]),['2x Meal']);
});
test('inbox loading, failure, empty and guest states are distinct; confirmed device registration retry is honest',()=>{
 const render=extra=>renderToStaticMarkup(React.createElement(mod.exports.NotificationsScreen,{notifications:[],onBack(){},onRead(){},onDelete(){},onRetry(){},...extra}));
 assert.match(render({loading:true}),/Checking alerts/);assert.doesNotMatch(render({loading:true}),/No alerts yet/);assert.match(render({error:true}),/load alerts/);assert.doesNotMatch(render({error:true}),/No alerts yet/);assert.match(render({}),/No alerts yet/);assert.match(render({signedIn:false}),/Sign in to see/);
 const card=renderToStaticMarkup(React.createElement(mod.exports.OrderAlertActionCard,{activeCount:1,permission:'granted',onEnable(){},onDismiss(){}}));assert.match(card,/Retry connection/);assert.match(card,/not connected/);
});
test('two tabs reconcile same-account read/delete without crossing accounts',()=>{
 const map=new Map();const storage={getItem:key=>map.get(key)??null,setItem:(key,value)=>map.set(key,value)};const a=createNotificationInbox(storage),b=createNotificationInbox(storage);const events=[{id:'a',read:false},{id:'b',read:false}];
 a.mark('owner',['a'],'read');assert.equal(b.reconcile('owner',events)[0].read,true);assert.equal(b.reconcile('other',events)[0].read,false);b.mark('owner',['b'],'deleted');assert.equal(a.reconcile('owner',events).length,1);assert.ok(map.has(notificationLedgerKey('owner')));
});
test('generation-fenced device API does not send a request after asynchronous account switch',async()=>{
 let current=true,transport=0;const api=createPickupApi('https://fixture.example.test',async()=>{current=false;return 'fixture-token'},async()=>{transport++;return Response.json({success:true})});
 await assert.rejects(api.subscribe('installation','fixture-token',()=>current),/session changed/i);assert.equal(transport,0);
 current=true;await assert.rejects(api.revoke('installation',()=>current),/session changed/i);assert.equal(transport,0);
});
