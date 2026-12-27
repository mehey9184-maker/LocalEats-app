import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {observeRootUpdate,CHECK_PAGE_BUILD} from "../src/services/appUpdate.ts";
import {getInstallInstructions} from "../src/services/installInstructions.ts";
import {createApprovedShopReadCache} from "../src/services/approvedShopReadCache.ts";
import {createPublicBrowseCatalogReader} from "../src/services/publicBrowseCatalog.ts";
import {createNearbyCatalogReader} from "../src/services/nearbyCatalogCache.ts";
const read=path=>readFileSync(path,"utf8"),origin="https://isolated.invalid";
test("F18-M01 existing root controller can prove page is behind before observer mounts",async()=>{
 const worker={scriptURL:origin+"/sw.js",postMessage(_,[port]){port.postMessage({type:CHECK_PAGE_BUILD,current:false})}};
 const c=Object.assign(new EventTarget(),{controller:worker});const values=[];
 let signal;const observed=new Promise(resolve=>{signal=resolve;});
 const stop=observeRootUpdate(c,origin,["/assets/entry-abcdefgh.js"],v=>{values.push(v);if(v===true)signal(true);});
 let timer;
 try {
   // Wait for the actual MessageChannel result, not scheduler-dependent 25ms.
   const deadline=new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error("Worker mismatch was not proved within the observer deadline")),1800);});
   assert.equal(await Promise.race([observed,deadline]),true);
   assert.deepEqual(values,[false,true]);
 }finally{clearTimeout(timer);stop();}
});
test("F18-M03 install guidance is conditional rather than a browser promise",()=>{
 for(const ua of ["Android Chrome/130","Windows Chrome/130","Windows Edg/130","iPhone Safari/605","Macintosh Version/17.2 Safari/605"]){
   assert.match(getInstallInstructions(ua,1).join(" "),/if (?:you|offered|available|shown)/i);
 }
 assert.equal(getInstallInstructions("Unknown Browser"),null);
});
test("F19-M04 explicit invalidation detaches old directory read and prevents stale cache overwrite",async()=>{
 let resolveOld,calls=0;
 const cache=createApprovedShopReadCache(()=>++calls===1?new Promise(r=>{resolveOld=r}):Promise.resolve({shops:[{id:"new"}]}));
 const old=cache.read();cache.invalidate();const newer=cache.read();resolveOld({shops:[{id:"old"}]});
 assert.equal((await newer).shops[0].id,"new");assert.equal((await cache.read()).shops[0].id,"new");await old;assert.equal(calls,2);
});
for(const mode of ["browse","nearby"])test("F19-M04 forced "+mode+" reader uses fresh generation",async()=>{
 let resolveOld,calls=0;
 const source={shops:()=>++calls===1?new Promise(r=>{resolveOld=r}):Promise.resolve({shops:[{id:"new",is_active:true}]}),menu:async()=>({menu_items:[]})};
 const map=(shop)=>shop;
 const reader=mode==="browse"?createPublicBrowseCatalogReader(source,map):createNearbyCatalogReader(source,map);
 const call=force=>mode==="browse"?reader({force}):reader({lat:-26,lng:28},{force});
 const old=call(false);const newer=call(true);resolveOld({shops:[{id:"old",is_active:true}]});
 assert.equal((await newer).shops[0].id,"new");await old;assert.equal((await call(false)).shops[0].id,"new");assert.equal(calls,2);
});
test("F19-M02 cart adds use only preference-aware vibration",()=>{
 const app=read("src/App.tsx"),cart=app.slice(app.indexOf("const addToCart ="),app.indexOf("const removeFromCart"));
 assert.doesNotMatch(cart,/navigator\.vibrate/);assert.match(cart,/triggerHaptic\(\[50, 30, 50\],\s*"cart_animation"\)/);
});
test("F19-M01 Profile and Map list use element memory",()=>{
 const app=read("src/App.tsx");assert.match(app,/useRememberedElementScroll\("profile"\)/);assert.match(app,/useRememberedElementScroll\("explore-list"\)/);
});
test("F19-M05 Map list loading is neutral, never shows a fabricated count",()=>{
 const app=read("src/App.tsx"),list=app.slice(app.indexOf("Gorgeous, Premium Responsive Shop List Layout"),app.indexOf("Gorgeous, Premium Responsive Shop List Layout")+4500);
 assert.doesNotMatch(list,/ShopCardSkeleton|Array.from\(\{ length: 4/);assert.match(list,/loadingShops[\s\S]*?ScreenSkeleton/);
});
test("F20-M02 historical unverified order-success has no active branch or type",()=>{
 assert.doesNotMatch(read("src/App.tsx"),/OrderSuccessScreen|currentScreen === "order-success"/);
 assert.doesNotMatch(read("src/types.ts"),/'order-success'/);
});
test("F19-M03 mounted offline directory schedules expiry and visibility refresh",()=>{
 const component=read("src/components/OfflineShopDirectory.tsx");
 assert.match(component,/setTimeout/);assert.match(component,/visibilitychange/);assert.match(component,/OFFLINE_DIRECTORY_TTL_MS/);
});
test("F20-M01 null and completed prompts are rechecked only on new candidate or bounded reentry",async()=>{
 const {canReadMealReview}=await import("../src/services/pickupMealReview.ts");
 const last={key:"customer:one|two",at:1000,entry:2};
 assert.equal(canReadMealReview(null,last.key,2,false,1000),true);
 assert.equal(canReadMealReview(last,last.key,2,false,999999),false,"history polling cannot retry");
 assert.equal(canReadMealReview(last,last.key,3,false,1001),false,"immediate refocus cannot retry");
 assert.equal(canReadMealReview(last,last.key,3,false,301000),true,"new reentry after backoff asks authority");
 assert.equal(canReadMealReview(last,last.key,3,true,301000),false,"later prompt retained");
 assert.equal(canReadMealReview(last,"customer:one|two|three",2,false,1001),true,"new collected candidate can recheck");
});
