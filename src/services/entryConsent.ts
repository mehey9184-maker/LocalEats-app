export type EntryCookieChoice = {essential:true; analytics:boolean; persistence:boolean; personalization:boolean; version:1};
type StorageAccess = Pick<Storage,"getItem"|"setItem">;
export const ENTRY_PRIVACY = "localeats_popia_consent";
export const ENTRY_COOKIES = "localeats_cookie_preferences";
export const ENTRY_CHANGED = "localeats_entry_choices_changed";
export const ENTRY_NOTICE_VERSION=1;
const acknowledgement="acknowledged:v"+ENTRY_NOTICE_VERSION;
const privacyKey=(uid?:string)=>uid?ENTRY_PRIVACY+":"+uid:ENTRY_PRIVACY;
const pendingKey=(uid:string)=>"localeats_entry_pending:"+uid;
export function entryPending(storage:StorageAccess,uid:string|undefined,fresh:boolean):boolean{
 if(!uid)return false;
 try{
  const pending=storage.getItem(pendingKey(uid))===String(ENTRY_NOTICE_VERSION);
  if(pending)return true;
  if(storage.getItem(privacyKey(uid))===acknowledgement)return false;
  if(fresh)storage.setItem(pendingKey(uid),String(ENTRY_NOTICE_VERSION));
  return fresh;
 }catch{return fresh;}
}
// Privacy acknowledgment is account-scoped for newly guided accounts; cookie
// preferences are deliberately device/browser scoped, not a server policy.
export function recordPrivacyAcknowledgement(storage:StorageAccess,uid?:string){
 storage.setItem(ENTRY_PRIVACY,acknowledgement);
 if(uid)storage.setItem(privacyKey(uid),acknowledgement);
}
export function hasActivePickup(orders:readonly {status?:unknown}[]):boolean{
 return orders.some(order=>!["completed","cancelled","delivered","collected"].includes(String(order.status)));
}

/** A single version-aware parser for all device cookie preference entry points. */
export function parseCookieChoices(raw:string|null):EntryCookieChoice|null{
 try{
  const parsed=JSON.parse(raw??"null");
  if(parsed?.essential!==true||(parsed.version!==1&&parsed.version!==undefined)||
    !["analytics","persistence","personalization"].every(k=>typeof parsed[k]==="boolean"))return null;
  return {essential:true,analytics:parsed.analytics,persistence:parsed.persistence,personalization:parsed.personalization,version:1};
 }catch{return null;}
}

export function readEntryChoices(storage:StorageAccess, uid?:string, newAccount=false) {
 let privacy=false, cookies:EntryCookieChoice|null=null;
 try {
  const saved=storage.getItem(ENTRY_PRIVACY);
  privacy=newAccount&&uid?storage.getItem(privacyKey(uid))===acknowledgement:saved==="acknowledged"||saved===acknowledgement;
  cookies=parseCookieChoices(storage.getItem(ENTRY_COOKIES));
 } catch {}
 return {privacy,cookies};
}
export function saveEntryChoices(storage:StorageAccess,uid:string|undefined,choices:EntryCookieChoice){
 recordPrivacyAcknowledgement(storage,uid);
 // Persist optional choices only after required acknowledgment has been written.
 storage.setItem(ENTRY_COOKIES,JSON.stringify(choices));
 if(uid)storage.setItem(pendingKey(uid),"complete");
}
export function cookieChoice(all:boolean):EntryCookieChoice {return {essential:true,analytics:all,persistence:all,personalization:all,version:1};}

/** Returning customers must not be interrupted during order hydration. */
export function needsGuidedEntry({enabled,uid,newAccount,privacy,cookies}:{enabled:boolean;uid?:string;newAccount:boolean;privacy:boolean;cookies:EntryCookieChoice|null}){
 return Boolean(enabled&&uid&&newAccount&&(!privacy||!cookies));
}


// Basket recovery is optional. A current in-memory basket is still usable
// without this permission; never touch order/reconciliation records here.
type CartStorage = Pick<Storage,"getItem"|"setItem"|"removeItem">;
function basketRecoveryAllowed(storage: CartStorage): boolean {
 return readEntryChoices(storage).cookies?.persistence===true;
}
export function readRememberedCart(storage:CartStorage|null,owner?:string):unknown[] {
 if(!storage)return [];
 try{
  if(!basketRecoveryAllowed(storage)){storage.removeItem("cart");return [];}
  const parsed=JSON.parse(storage.getItem("cart")??"[]");
  if(owner!==undefined)return parsed?.version===1&&parsed.owner===owner&&Array.isArray(parsed.items)?parsed.items:[];
  return Array.isArray(parsed)?parsed:[];
 }catch{return [];}
}
export function persistRememberedCart(storage:CartStorage|null,cart:readonly unknown[],owner?:string):void {
 if(!storage)return;
 try{
  if(!basketRecoveryAllowed(storage)){storage.removeItem("cart");return;}
  storage.setItem("cart",JSON.stringify(owner===undefined?cart:{version:1,owner,items:cart}));
 }catch{
  // A failed write must not revive an older basket on the next launch. Never
  // remove another account's stored basket and never touch request recovery.
  try{
   const raw=JSON.parse(storage.getItem("cart")??"null");
   if(owner===undefined?Array.isArray(raw):raw?.version===1&&raw.owner===owner)storage.removeItem("cart");
  }catch{}
 }
}
