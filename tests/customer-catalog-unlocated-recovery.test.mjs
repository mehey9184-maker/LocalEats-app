import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createPublicBrowseCatalogReader} from "../src/services/publicBrowseCatalog.ts";
import {isUnlocatedPickupListing,mapPickupShop,isWithinPickupArea} from "../src/services/pickupMapping.ts";
import {createPublicMenuCache} from "../src/services/publicMenuCache.ts";
const located=id=>({id,name:id,is_active:false,lat:-26.01,lng:28.18,menu_revision:0});
test("unlocated approved test row is excluded before requesting its menu, not reported as a failed download",async()=>{
 let listingReads=0;const reads=[];const rows=[...Array.from({length:8},(_,i)=>located("shop-"+i)),{id:"test-no-pin",name:"Test shop",is_active:false,lat:null,lng:null,latitude:null,longitude:null}];
 const reader=createPublicBrowseCatalogReader({shops:async()=>{listingReads++;return {shops:rows}},menu:async id=>{reads.push(id);return {menu_items:[]}}},mapPickupShop,{excludeListing:isUnlocatedPickupListing});
 const result=await reader();assert.equal(result.shops.length,8);assert.equal(result.incomplete,false);
 assert.ok(result.shops.every(s=>s.distance===undefined&&!isWithinPickupArea(s)));
 assert.equal(reads.length,8);assert.ok(!reads.includes("test-no-pin"));
 await reader();assert.equal(listingReads,1);assert.equal(reads.length,8);
});
test("invalid coordinates never authorize ordering and malformed listings still fail",async()=>{
 for(const row of [{...located("x"),lat:NaN},{...located("x"),lng:181},{...located("x"),lat:"-26.01"}])assert.equal(isUnlocatedPickupListing(row),true);
 assert.equal(isUnlocatedPickupListing({...located("x"),is_active:undefined}),false);
 assert.equal(isUnlocatedPickupListing(null),false);
 const reader=createPublicBrowseCatalogReader({shops:async()=>({shops:[located("valid"),{id:"bad",is_active:null}]}),menu:async()=>({menu_items:[]})},mapPickupShop,{excludeListing:isUnlocatedPickupListing});
 assert.equal((await reader()).incomplete,true);
});
test("a genuine partial failure retries only the missing menu and preserves fresh versioned menus",async()=>{
 let fail=true,reads=[];const rows=[located("A"),located("B")];
 const cache=createPublicMenuCache(async id=>{reads.push(id);if(id==="B"&&fail)throw Error("offline");return {menu_items:[]}});
 const reader=createPublicBrowseCatalogReader({shops:async()=>({shops:rows}),menu:(id,_signal,revision)=>cache.read(id,undefined,revision)},mapPickupShop,{excludeListing:isUnlocatedPickupListing});
 assert.equal((await reader()).incomplete,true);fail=false;
 assert.equal((await reader()).incomplete,false);assert.deepEqual(reads.sort(),["A","B","B"]);
 const app=readFileSync("src/App.tsx","utf8"),service=readFileSync("src/services/customerPickup.ts","utf8");
 assert.match(app,/if\(fetchError==="Some pickup menus couldn’t load\. Showing the shops we could verify\."\)\{\s*void fetchShopsData\(\);\s*return;/);
 assert.match(service,/excludeListing:isUnlocatedPickupListing/);
});
