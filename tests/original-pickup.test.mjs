import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {retryPickupDiscovery,requireRealLocation,mapPickupShop,isOutsidePickupArea,isWithinPickupArea,pickupCartIntent,blockPickupSubmission} from '../src/services/pickupMapping.ts';
const point={lat:-25.98,lng:28.2};
const item={id:'real-menu',shopId:'real-shop',name:'Item',quantity:2,price:0.01,image:''};

test('pickup instructions survive as bounded server notes without client prices',()=>{
 const intent=pickupCartIntent([{...item,specialInstructions:'  No atchar  '}],point,'Test','0712345678','cash');
 assert.deepEqual(intent.items,[{menu_item_id:item.id,quantity:2,notes:'No atchar'}]);
 assert.throws(()=>pickupCartIntent([{...item,specialInstructions:'x'.repeat(501)}],point,'Test','0712345678','cash'),/500/);
 assert.throws(()=>pickupCartIntent([{...item,quantity:21}],point,'Test','0712345678','cash'),/20/);
});

test('different instructions for one menu item retain their quantity labels in one server line',()=>{
 const intent=pickupCartIntent([{...item,quantity:1,specialInstructions:'No atchar'},{...item,quantity:2}],point,'Test','0712345678','cash');
 assert.deepEqual(intent.items,[{menu_item_id:item.id,quantity:3,notes:'1 ×: No atchar\n2 ×: No special instructions'}]);
 assert.throws(()=>pickupCartIntent([{...item,quantity:11},{...item,quantity:10}],point,'Test','0712345678','cash'),/20/);
});
test('discovery never substitutes coordinates and retains distant verified shops as browse-only',()=>{
 for(const p of [null,{lat:NaN,lng:28},{lat:100,lng:28}])assert.throws(()=>requireRealLocation(p));
 const outside=mapPickupShop({id:'s',name:'Shop',is_active:true,lat:point.lat,lng:point.lng,distance_km:4.1},[]);
 assert.equal(outside.distance,4.1);
 assert.equal(isOutsidePickupArea(outside),true);
 assert.equal(isWithinPickupArea(outside),false);
 const closed=mapPickupShop({id:'s',name:'Shop',is_active:false,lat:point.lat,lng:point.lng,distance_km:1},[]);
 assert.equal(closed.is_active,false);
 assert.equal(closed.isOpen,false);
 assert.deepEqual(closed.menu,[]);
 assert.throws(()=>mapPickupShop({id:'s',name:'Shop',is_active:null,lat:point.lat,lng:point.lng,distance_km:1},[]));
});
test('real API menus map to original shop cards without invented items or options',()=>{
 const shop={id:'s',name:'Shop',is_active:true,lat:point.lat,lng:point.lng,distance_km:2};
 assert.deepEqual(mapPickupShop(shop,[]).menu,[]);
 const mapped=mapPickupShop(shop,[{id:'m',name:'Real item',price:32.5,is_available:true},{id:'sold-out',is_available:false}]);
 assert.equal(mapped.menu.length,1);assert.equal(mapped.menu[0].price,32.5);assert.equal(mapped.distance,2);
 assert.deepEqual(mapped.menu[0].customizations,[]);
 assert.throws(()=>mapPickupShop(shop,[{id:'m',name:'Real',price:NaN,is_available:true}]));
});
test('quote sends IDs/quantities and pickup contact, never client prices',()=>{
 const intent=pickupCartIntent([item],point,'Test','0712345678','cash');
 assert.deepEqual(intent.items,[{menu_item_id:'real-menu',quantity:2}]);
 assert.equal(intent.delivery_type,'collection');assert.equal(intent.tip_amount,0);
 assert.equal(intent.customer_details.phone,'+27712345678');assert.ok(!JSON.stringify(intent).includes('0.01'));
});
test('invalid carts, contact and unsupported options cannot obtain a quote',()=>{
 for(const cart of [[],[item,{...item,shopId:'other'}],[{...item,quantity:0}],[{...item,selectedCustomizations:[{name:'Extra',price:5}]}]])
  assert.throws(()=>pickupCartIntent(cart,point,'Test','0712345678','cash'));
 assert.throws(()=>pickupCartIntent([item],point,'Test','bad','cash'));
});
test('submission remains blocked regardless of quote consent and original entry is retained',()=>{
 assert.throws(()=>blockPickupSubmission(),/not enabled/);
 const entry=readFileSync(new URL('../src/main.tsx',import.meta.url),'utf8');
 assert.match(entry,/import App from '.\/App.tsx'/);assert.doesNotMatch(entry,/PickupCustomerApp/);
 const checkout=readFileSync(new URL('../src/screens/CheckoutScreen.tsx',import.meta.url),'utf8');
 assert.match(checkout,/return <PickupCheckoutSheet/);
  assert.doesNotMatch(checkout,/processCheckout|FirestoreService|offline_orders_queue/);
 assert.match(checkout,/if \(!pickupOrderingEnabled\(\) \|\| quoteLock\.current\) return;/);
 const app=readFileSync(new URL('../src/App.tsx',import.meta.url),'utf8');
 assert.match(app,/readPickupCatalog\(userLocation,\{force:_force,onProgress:showVerifiedProgress\}\)/);assert.doesNotMatch(app,/setShops\(DEFAULT_FALLBACK_SHOPS\)/);
});

test('missing-location retry requests device location instead of reloading a catalog with null coordinates',()=>{
 let locations=0,reloads=0;
 retryPickupDiscovery(null,()=>locations++,()=>reloads++);
 assert.equal(locations,1);assert.equal(reloads,0);
 retryPickupDiscovery(point,()=>locations++,()=>reloads++);
 assert.equal(locations,1);assert.equal(reloads,1);
 assert.throws(()=>retryPickupDiscovery({lat:NaN,lng:0},()=>locations++,()=>reloads++));
 assert.equal(reloads,1);
});
