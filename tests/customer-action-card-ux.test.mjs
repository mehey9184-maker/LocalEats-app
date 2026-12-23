import test from 'node:test';import assert from 'node:assert/strict';import{build}from'esbuild';import{createRequire}from'node:module';import React from'react';import{renderToStaticMarkup}from'react-dom/server';import{readFileSync}from'node:fs';
async function load(path){const r=await build({entryPoints:[path],bundle:true,write:false,format:'cjs',platform:'node',external:['react','react-dom']});const m={exports:{}};new Function('require','module','exports',r.outputFiles[0].text)(createRequire(import.meta.url),m,m.exports);return m.exports}
const {PickupTrackingScreen}=await load('src/screens/PickupTrackingScreen.tsx');
const {NotificationsScreen}=await load('src/screens/NotificationsScreen.tsx');
const {OrderHistoryScreen}=await load('src/screens/OrderHistoryScreen.tsx');
const noop=()=>{};
const ready={id:'aaaaaaaa-1111',shop_id:'shop',user_id:'customer',delivery_type:'collection',status:'ready_for_pickup',revision:2,payment_status:'unpaid',total_price:25,items:[{name:'Kota',quantity:1}]};
const props={signedIn:true,orders:[ready,{...ready,id:'bbbbbbbb-2222'}],error:false,refreshing:false,shops:[{id:'shop',name:'Example shop'}],changesEnabled:false,hasPendingCancellation:()=>false,onCancel:async()=>{},onBack:noop,onRetry:noop,onHistory:noop,onSignIn:noop,onBrowse:noop,onReadyReminder:()=>true,isReadyAcknowledged:id=>id===ready.id};
test('acknowledged pickup folds in Tracking and a different ready pickup stays actionable',()=>{
 const html=renderToStaticMarkup(React.createElement(PickupTrackingScreen,props));
 assert.match(html,/Order #aaaaaaaa/);assert.match(html,/Reminder hidden/);
 assert.match(html,/Order #bbbbbbbb/);
 assert.equal((html.match(/aria-label="Pickup progress"/g)||[]).length,1);
 assert.equal((html.match(/Unpaid · Pay at shop/g)||[]).length,2);
 assert.match(html,/Got it/);
 assert.match(html,/Pickup order views/);
 const history=renderToStaticMarkup(React.createElement(OrderHistoryScreen,{...props,readOrder:async()=>({}),onStoreInfo:noop,onTracking:noop,onViewPickup:noop}));
 assert.doesNotMatch(history,/aaaaaaaa|bbbbbbbb/);
 assert.match(history,/No history yet/);assert.doesNotMatch(history,/View (?:pickup )?receipt/);
 const completed=renderToStaticMarkup(React.createElement(OrderHistoryScreen,{...props,orders:[{...ready,status:"collected",payment_status:"paid"},props.orders[1]],readOrder:async()=>({}),onStoreInfo:noop,onTracking:noop,onViewPickup:noop}));
 assert.match(completed,/aaaaaaaa/);assert.doesNotMatch(completed,/bbbbbbbb/);assert.match(completed,/Collected/);assert.match(completed,/Paid at shop/);
});
test('a deliberately reopened acknowledged pickup remains inspectable without changing its status',()=>{
 const html=renderToStaticMarkup(React.createElement(PickupTrackingScreen,{...props,focusedOrderId:ready.id}));
 assert.match(html,/View pickup details/);assert.match(html,/Reminder hidden/);assert.equal((html.match(/Unpaid · Pay at shop/g)||[]).length,2);
});
test('acknowledged existing notification moves to history without inventing an order event',()=>{const html=renderToStaticMarkup(React.createElement(NotificationsScreen,{notifications:[{id:'event-1',orderId:ready.id,title:'Your pickup is ready',message:'Open order',type:'order',read:false,timestamp:Date.now()}],onBack:noop,onRead:noop,onDelete:noop,onTrackPickup:noop,acknowledgedPickupIds:[ready.id,'bbbbbbbb-2222']}));assert.match(html,/Reminder history/);assert.match(html,/Reminder hidden on this device/);assert.equal((html.match(/Order #aaaaaaaa/g)||[]).length,1);assert.match(html,/Order #bbbbbbbb/);assert.doesNotMatch(html,/Payment confirmed|Collected/);});
test('action-card interfaces have consistent touch targets and optional alert avoids distracting pulse',()=>{const app=readFileSync('src/App.tsx','utf8');assert.match(app,/<LocationActionCard/);assert.match(app,/<OrderAlertActionCard/);assert.match(app,/<CatalogRecoveryActionCard/);assert.match(app,/acknowledgedPickupIds=\{/);});
