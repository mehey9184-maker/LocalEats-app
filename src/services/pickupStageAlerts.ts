import type {PickupTrackingOrder} from "../pickup/client";
import type {AppNotification} from "../types";

type Stage="pending"|"preparing"|"ready_for_pickup";
const stages:Record<Stage,number>={pending:0,preparing:1,ready_for_pickup:2};
type Update={orderId:string;stage:"accepted"|"ready"};
/** Only account-owned, verified active rows. Initial hydration is silent.
 * A transition is never repeated after a stale read or account reload. */
export function createPickupStageObserver(uid:string){
 const observed=new Map<string,number>();
 return (orders:PickupTrackingOrder[]):Update[]=>{
  const updates:Update[]=[];
  for(const order of orders){
   if(order.user_id!==uid||order.delivery_type!=="collection"||!order.id||!Object.hasOwn(stages,order.status))continue;
   const stage=stages[order.status as Stage],prior=observed.get(order.id);
   if(prior!==undefined&&stage>prior&&stage>0)updates.push({orderId:order.id,stage:stage===2?"ready":"accepted"});
   observed.set(order.id,Math.max(prior??stage,stage));
  }
  // Bound memory by verified active history. A removed order cannot create a
  // false transition on a later hydration.
  for(const id of observed.keys())if(!orders.some(order=>order.id===id&&order.user_id===uid))observed.delete(id);
  return updates;
 };
}
/** Acceptance is an in-app current-status alert, not a fabricated event or a
 * push delivery claim. Its time is deliberately unspecified. */
export function acceptedPickupStatusAlerts(uid:string,orders:PickupTrackingOrder[]):AppNotification[]{
 return orders.filter(order=>order.user_id===uid&&order.delivery_type==="collection"&&order.status==="preparing")
  .map(order=>({id:"accepted-status:"+order.id,title:"Your order has been accepted",message:"The kitchen is preparing your food. Wait for the Ready alert.",type:"order",read:false,timestamp:0,orderId:order.id,data:{pickupStage:"accepted"}}));
}
