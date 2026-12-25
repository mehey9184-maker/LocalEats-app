import type {AppNotification} from "../types";

type Disposition="read"|"deleted";
type StoragePort=Pick<Storage,"getItem"|"setItem">;
const MAX_SEEN=500;
const prefix="localeats-notification-seen-v1:";
export const notificationLedgerKey=(uid:string)=>prefix+encodeURIComponent(uid);

/** Store only device-local event IDs, never alert content or order/payment state. */
export function createNotificationInbox(storage?:StoragePort){
 const memory=new Map<string,Map<string,Disposition>>();
 function ledger(uid:string){
  const cached=memory.get(uid)??new Map<string,Disposition>();
  try{
   const raw=JSON.parse(storage?.getItem(notificationLedgerKey(uid))??"[]");
   if(Array.isArray(raw))for(const entry of raw.slice(-MAX_SEEN)){
    if(!Array.isArray(entry)||typeof entry[0]!=="string"||!["read","deleted"].includes(entry[1]))continue;
    if(cached.get(entry[0])!=="deleted")cached.set(entry[0],entry[1]);
   }
  }catch{/* Device storage may be unavailable. Keep the in-memory fallback. */}
  memory.set(uid,cached);return cached;
 }
 function mark(uid:string,ids:string[],state:Disposition){
  if(!uid||!ids.length)return;
  const rows=ledger(uid);
  let changed=false;
  for(const id of ids){
   if(!id||rows.get(id)==="deleted"||rows.get(id)===state)continue;
   rows.delete(id);rows.set(id,state);changed=true;
  }
  if(!changed)return;
  while(rows.size>MAX_SEEN){const first=rows.keys().next().value;if(first===undefined)break;rows.delete(first);}
  try{storage?.setItem(notificationLedgerKey(uid),JSON.stringify([...rows]));}catch{/* Keep this tab working. */}
 }
 function reconcile(uid:string,events:AppNotification[]){
  if(!uid)return [];
  const rows=ledger(uid);
  return events.filter(n=>rows.get(n.id)!=="deleted").map(n=>rows.get(n.id)==="read"&&!n.read?{...n,read:true}:n);
 }
 return {mark,reconcile};
}

export function unreadNotificationCount(events:AppNotification[],isAcknowledged:(id:string)=>boolean){
 return events.filter(n=>!n.read&&!(n.type==="order"&&n.orderId&&isAcknowledged(n.orderId))).length;
}

/** Stable identity for visual attention only. A repeated inbox fetch does not
 * restart animation; a genuinely newer unread pickup event does. */
export function latestUnreadPickupEventId(events:AppNotification[],isAcknowledged:(id:string)=>boolean):string|undefined{
 let latest:AppNotification|undefined;
 for(const event of events){
  if(event.read||event.type!=="order"||!event.orderId||!event.id||!Number.isFinite(event.timestamp)||isAcknowledged(event.orderId))continue;
  if(!latest||event.timestamp>latest.timestamp||event.timestamp===latest.timestamp&&event.id>latest.id)latest=event;
 }
 return latest?.id;
}
