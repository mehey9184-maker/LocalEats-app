import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const app=readFileSync("src/App.tsx","utf8");
test("startup never invents navigation, shops or identity",()=>{
 const html=readFileSync("index.html","utf8").split('<div id="root">')[1].split('<script type="module"')[0];
 assert.doesNotMatch(html,/startup-(location|cards|nav|header)/);
 const shell=readFileSync("src/components/AppSkeletonLoader.tsx","utf8");
 assert.doesNotMatch(shell,/<header|<section|\[0,\s*1,\s*2\]|userProfile/);
 assert.match(shell,/Checking your account/);
});
test("catalog loading stays inside actual Home layout",()=>{
 assert.doesNotMatch(app,/if \(homeSkeletonVisible\) \{/);
 assert.match(app,/homeSkeletonVisible\s*\?\s*<CatalogLoadingCard/);
});
test("explicit choices are never overwritten on mount or checkout",()=>{
 assert.doesNotMatch(app,/onConfirm=\{\(\) => \{setOrderAgainEnabled\(true\)/);
 assert.doesNotMatch(app,/safeLocalStorageSet\("dark_mode", String\(isDarkMode\)\)/);
 assert.doesNotMatch(app,/safeLocalStorageSet\("data_saver_enabled", String\(dataSaverEnabled\)\)/);
 assert.doesNotMatch(app,/safeLocalStorageSet\("order_again_enabled", String\(orderAgainEnabled\)\)/);
});
test("repeat purchase uses verified collection history and never fabricates menu products",()=>{
 assert.doesNotMatch(app,/originalMenuItem \|\| \{/);
 assert.match(app,/currentPickupHistory\?\.orders/);
 assert.match(app,/buildOrderAgainSuggestions/);
});
import { resolveCustomerPreference, buildOrderAgainSuggestions } from "../src/services/customerDefaults.ts";
test("explicit false and true beat adaptive defaults",()=>{
 assert.equal(resolveCustomerPreference("false",true),false);
 assert.equal(resolveCustomerPreference("true",false),true);
 assert.equal(resolveCustomerPreference(null,true),true);
 assert.equal(resolveCustomerPreference(null,false),false);
});
test("only owned, paid, collected pickup lines matching current available items can be suggested",()=>{
 const menuItem={id:"meal",name:"Current meal",price:32.5,is_available:true};
 const order={user_id:"u",shop_id:"shop",delivery_type:"collection",status:"collected",payment_status:"paid",items:[{menu_item_id:"meal",quantity:2,unit_price:25},{menu_item_id:"missing",quantity:9}]};
 const shops=[{id:"shop",name:"Kitchen",menu:[menuItem,{id:"hidden",is_available:false,price:2}]}];
 const result=buildOrderAgainSuggestions("u",[order,{...order,user_id:"other"},{...order,status:"ready"},{...order,payment_status:"unpaid"},{...order,items:[{menu_item_id:"hidden",quantity:3}]}],shops);
 assert.deepEqual(result,[{menuItem,shopId:"shop",shopName:"Kitchen",count:2}]);
 assert.deepEqual(buildOrderAgainSuggestions(undefined,[order],shops),[]);
 assert.deepEqual(buildOrderAgainSuggestions("u",[order],[]),[]);
});
test("first visit is light regardless of device dark preference; existing choice wins",()=>{
 const html=readFileSync("index.html","utf8");
 const hook=readFileSync("src/hooks/useCustomerPreference.ts","utf8");
 assert.doesNotMatch(html,/#startup-shell:not\(\[data-theme\]\)/);
 assert.match(hook,/kind\s*===\s*"theme"\s*\?\s*false/);
 assert.match(app,/<CustomerHeaderActions/);
 assert.match(readFileSync("src/components/CustomerHeaderActions.tsx","utf8"),/<CustomerThemeButton/);
});
test("preferences use one accessible switch pattern and loading has truthful feedback",()=>{
 const settings=readFileSync("src/screens/SettingsScreen.tsx","utf8");
 const loader=readFileSync("src/components/AppSkeletonLoader.tsx","utf8");
 assert.match(settings,/function PreferenceSwitch/);
 assert.doesNotMatch(settings,/type="checkbox" aria-label=\{label\}/);
 assert.match(loader,/le-loading-track/);
 assert.match(loader,/Browse menus as they appear/);
 assert.doesNotMatch(loader,/aspect-\[16\/10\]/);
});
