import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {build} from 'esbuild';import {createRequire} from 'node:module';
import React from 'react';import {renderToStaticMarkup} from 'react-dom/server';
const app=readFileSync('src/App.tsx','utf8'),profile=app.slice(app.indexOf('function ProfileScreen('),app.indexOf('function ProfileScreen(')+28000);
const pickup=readFileSync('src/screens/PickupTrackingScreen.tsx','utf8');
const settings=readFileSync('src/screens/SettingsScreen.tsx','utf8');
const card=readFileSync('src/components/ShopCard.tsx','utf8');
const discover=readFileSync('src/screens/DiscoverMealsScreen.tsx','utf8');
async function load(path){const b=await build({entryPoints:[path],bundle:true,write:false,platform:'node',format:'cjs',packages:'external'});let m={exports:{}};new Function('require','module','exports',b.outputFiles[0].text)(createRequire(import.meta.url),m,m.exports);return m.exports}
const {ActiveOrderMiniTracker}=await load('src/components/ActiveOrderMiniTracker.tsx');
const order={id:'ready-1',shop_id:'shop-a',delivery_type:'collection',status:'ready_for_pickup'};
const render=screen=>renderToStaticMarkup(React.createElement(ActiveOrderMiniTracker,{currentScreen:screen,orders:[order],shops:[{id:'shop-a',name:'My-Kota'}],onOpenTracking:()=>{}}));
test('Discover does not obscure controls with floating order panel; Home retains the real tracker',()=>{assert.equal(render('discover'),'');assert.match(render('home'),/My-Kota/)});
test('screen route container does not wait for an invisible exit animation',()=>{const start=app.indexOf('key={checkoutBackground}');assert.ok(start>=0);const s=app.slice(start-100,start+400);assert.doesNotMatch(s,/mode="wait"|opacity:0/);assert.match(s,/initial=\{reduceScreenMotion \? false/);});
test('Home central guidance removes repeated detailed location text on each unknown-distance card',()=>{assert.match(app,/locationGuidanceVisible=\{!userLocation\}/);assert.match(card,/const centralLocation = locationUnknown && \(locationGuidanceVisible \|\| !orderingEnabled\)/);assert.match(card,/browseOnly && !centralLocation/);assert.match(card,/Location needed to order/);});
test('pickup acknowledgement says what it does, never asserts collection or payment',()=>{assert.match(pickup,/Got it/);assert.match(pickup,/Pickup and payment are unchanged/);assert.match(pickup,/onReadyReminder\?\.\(order.id,'acknowledge'/);});
test('unfunded reward tier is not inferred from loaded order count',()=>{assert.doesNotMatch(profile,/Bronze Tier|Silver Tier|Gold VIP Tier|more to Silver/);assert.match(profile,/Rewards are not active yet/);});
test('denied alerts give settings recovery not an enable promise',()=>{assert.match(settings,/Allow notifications in your browser or device settings/);assert.match(settings,/permission === "denied" \? "Check permission"/);});
test('Discover retains exact price and browse-only flow while keeping actual food hero',()=>{assert.match(discover,/imageWidth=\{singleMeal\?600:320\}/);assert.match(discover,/item.price.toFixed\(2\)/);assert.match(discover,/Location needed · Browse only/);assert.match(discover,/View menu/);});
test('navigation and Home guidance small labels use a clearer existing font weight',()=>{
 const nav=readFileSync('src/components/BottomNavigation.tsx','utf8'),css=readFileSync('src/components/homePolish.css','utf8');
 assert.match(nav,/text-\[11px\] sm:text-xs font-semibold/);
 assert.match(css,/font-size:13px;line-height:1.45;margin-top:3px;font-weight:500/);
 assert.match(profile,/text-xs font-medium text-slate-600 dark:text-slate-300/);
});
test('shop card uses bounded separate overlay columns and wraps long names',()=>{
 assert.match(card,/right-\[calc\(50%\+4px\)\]/);
 assert.match(card,/left-\[calc\(50%\+4px\)\]/);
 assert.match(card,/\[overflow-wrap:anywhere\]">\{shop.name\}/);
 assert.match(card,/grid-cols-\[minmax\(0,1fr\)_minmax\(0,1fr\)\]/);
});
test('meal names and prices occupy distinct columns and remain readable',()=>{
 assert.match(discover,/grid-cols-\[minmax\(0,1fr\)_auto\] items-start gap-x-2/);
 assert.match(discover,/text-right \[overflow-wrap:anywhere\] text-\[15px\]/);
 assert.match(discover,/\[overflow-wrap:anywhere\]">\{item.name\}/);
});
