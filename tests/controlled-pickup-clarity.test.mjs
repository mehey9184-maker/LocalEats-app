import test from 'node:test';
import assert from 'node:assert/strict';
import { pickupCartIntent, assertPickupItemQuantities } from '../src/services/pickupMapping.ts';
import { attachCartUnits, captureSubmittedUnits, removeSubmittedUnits, savedPickupRetrySummary, restorePickupCart } from '../src/services/pickupCartRules.ts';
import { formatPickupHistoryDate } from '../src/services/pickupOrderViews.ts';
const meal={id:'meal',shopId:'shop',name:'Test meal',image:'',price:25,quantity:1};
const intent=(cart)=>pickupCartIntent(cart,{lat:0,lng:0},'Example','0712345678','cash');
test('authoritative quote and persisted order cannot omit or change a selected quantity',()=>{
 const expected=intent([{...meal,quantity:2}]);
 assert.doesNotThrow(()=>assertPickupItemQuantities(expected.items,[{menu_item_id:'meal',quantity:2}]));
 for(const lines of [[{menu_item_id:'meal',quantity:1}],[{menu_item_id:'different',quantity:2}],[{menu_item_id:'meal',quantity:1},{menu_item_id:'meal',quantity:1}],[]])assert.throws(()=>assertPickupItemQuantities(expected.items,lines),/items or quantities/);
});
test('successful original attempt clears only the units included, leaving later additions and replacement baskets',()=>{
 const original=attachCartUnits([], [meal]);
 const submitted=captureSubmittedUnits(original,intent(original));assert.equal(submitted.length,1);
 const restored=attachCartUnits([],restorePickupCart(original).items);assert.deepEqual(captureSubmittedUnits(restored,intent(restored)),submitted);
 const edited=attachCartUnits(original,[{...meal,quantity:2},{...meal,id:'chips'}]);
 const remaining=removeSubmittedUnits(edited,submitted);
 assert.deepEqual(remaining.map(({id,quantity})=>({id,quantity})),[{id:'meal',quantity:1},{id:'chips',quantity:1}]);
 assert.equal(removeSubmittedUnits(remaining,submitted).length,2);
 const replacement=attachCartUnits([], [meal]);assert.deepEqual(removeSubmittedUnits(replacement,submitted),replacement);
 const unrelated=attachCartUnits([], [{...meal,shopId:'different'}]);assert.deepEqual(removeSubmittedUnits(unrelated,submitted),unrelated);
});
test('retry summary uses exact frozen request, not current cart or newer quote',()=>{
 const original={...intent([meal]),consent:{currency:'ZAR',total_minor:2500}};
 const summary=savedPickupRetrySummary(original);assert.equal(summary.count,1);assert.equal(summary.totalMinor,2500);
 assert.equal(savedPickupRetrySummary({...original,items:[{menu_item_id:'meal',quantity:0}]}),null);
});
test('South African pickup date is not dependent on device time zone',()=>{
 assert.match(formatPickupHistoryDate('2026-12-26T15:02:00Z',new Date('2026-12-26T16:00:00Z'),'en-ZA'),/17:02/);
});
import {createPickupStageObserver,acceptedPickupStatusAlerts} from '../src/services/pickupStageAlerts.ts';
test('foreground verified stage alerts are distinct, once only and account scoped',()=>{
 const observer=createPickupStageObserver('owner');
 const row={id:'fixture',user_id:'owner',delivery_type:'collection',status:'pending'};
 assert.deepEqual(observer([row]),[]);
 assert.deepEqual(observer([{...row,status:'preparing'}]),[{orderId:'fixture',stage:'accepted'}]);
 assert.deepEqual(observer([{...row,status:'pending'}]),[]);
 assert.deepEqual(observer([{...row,status:'preparing'}]),[]);
 assert.deepEqual(observer([{...row,status:'ready_for_pickup'}]),[{orderId:'fixture',stage:'ready'}]);
 assert.deepEqual(observer([{...row,status:'ready_for_pickup'}]),[]);
 assert.deepEqual(observer([{...row,user_id:'foreign',status:'preparing'}]),[]);
 const [alert]=acceptedPickupStatusAlerts('owner',[{...row,status:'preparing'},{...row,id:'foreign',user_id:'foreign',status:'preparing'}]);
 assert.equal(alert.title,'Your order has been accepted');assert.equal(alert.data.pickupStage,'accepted');
 assert.deepEqual(acceptedPickupStatusAlerts('owner',[{...row,status:'ready_for_pickup'}]),[]);
});
