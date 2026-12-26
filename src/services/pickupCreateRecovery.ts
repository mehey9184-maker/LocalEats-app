/** Essential unknown-outcome marker. Only the opaque request UUID is retained
 * beyond the tab. Recipient, location, item and consent data stay in sessionStorage.
 * A marker without its original tab request is not proof of an order, nor
 * authority to replay. Clear only on verified persistence/definitive rejection. */
export const pickupCreateMarkerKey=(uid:string)=>`pickup-create-pending:${uid}`;
export type PickupCreateRecoveryState="clear"|"retry"|"manual";
export function pickupCreateRecoveryState(uid:string|undefined):PickupCreateRecoveryState{
 if(!uid)return "clear";
 try{
  const marker=localStorage.getItem(pickupCreateMarkerKey(uid));
  const stored=sessionStorage.getItem(`pickup-create:${uid}`);
  if(!stored)return marker===null?"clear":"manual";
  const pending=JSON.parse(stored);
  if(typeof pending?.idempotency_key!=="string" || (marker!==null&&marker!==pending.idempotency_key))return "manual";
  return "retry";
 }catch{return "manual";}
}


export type ServerRecoveryState={phase:"clear"|"reserved"|"committed";revision:number;key:string|null;order_id:string|null};
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export function parseServerRecoveryState(raw:unknown):ServerRecoveryState{
 const row=raw as Partial<ServerRecoveryState>|null;
 if(!row||!["clear","reserved","committed"].includes(String(row.phase))||!Number.isInteger(row.revision)||Number(row.revision)<0||Number(row.revision)>2147483647||
   (row.phase==="clear"?(row.key!==null||row.order_id!==null):
    (typeof row.key!=="string"||!uuid.test(row.key)||(row.phase==="reserved"?row.order_id!==null:typeof row.order_id!=="string"||!uuid.test(row.order_id)))))
   throw Error("Order recovery status could not be verified. No new order can be sent.");
 return {phase:row.phase,revision:row.revision,key:row.key,order_id:row.order_id} as ServerRecoveryState;
}
/** Browser state is an optional same-key retry convenience, never authority. */
export function readLocalPickupRequest(uid:string){
 let marker:string|null=null,stored:string|null=null;
 try{marker=localStorage.getItem(pickupCreateMarkerKey(uid));}catch{/* server recovery is durable */}
 try{stored=sessionStorage.getItem(`pickup-create:${uid}`);}catch{/* exact retry unavailable */}
 return {marker,stored};
}
export function clearLocalPickupRequest(uid:string,key:string){
 try{
  const stored=sessionStorage.getItem(`pickup-create:${uid}`);
  if(stored&&JSON.parse(stored)?.idempotency_key===key)sessionStorage.removeItem(`pickup-create:${uid}`);
 }catch{}
 try{if(localStorage.getItem(pickupCreateMarkerKey(uid))===key)localStorage.removeItem(pickupCreateMarkerKey(uid));}catch{}
}
