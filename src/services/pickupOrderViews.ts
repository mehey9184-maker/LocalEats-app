import type {PickupOrder} from "../pickup/client";
export function isFinishedPickup(order:PickupOrder){return ["collected","cancelled","completed","rejected","declined"].includes(order.status);}
export function isAcknowledgedReady(order:PickupOrder,isAcknowledged?:(id:string)=>boolean){return order.delivery_type==="collection"&&order.status==="ready_for_pickup"&&isAcknowledged?.(order.id)===true;}
// The order lifecycle is authoritative. A device-local dismissal only silences
// attention surfaces; it must not change the order's active/history membership.
export function trackingPickups(orders:PickupOrder[]|null){
 return (orders??[]).filter(o=>o.delivery_type==="collection"&&!isFinishedPickup(o));
}
export function pickupAttentionCount(orders:PickupOrder[]|null,isAcknowledged?:(id:string)=>boolean){
 return trackingPickups(orders).filter(o=>!isAcknowledgedReady(o,isAcknowledged)).length;
}
export function historyPickups(recent:PickupOrder[]|null,older:PickupOrder[]){
 const current=(recent??[]).filter(o=>o.delivery_type==="collection"&&isFinishedPickup(o));
 // Keep older authenticated pages reachable, but never let a stale older row
 // override a recent active order or duplicate a recent terminal order.
 const seen=new Set((recent??[]).map(o=>o.id));
 return [...current,...older.filter(o=>o.delivery_type==="collection"&&!seen.has(o.id))];
}
