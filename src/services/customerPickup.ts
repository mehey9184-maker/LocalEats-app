import {readLocalPickupRequest,clearLocalPickupRequest,type ServerRecoveryState} from "./pickupCreateRecovery";
import {readPickupWithDeadline} from "./pickupRead";
import {pickupQuoteAmounts} from "./pickupSummary";
import {auth} from "../lib/firebase";
import {createPickupApi} from "../pickup/client";
import {verifiedPickupPaymentMethods} from "./pickupPaymentPolicy";
import {mapPickupShop, isUnlocatedPickupListing, pickupCartIntent, assertPickupItemQuantities, requireRealLocation, blockPickupSubmission, pickupDistanceKm} from "./pickupMapping";
import {createNearbyCatalogReader, type NearbyCatalog} from "./nearbyCatalogCache";
import {createApprovedShopReadCache} from "./approvedShopReadCache";
import {createPublicMenuCache} from "./publicMenuCache";
import {createPublicBrowseCatalogReader} from "./publicBrowseCatalog";
import type {CartItem} from "../types";
import {createPickupCancellation,pickupCancellationKey} from './pickupCancellation';
import type {PickupOrder,PickupTrackingOrder} from '../pickup/client';
import {boundedPickupMutation} from "./pickupMutationRecovery";

// Invalidate an in-flight mutation across sign-out/sign-in, including A→B→A.
// The before-state hook catches local transitions; the observer also sees external changes.
let pickupSessionGeneration=0;
let pickupObservedUid=auth.currentUser?.uid;
auth.beforeAuthStateChanged?.(()=>{pickupSessionGeneration++;});
auth.onAuthStateChanged?.(user=>{if(user?.uid!==pickupObservedUid){pickupObservedUid=user?.uid;pickupSessionGeneration++;}});
export function capturePickupSession(){
 const user=auth.currentUser, generation=pickupSessionGeneration;
 const uid=user?.uid;
 return {uid,current:()=>!!uid && auth.currentUser?.uid===uid && pickupSessionGeneration===generation};
}
const runningCreates=new Map<string,Promise<PickupOrder>>();

export const customerPickupApi=createPickupApi(import.meta.env.VITE_LOCALEATS_API_URL || "", async()=>{
  const user=auth.currentUser;
  if(!user || user.isAnonymous) throw new Error("Please sign in with your existing account.");
  return user.getIdToken();
},fetch,{requireExplicitHttps:import.meta.env.PROD,batchCatalogMenus:true});

const approvedShopReads=createApprovedShopReadCache(signal=>customerPickupApi.approvedShops(signal));
const publicMenuCache=createPublicMenuCache(async id=>{
 const controller=new AbortController();
 const deadline=setTimeout(()=>controller.abort(),5000);
 try{return await customerPickupApi.menu(id,controller.signal);}
 finally{clearTimeout(deadline);}
});
export function invalidatePublicMenuReads(){ publicMenuCache.invalidate(); approvedShopReads.invalidate(); }
function refreshPublicDirectory(){
 approvedShopReads.invalidate();
 publicMenuCache.invalidate({retainVersioned:true});
}
const readPriorityMenu=(id:string,revision?:unknown)=>publicMenuCache.read(id,async shopId=>{
 const controller=new AbortController();
 const deadline=setTimeout(()=>controller.abort(),5000);
 try{return await customerPickupApi.priorityMenu(shopId,controller.signal);}
 finally{clearTimeout(deadline);}
},revision);

const readVerifiedNearbyCatalog=createNearbyCatalogReader({
  // Discovery displays all approved, non-archived public shops. Server quote
  // and order creation remain strictly 4 km. No invented coordinates or
  // distance: only validated public shop coordinates and the device's location.
  shops: async location => {
    requireRealLocation(location);
    const listing=await approvedShopReads.read();
    if(!Array.isArray(listing.shops))throw new Error("The approved shop catalog is unavailable.");
    let incompleteListing=false;
    const shops=listing.shops.flatMap(raw=>{
      if(isUnlocatedPickupListing(raw))return [];
      if(!raw || typeof raw.id!=="string" || !raw.id || typeof raw.name!=="string" || typeof raw.is_active!=="boolean"){incompleteListing=true;return [];}
      try {return [{...raw,distance_km:pickupDistanceKm(location,raw)}];}
      catch {incompleteListing=true;return [];} // Unknown malformed listing: never cache as complete.
    }).sort((a,b)=>a.distance_km-b.distance_km);
    return {shops,incompleteListing};
  },
  priorityMenu: readPriorityMenu,
  menu: (id,revision) => publicMenuCache.read(id,undefined,revision),
}, mapPickupShop);
export async function readPickupCatalog(location:{lat:number;lng:number}|null,options:{force?:boolean;onProgress?:(partial:NearbyCatalog)=>void}={}):Promise<NearbyCatalog> {
  if(options.force)refreshPublicDirectory();
 return readVerifiedNearbyCatalog(location,options);
}

