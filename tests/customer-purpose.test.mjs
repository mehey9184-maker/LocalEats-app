import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {build} from 'esbuild';
import {createRequire} from 'node:module';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
const read=p=>readFileSync(p,'utf8');
async function load(path){const r=await build({entryPoints:[path],bundle:true,write:false,format:'cjs',platform:'node',external:['react','react-dom']});const m={exports:{}};new Function('require','module','exports',r.outputFiles[0].text)(createRequire(import.meta.url),m,m.exports);return m.exports}
const app=read('src/App.tsx');
const discover=()=>app.slice(app.indexOf('function DiscoverScreen('),app.indexOf('function AddressPicker('));
test('Discover is food-focused and no longer renders a second map or fabricated promotions',()=>{
 assert.doesNotMatch(discover(),/Chef's Selection|auto-apply discounts|Math\.random|DiscoverMapCanvas|\/\/ close ternary/);
 assert.match(discover(),/DiscoverMealsScreen/);
});
test('QR scanner only opens verified catalogue shop links, no demo discount or contact fiction',()=>{
 assert.doesNotMatch(app,/LOCALEATS10|\+27 12 345 6789|\+27123456789|QR Code Tester \(Simulation\)/);
 assert.match(app,/resolveMenuFlyer/);
 assert.match(app,/Contact number unavailable/);
});
test('profile does not mount the address map until the optional editor is requested',()=>{
 assert.match(app,/showOptionalAddress\s*&&\s*\(/);
});
test('finished notification is historical and does not offer tracking',async()=>{
 const {NotificationsScreen}=await load('src/screens/NotificationsScreen.tsx');
 const html=renderToStaticMarkup(React.createElement(NotificationsScreen,{notifications:[{id:'event',orderId:'old-order',type:'order',title:'Your pickup is ready',message:'Collect now',read:true}],pickupOrders:[{id:'old-order',delivery_type:'collection',status:'collected'}],onTrackPickup:()=>{},onViewOrderHistory:()=>{},onBack:()=>{},onRead:()=>{},onDelete:()=>{}}));
 assert.match(html,/Pickup collected/);
 assert.doesNotMatch(html,/Your pickup is ready|Collect now|Track pickup/);
 assert.match(html,/View order history/);
});
test('customer settings is not a second Orders or merchant dashboard',()=>{
 const settings=read('src/screens/SettingsScreen.tsx');
 assert.doesNotMatch(settings,/Past orders, receipts &amp; quick re-orders|Past orders, receipts & quick re-orders/);
 assert.match(app,/onShopDashboard=\{(?:\s*userProfile|\s*\()/);
});
test('Discover filters published, available menu items across shops without inventing data',async()=>{
 const {discoverMeals,resolveMenuFlyer}=await load('src/services/customerDiscovery.ts');
 const shops=[{id:'shop-one',name:'Corner Kitchen',menu:[{id:'1',name:'Chicken Kota',price:25,category:'Main course'},{id:'2',name:'Cola',price:12,category:'Drinks',is_available:false},{id:'3',name:'Invalid',price:NaN}]},{id:'shop-two',name:'Street Food',menu:[{id:'1',name:'Orange drink',price:10,category:'Drinks'}]}];
 assert.deepEqual(discoverMeals(shops,'chicken','All').map(x=>x.item.name),['Chicken Kota']);
 assert.deepEqual(discoverMeals(shops,'','Drinks').map(x=>x.item.name),['Orange drink']);
 assert.equal(discoverMeals(shops,'','All').length,2);
 assert.equal(resolveMenuFlyer('https://www.localeatssa.co.za/?shopId=shop-one',shops),'shop-one');
 assert.equal(resolveMenuFlyer('shop-two',shops),'shop-two');
 assert.equal(resolveMenuFlyer('https://other.example/?shopId=shop-one',shops),null);
 assert.equal(resolveMenuFlyer('shop',shops),null);
});
test('Discover initially renders twelve cards and no map, including honest browse-only labels',async()=>{
 const {DiscoverMealsScreen}=await load('src/screens/DiscoverMealsScreen.tsx');
 const shop={id:'shop-test',name:'Example kitchen',rating:0,category:'Street food',menu:Array.from({length:40},(_,i)=>({id:String(i),name:'Meal '+i,price:25,category:'Main course',image:''}))};
 const html=renderToStaticMarkup(React.createElement(DiscoverMealsScreen,{shops:[shop],onHome:()=>{},onExplore:()=>{},onSelectShop:()=>{},onScanFlyer:()=>{},loadingShops:false,isOnline:true}));
 assert.equal((html.match(/<article/g)||[]).length,12);
 assert.match(html,/40 meals/);
 assert.match(html,/Meal results pages/);assert.match(html,/1–12 of 40/);
 assert.match(html,/Location needed · Browse only/);
 assert.doesNotMatch(html,/Chef.s Selection|Leaflet|10% Off|Top Rated|Fresh/);
});
test('reviews and location-dependent catalogue refresh only when they have work',()=>{
 assert.match(app,/if\(activeTab!=="reviews"\|\|reviewsRequested\.current\|\|!isOnline\)return;/);
 assert.match(app,/reviewsRequested\.current=true;\s*void fetchReviews\(\)/);
 assert.match(app,/setUserLocation\(previous=>previous\?\.lat===position\.coords\.latitude && previous\?\.lng===position\.coords\.longitude \? previous/);
 const helper=read('src/lib/firebase.ts');
 assert.match(helper,/code !== "failed-precondition"\) throw e/);
});
test('pickup-only map never requests all rider profiles or subscribes to rider updates',()=>{
 const map=app.slice(app.indexOf('function ExploreScreen('));
 assert.doesNotMatch(map,/rider_profiles|explore-map-riders-realtime/);
 assert.match(map,/activeProximityRiders=\{\[\]\}/);
 assert.doesNotMatch(map,/riderCount=\{/);
});
test('shop menu does not query legacy user order counts for a dormant delivery promotion',()=>{
 const store=app.slice(app.indexOf('function StoreInfoScreen('),app.indexOf('function ExploreScreen('));
 assert.doesNotMatch(store,/fetchUserOrderCount|Cash on Arrival Available|isCashTrustActive|absolute confidence/);
});
