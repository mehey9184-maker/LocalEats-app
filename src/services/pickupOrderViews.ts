import type {PickupOrder} from "../pickup/client";
export function isFinishedPickup(order:PickupOrder){return ["collected","cancelled","completed","rejected","declined"].includes(order.status);}
export function isAcknowledgedReady(order:PickupOrder,isAcknowledged?:(id:string)=>boolean){return order.delivery_type==="collection"&&order.status==="ready_for_pickup"&&isAcknowledged?.(order.id)===true;}
export function trackingPickups(orders:PickupOrder[]|null,isAcknowledged?:(id:string)=>boolean,focusedOrderId?:string,justMovedId?:string|null){
 return (orders??[]).filter(o=>o.delivery_type==="collection"&&!isFinishedPickup(o)&&(!isAcknowledgedReady(o,isAcknowledged)||(o.id===focusedOrderId&&o.id!==justMovedId)));
}
export function historyPickups(recent:PickupOrder[]|null,older:PickupOrder[],isAcknowledged?:(id:string)=>boolean){
 const current=(recent??[]).filter(o=>o.delivery_type==="collection"&&(isFinishedPickup(o)||isAcknowledgedReady(o,isAcknowledged)));
 // Keep older authenticated pages reachable even if an unexpectedly old active pickup is outside the recent feed.
 const seen=new Set(current.map(o=>o.id));
 return [...current,...older.filter(o=>o.delivery_type==="collection"&&!seen.has(o.id))];
}