/**
 * Public, location-independent shop discovery for browsers without GPS.
 * Never infers pickup eligibility or substitutes fake distances/coordinates.
 * The API returns only approved nonarchived shops; every menu is read-only.
 */
const publicBrowseReader=createPublicBrowseCatalogReader({
 shops:()=>approvedShopReads.read(),
 menu:(id,_signal,revision)=>publicMenuCache.read(id,undefined,revision),
 priorityMenu:(id,_signal,revision)=>readPriorityMenu(id,revision),
},mapPickupShop,{excludeListing:isUnlocatedPickupListing});
export async function readPublicBrowseCatalog():Promise<NearbyCatalog>{return publicBrowseReader();}
export async function readPublicBrowseCatalogProgressive(
 onProgress:(partial:NearbyCatalog)=>void,options:{force?:boolean}={},
):Promise<NearbyCatalog>{
 if(options.force)refreshPublicDirectory();
 return publicBrowseReader({...options,onProgress});
}

export async function quotePickupCart(cart:CartItem[],location:{lat:number;lng:number}|null,name:string,phone:string,method:string,signal?:AbortSignal) {
  const intent=pickupCartIntent(cart,requireRealLocation(location),name,phone,method);
  const result=await customerPickupApi.quote(intent,signal);
  if(!result.quote || !Number.isSafeInteger(result.quote.total_minor) || result.quote.total_minor<0)
    throw new Error("The service did not confirm an authoritative quote.");
  assertPickupItemQuantities(intent.items,result.quote.lines);
  pickupQuoteAmounts(result.quote);
  const methods=verifiedPickupPaymentMethods(result.quote.payment_methods);
  return {intent,quote:{...result.quote,payment_methods:methods,can_submit:result.quote.can_submit===true&&methods.some(choice=>choice===intent.payment_method)}};
}
export {blockPickupSubmission};

