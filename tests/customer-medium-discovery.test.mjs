import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const app=readFileSync('src/App.tsx','utf8');
const section=(from,to)=>app.slice(app.indexOf(from),app.indexOf(to,app.indexOf(from)));
const home=section('function HomeScreen','function QRScannerModal');
const map=app.slice(app.indexOf('function ExploreScreen'));
const scanner=section('function QRScannerModal','function ShopCardSkeleton');
test('F4-M01/F7-M03 Nearby uses actual known radius and does not silently remain selected without GPS',()=>{
 assert.match(home,/matchesCategory = isWithinPickupArea\(shop\)/);
 assert.match(map,/matchesCategory = isWithinPickupArea\(shop\)/);
 assert.match(map,/if\(!userLocation\)[\s\S]*?setMaxDistance\(null\)/);
});
test('F4-M02 Halal not inferred from arbitrary prose',()=>assert.doesNotMatch(home,/shopText\.includes\("halal"\)/));
test('F4-M03/F4-M04 recent search is account scoped, validated and keyboard operable',()=>{
 assert.match(home,/readRecentSearchTerms/);
 assert.match(home,/recentSearchOwner/);
 assert.doesNotMatch(home,/onMouseDown=/);
});
test('F5-M01 location request has single flight, visible checking',()=>{
 assert.match(app,/locationRequestInFlight\.current\)return/);
 assert.match(home,/<LocationActionCard[^>]*checking=\{locationChecking\}/);
});
test('F5-M02 invalid listing retains completeness signal',()=>{
 assert.match(readFileSync('src/services/customerPickup.ts','utf8'),/incompleteListing/);
 assert.match(readFileSync('src/services/nearbyCatalogCache.ts','utf8'),/catalog\.incompleteListing/);
});
test('F6-M01 real Discover failure includes retry',()=>{
 assert.match(app,/<DiscoverScreen[\s\S]*?fetchError=\{fetchError\}/);
 assert.match(readFileSync('src/screens/DiscoverMealsScreen.tsx','utf8'),/Retry menus/);
});
test('F6-M02/F6-M03 QR one shot + accessible dialog and keyboard submit',()=>{
 assert.match(scanner,/acceptedScan\.current/);
 assert.match(scanner,/role="dialog"/);
 assert.match(scanner,/aria-modal="true"/);
 assert.match(scanner,/aria-label="Close menu scanner"/);
 assert.match(scanner,/onSubmit=/);
});
test('F7-M01 explicit map focus, no false centering toast',()=>{
 assert.match(map,/focusRevision/);
 assert.doesNotMatch(map,/toast\.success\("Centering on your location"\)/);
});
test('F7-M02 map pin does not invent missing merchant coordinates',()=>{
 assert.doesNotMatch(readFileSync('src/components/MapComponents.tsx','utf8'),/shop\.latitude \|\| -25\.9964/);
});
test('F7-M04 offline list is names-only',()=>assert.match(map,/<OfflineShopDirectory/));
test('F7-M05 map open filter uses known hours',()=>assert.match(map,/getMapShopStatus\(shop\)/));
test('F7-M06 legacy quick reorder must not claim unconditional addition',()=>assert.doesNotMatch(map,/toast\.success\(`Reordered/));
test('F4-M03 corrupt history fails safely and another account sees no terms',async()=>{
 const {normalizedRecentSearchTerms,readRecentSearchTerms,writeRecentSearchTerms}=await import('../src/services/recentSearchTerms.ts');
 const m=new Map();const storage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};
 assert.deepEqual(normalizedRecentSearchTerms([null,42,' Kota ','kota','Braai']),['Kota','Braai']);
 assert.deepEqual(normalizedRecentSearchTerms({value:'other'}),[]);
 writeRecentSearchTerms('account-a',storage,['kota','braai']);
 assert.deepEqual(readRecentSearchTerms('account-a',storage),['kota','braai']);
 assert.deepEqual(readRecentSearchTerms('account-b',storage),[]);
 assert.deepEqual(readRecentSearchTerms(undefined,storage),[]);
 m.set('localeats:recent-searches:v2:account-a','{');
 assert.deepEqual(readRecentSearchTerms('account-a',storage),[]);
});
test('F5-M02 invalid catalog rows cannot enter complete cache',async()=>{
 const {createNearbyCatalogReader}=await import('../src/services/nearbyCatalogCache.ts');
 let reads=0;
 const reader=createNearbyCatalogReader({shops:async()=>{reads++;return {shops:[{id:'ok'}],incompleteListing:true};},menu:async()=>({menu_items:[]})},shop=>shop);
 const point={lat:-26.1,lng:28.1};
 assert.equal((await reader(point)).incomplete,true);
 assert.equal((await reader(point)).incomplete,true);
 assert.equal(reads,2);
});
test('F7-M02 valid zero coordinates are retained and unknown coordinates excluded',async()=>{
 const {verifiedShopPoint}=await import('../src/services/mapShopFacts.ts');
 assert.deepEqual(verifiedShopPoint({latitude:0,longitude:0}),{lat:0,lng:0});
 for(const shop of [{latitude:undefined,longitude:10},{latitude:NaN,longitude:20},{latitude:100,longitude:1}])assert.equal(verifiedShopPoint(shop),null);
});
test('F7-M05 unknown hours do not imply an open map shop',async()=>{
 const {mapShopStatus}=await import('../src/services/mapShopFacts.ts');
 const open={isOpen:true,message:'Open Now'};
 assert.deepEqual(mapShopStatus({},open),{isOpen:false,message:'Hours unavailable'});
 assert.deepEqual(mapShopStatus({opening_time:'bad',closing_time:'17:00'},open),{isOpen:false,message:'Hours unavailable'});
 assert.equal(mapShopStatus({opening_time:'08:00',closing_time:'17:00'},open),open);
 const away={isOpen:false,message:'Away / Not Accepting Orders'};
 assert.equal(mapShopStatus({},away),away);
});
test('F4-M05 favourites commit only from current-account hosted confirmed result',()=>{
 const favorites=section('const favoriteSaveLock','// One real-location acquisition path');
 assert.match(favorites,/captured\.current\(\)/);
 assert.match(favorites,/await hostedProfileRequest/);
 assert.match(favorites,/result\?\.favorites/);
 assert.doesNotMatch(favorites,/FirestoreService\.(followShop|unfollowShop)|upsertProfileWithRPC/);
 assert.match(favorites,/Favourites were not confirmed/);
});
