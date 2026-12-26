import type {PickupOrder,PickupTrackingOrder} from "../pickup/client";
export function isFinishedPickup(order:Pick<PickupTrackingOrder,"status">){return ["collected","cancelled","completed","rejected","declined","delivered"].includes(order.status);}
export function isAcknowledgedReady(order:PickupTrackingOrder,isAcknowledged?:(id:string)=>boolean){return order.delivery_type==="collection"&&order.status==="ready_for_pickup"&&isAcknowledged?.(order.id)===true;}
// The order lifecycle is authoritative. A device-local dismissal only silences
// attention surfaces; it must not change the order's active/history membership.
export function trackingPickups<T extends PickupTrackingOrder>(orders:T[]|null){
 return (orders??[]).filter(o=>o.delivery_type==="collection"&&!isFinishedPickup(o));
}
export function pickupAttentionCount(orders:PickupTrackingOrder[]|null,isAcknowledged?:(id:string)=>boolean){
 return trackingPickups(orders).filter(o=>!isAcknowledgedReady(o,isAcknowledged)).length;
}
export function historyPickups(recent:PickupOrder[]|null,older:PickupOrder[]){
 const current=(recent??[]).filter(o=>o.delivery_type==="collection"&&isFinishedPickup(o));
 // Keep older authenticated pages reachable, but never let a stale older row
 // override a recent active order or duplicate a recent terminal order.
 const seen=new Set((recent??[]).map(o=>o.id));
 return [...current,...older.filter(o=>o.delivery_type==="collection"&&isFinishedPickup(o)&&!seen.has(o.id))];
}

export function readableHistoryItems(items:unknown):string[]|null{
 if(!Array.isArray(items)||!items.length)return null;
 const lines:string[]=[];
 for(const item of items){if(!item||typeof item.name!=="string"||!item.name.trim()||!Number.isSafeInteger(item.quantity)||item.quantity<1)return null;lines.push(`${item.quantity}x ${item.name}`);}
 return lines;
}

/** Preserve already loaded pages only when the next recent window proves a
 * contiguous shift caused by arrivals. Ambiguous changes restart the cursor. */
export function retainOlderHistoryOnArrival(previous:PickupOrder[],next:PickupOrder[],older:PickupOrder[],uid:string):PickupOrder[]|null{
 if(!uid||!previous.length||!next.length||!older.length||[...previous,...next,...older].some(order=>order.user_id!==uid))return null;
 const offset=next.findIndex(order=>order.id===previous[0].id);
 if(offset<1)return null;
 const overlap=next.length-offset;
 if(overlap<1||overlap>previous.length||next.slice(offset).some((row,index)=>row.id!==previous[index]?.id))return null;
 const seen=new Set(next.map(order=>order.id));
 return [...previous.slice(overlap),...older].filter(order=>{if(seen.has(order.id))return false;seen.add(order.id);return true;});
}

/** Display the year only when the pickup date belongs to a different local
 * calendar year. Invalid/missing dates must never be called recent. */
export function formatPickupHistoryDate(value:unknown,now:Date=new Date(),locale?:string):string{
 if(typeof value!=="string")return "Date unavailable";
 const stamp=/^(\d{4})-(\d{2})-(\d{2})T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|[+-]\d{2}:\d{2})$/.exec(value);
 if(!stamp)return "Date unavailable";
 const [,y,m,d]=stamp,year=Number(y),month=Number(m),day=Number(d);
 const daysInMonth=[31,year%4===0&&(year%100!==0||year%400===0)?29:28,31,30,31,30,31,31,30,31,30,31];
 if(month<1||month>12||day<1||day>daysInMonth[month-1])return "Date unavailable";
 const date=new Date(value);
 if(!Number.isFinite(date.getTime())||!Number.isFinite(now.getTime()))return "Date unavailable";
 const timeZone="Africa/Johannesburg";
 const localYear=new Intl.DateTimeFormat("en-ZA",{timeZone,year:"numeric"});
 return new Intl.DateTimeFormat(locale??"en-ZA",{timeZone,month:"short",day:"numeric",hour:"2-digit",minute:"2-digit",hourCycle:"h23",...(localYear.format(date)!==localYear.format(now)?{year:"numeric"}:{} )}).format(date);
}