export const pickupOrderingEnabled=()=>import.meta.env?.VITE_PICKUP_ORDERING_ENABLED === "true";
export const cancelCustomerPickup=createPickupCancellation({
 identity:()=>auth.currentUser?.uid,captureSession:()=>capturePickupSession().current,enabled:pickupOrderingEnabled,command:customerPickupApi.command,
 storage:{getItem:key=>sessionStorage.getItem(key),setItem:(key,value)=>sessionStorage.setItem(key,value),removeItem:key=>sessionStorage.removeItem(key)},
});
export function hasPendingPickupCancellation(order:PickupTrackingOrder):boolean {
 const uid=auth.currentUser?.uid;
 if(!uid||order.user_id!==uid)return false;
 try{return !!sessionStorage.getItem(pickupCancellationKey(uid,order.id));}catch{return false;}
}
/** Explicit authenticated read; no polling or implicit replay on startup. */
export async function getPickupCreateRecovery(signal?:AbortSignal):Promise<ServerRecoveryState>{
 const {uid,current}=capturePickupSession();
 if(!uid)throw Error("Sign in before checking your pickup.");
 return readPickupWithDeadline(s=>customerPickupApi.recovery(s,current),{signal,timeoutMs:10000});
}
export async function resolvePickupCreateRecovery(state:ServerRecoveryState,action:"acknowledge"|"discard"){
 if(!pickupOrderingEnabled())blockPickupSubmission();
 const {uid,current}=capturePickupSession();
 if(!uid||!current()||!state.key||state.phase!==(action==="acknowledge"?"committed":"reserved"))throw Error("Check your previous order again.");
 const result=await boundedPickupMutation(signal=>customerPickupApi.resolveRecovery({revision:state.revision,key:state.key,order_id:state.order_id,action},signal,current));
 if(!current()||result.phase!=="clear"||result.revision<=state.revision)throw Error("Order recovery remains unconfirmed. Check again.");
 clearLocalPickupRequest(uid,state.key);
 return result;
}
export async function submitPickupQuote(review:Awaited<ReturnType<typeof quotePickupCart>>|null) {
 if(!pickupOrderingEnabled())blockPickupSubmission();
 if(review && (review.quote.can_submit !== true || !verifiedPickupPaymentMethods(review.quote.payment_methods).some(choice=>choice===review.intent.payment_method)))throw new Error("Pickup ordering is not available for this quote.");
 const {uid,current}=capturePickupSession();
 if(!uid||!current())throw new Error("Sign in before submitting an order.");
 const key=`pickup-create:${uid}`;
 const {marker,stored}=readLocalPickupRequest(uid);
 const payload=review ? {...review.intent,consent:{currency:"ZAR",total_minor:review.quote.total_minor,pricing_fingerprint:review.quote.pricing_fingerprint}} : null;
 const pending=stored ? JSON.parse(stored) : payload;
 if(!pending)throw new Error("Review a quote before submitting.");
 if(stored && payload && JSON.stringify(pending)!==JSON.stringify(payload))throw new Error("A previous order outcome is unresolved. Use Retry previous submission first.");
 const consentTotalMinor=pending?.consent?.total_minor;
 const consentPaymentMethod=pending?.payment_method;
 if(!pending || typeof pending!=="object" || Array.isArray(pending) ||
    typeof pending.idempotency_key!=="string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(pending.idempotency_key) ||
    typeof pending.shop_id!=="string" || !pending.shop_id || pending.consent?.currency!=="ZAR" ||
    typeof pending.consent?.pricing_fingerprint!=="string" || !/^[0-9a-f]{64}$/.test(pending.consent.pricing_fingerprint) ||
    !Number.isSafeInteger(consentTotalMinor) || consentTotalMinor<0 ||
    !["cash","card_machine"].includes(consentPaymentMethod))
  throw new Error("The pending pickup request has invalid consent or payment details.");
 const requestKey:string=pending.idempotency_key;
 const active=runningCreates.get(key);if(active)return active;
 const serialized=JSON.stringify(pending);
 const task=(async()=>{
  const state=await getPickupCreateRecovery();
  if(!current())throw Error("Your session changed.");
  if(state.phase!=="clear"&&state.key!==requestKey)throw Error("Previous order needs your attention. Check it before ordering again.");
  // Never resurrect a discarded attempt via a stale tab after the account ledger is clear.
  if(!review&&state.phase==="clear"){
   if(!marker)clearLocalPickupRequest(uid,requestKey);
   throw Error("Previous order is no longer reserved. Check Orders before starting a new quote.");
  }
  // Historical marker from before the server ledger: a clear ledger cannot resolve it.
  if(marker&&marker!==requestKey)throw Error("Previous order recovery could not be verified. Check Orders and contact support before ordering again.");
  // Save an optional exact retry snapshot before reserving. Never block an authority-backed
  // request because a browser cannot store it, and never write new durable personal data.
  try{sessionStorage.setItem(key,serialized);}catch{}
  // Reserve the exact parsed intent + consent hash under account and revision. A stale
  // reserve is rejected; a concurrent discard cannot be followed by a delayed create.
  const reservation=await boundedPickupMutation(signal=>customerPickupApi.reserveRecovery({revision:state.revision,request:pending},signal,current));
  if(!current()||reservation.key!==requestKey||!(reservation.phase==="reserved"||reservation.phase==="committed"))
   throw Error("Previous order reservation could not be verified. Check Orders before retrying.");
  const result=await boundedPickupMutation(signal=>customerPickupApi.create(JSON.parse(serialized),signal,current));
  if(!current())throw Error("Your session changed. Check your order in its account.");
  if(typeof result.order?.id!=="string" || !result.order.id.trim() || result.order.user_id!==uid || result.order.shop_id!==pending.shop_id || result.order.delivery_type!=="collection"||
      (reservation.phase==="committed"&&result.order.id!==reservation.order_id))
    throw Error("Order persistence was not confirmed for your account and shop.");
  const persistedTotalMinor=result.order.total_price == null ? NaN : Math.round(Number(result.order.total_price)*100);
  if(!Number.isSafeInteger(persistedTotalMinor) || persistedTotalMinor!==consentTotalMinor ||
     result.order.payment_method!==consentPaymentMethod)
    throw new Error("The API returned an order that does not match the confirmed total or payment choice.");
  assertPickupItemQuantities(pending.items,result.order.items);
  // Acknowledgment is a separate explicit customer action. On a lost response the
  // server row survives all tabs/devices, even if optional retry storage is lost.
  clearLocalPickupRequest(uid,requestKey);
  return result.order;
 })().finally(()=>runningCreates.delete(key));
 runningCreates.set(key,task);
 return task;
}
