import {pickupRecipientErrors,canonicalPickupPhone} from "./pickupRecipient.ts";
import type {CartItem,Shop} from "../types";
export const PICKUP_ORDER_RADIUS_KM = 4;

export function isWithinPickupArea(shop: Pick<Shop, "distance">): boolean {
 return typeof shop.distance === "number" && Number.isFinite(shop.distance) &&
  shop.distance >= 0 && shop.distance <= PICKUP_ORDER_RADIUS_KM;
}

/** Outside-area visibility never authorizes pickup ordering. */
export function isOutsidePickupArea(shop: Pick<Shop, "distance">): boolean {
 return typeof shop.distance === "number" && Number.isFinite(shop.distance) && shop.distance > PICKUP_ORDER_RADIUS_KM;
}
export function pickupDistanceKm(origin:{lat:number;lng:number},shop:{lat?:number;lng?:number;latitude?:number;longitude?:number}):number {
 requireRealLocation(origin);
 const lat=shop.lat ?? shop.latitude,lng=shop.lng ?? shop.longitude;
 requireRealLocation({lat:lat as number,lng:lng as number});
 const rad=Math.PI/180;
 const a=Math.sin((lat!-origin.lat)*rad/2)**2+
   Math.cos(origin.lat*rad)*Math.cos(lat!*rad)*Math.sin((lng!-origin.lng)*rad/2)**2;
 return 6371*2*Math.atan2(Math.sqrt(Math.max(0,a)),Math.sqrt(Math.max(0,1-a)));
}

export function requireRealLocation(point:{lat:number;lng:number}|null) {
 if(!point || !Number.isFinite(point.lat) || Math.abs(point.lat)>90 || !Number.isFinite(point.lng) || Math.abs(point.lng)>180)
  throw new Error("Allow your real location to find available pickup shops within 4 km. No default location is used.");
 return point;
}
/** An otherwise valid listing without a verified shop pin is not discoverable
 * for pickup. Exclude it before reading menus, never invent coordinates.
 * Malformed listing identities/status still reach validation and are failures. */
export function isUnlocatedPickupListing(raw:unknown):boolean{
 if(!raw||typeof raw!=="object")return false;
 const row=raw as Record<string,unknown>;
 if(typeof row.id!=="string"||!row.id||typeof row.name!=="string"||typeof row.is_active!=="boolean")return false;
 const lat=row.lat??row.latitude,lng=row.lng??row.longitude;
 return typeof lat!=="number"||!Number.isFinite(lat)||Math.abs(lat)>90||
        typeof lng!=="number"||!Number.isFinite(lng)||Math.abs(lng)>180;
}
export function mapPickupShop(shop:any,items:any[]):Shop {
 const lat=shop.lat ?? shop.latitude,lng=shop.lng ?? shop.longitude;
 requireRealLocation({lat,lng});
 // A missing/unknown distance is valid ONLY for browse-only discovery:
 // isWithinPickupArea() still rejects it, as does the server quote endpoint.
 const distanceUnknown=shop.distance_km==null;
 if(!shop.id || typeof shop.name!=="string" || typeof shop.is_active!=="boolean" ||
   (!distanceUnknown && (!Number.isFinite(shop.distance_km) || shop.distance_km < 0)))
  throw new Error("The service returned an ineligible pickup shop.");
 const menu=items.filter(item=>item.is_available===true).map(item=>{
  if(!item.id || typeof item.name!=="string" || typeof item.price!=="number" || !Number.isFinite(item.price) || item.price<0)
   throw new Error("The service returned an invalid menu price.");
  return {...item,id:String(item.id),displayPrice:`R ${item.price.toFixed(2)}`,image:item.image_url || "",customizations:[]};
 });
 // A rating with no evidence of real reviews is not a customer trust signal.
 const count=Number.isSafeInteger(shop.review_count)&&shop.review_count>0?shop.review_count:undefined;
 const rating=count && typeof shop.rating==="number" && Number.isFinite(shop.rating) &&
  shop.rating>=1 && shop.rating<=5 ? shop.rating : 0;
 return {...shop,id:String(shop.id),logo:shop.logo_url || "",rating,
  ...(count&&rating?{reviewCount:count}:{}),description:shop.description || "",
  address:shop.location || "",category:shop.category || "",latitude:lat,longitude:lng,distance:distanceUnknown ? undefined : shop.distance_km,isOpen:shop.is_active,menu};
}
export const MAX_PICKUP_ITEM_QUANTITY = 20;

/** Use one normalized item representation for quoting and safe cart reconciliation. */
export function normalizePickupCart(cart:CartItem[]) {
 if(!cart.length || new Set(cart.map(i=>i.shopId)).size!==1) throw new Error("Choose items from one pickup shop per quote.");
 for(const item of cart) if(!Number.isSafeInteger(item.quantity) || item.quantity<1 || item.quantity>MAX_PICKUP_ITEM_QUANTITY || item.selectedCustomizations?.length)
  throw new Error("Choose 1 to 20 of each menu item. Priced menu options are unavailable for this pilot.");
 const groups=new Map<string,{quantity:number;notes:string}[]>();
 for(const item of cart){
  if(item.specialInstructions != null && typeof item.specialInstructions!=="string") throw new Error("Check your item instructions.");
  const notes=(item.specialInstructions || "").trim();
  if(notes.length>500) throw new Error("Keep instructions within 500 characters per menu item.");
  const entries=groups.get(item.id) || []; entries.push({quantity:item.quantity,notes});groups.set(item.id,entries);
 }
 const items=Array.from(groups,([menu_item_id,entries])=>{
  const quantity=entries.reduce((sum,line)=>sum+line.quantity,0);
  if(quantity>MAX_PICKUP_ITEM_QUANTITY) throw new Error("Choose no more than 20 of each menu item across your cart.");
  const sameNotes=entries.every(line=>line.notes===entries[0].notes);
  const notes=sameNotes ? entries[0].notes : entries.map(line=>`${line.quantity} ×: ${line.notes || "No special instructions"}`).join("\n");
  if(notes.length>500) throw new Error("Keep combined instructions within 500 characters per menu item.");
  return {menu_item_id,quantity,...(notes ? {notes} : {})};
 });
 return {shop_id:cart[0].shopId,items};
}

/** A recovered order must not discard a different or edited cart. Fail closed
 * if the original persisted/reviewed cart intent cannot be compared. */
export function pickupCartMatchesIntent(cart:CartItem[],intent:unknown):boolean {
 if(!intent || typeof intent!=="object")return false;
 const original=intent as {shop_id?:unknown;items?:unknown};
 if(typeof original.shop_id!=="string" || !Array.isArray(original.items))return false;
 try {
  const normalized=normalizePickupCart(cart);
  if(normalized.shop_id!==original.shop_id || normalized.items.length!==original.items.length)return false;
  const byId=new Map(original.items.map(item=>[item?.menu_item_id,item]));
  if(byId.size!==original.items.length)return false;
  return normalized.items.every(item=>{
   const prior=byId.get(item.menu_item_id);
   return prior?.quantity===item.quantity && (prior.notes??"")===(item.notes??"");
  });
 }catch{return false;}
}

export function pickupCartIntent(cart:CartItem[],location:{lat:number;lng:number},name:string,phone:string,method:string) {
 if(!cart.length || new Set(cart.map(i=>i.shopId)).size!==1) throw new Error("Choose items from one pickup shop per quote.");
 if(!["cash","card_machine"].includes(method)) throw new Error("Pay at the shop with cash or its physical card machine.");
 if(Object.keys(pickupRecipientErrors(name,phone)).length)throw new Error("Enter your name and a callable South African phone number.");
 const {items}=normalizePickupCart(cart);
 return {contract_version:"pickup-v1",idempotency_key:crypto.randomUUID(),shop_id:cart[0].shopId,
  items,delivery_type:"collection",delivery_schedule_mode:"standard",
  payment_method:method,tip_amount:0,customer_details:{name:name.trim(),phone:canonicalPickupPhone(phone)},launch_location:requireRealLocation(location)};
}
export function blockPickupSubmission():never {
 throw new Error("Order submission is not enabled yet. Your quote is not an order. No payment has been taken. Pickup database activation requires separate approval.");
}

export function retryPickupDiscovery(point:{lat:number;lng:number}|null,locate:()=>void,reload:()=>void):void {
 if(!point){locate();return;}
 requireRealLocation(point);reload();
}


/** Server replies cannot omit or duplicate items or change their quantities. */
export function assertPickupItemQuantities(expected:unknown,actual:unknown):void {
 const read=(raw:unknown)=>{
  if(!Array.isArray(raw)||!raw.length||raw.length>50)return null;
  const map=new Map<string,number>();
  for(const line of raw){
   if(!line||typeof line.menu_item_id!=="string"||!line.menu_item_id||map.has(line.menu_item_id)||!Number.isSafeInteger(line.quantity)||line.quantity<1||line.quantity>MAX_PICKUP_ITEM_QUANTITY)return null;
   map.set(line.menu_item_id,line.quantity);
  }
  return map;
 };
 const wanted=read(expected),returned=read(actual);
 if(!wanted||!returned||wanted.size!==returned.size||[...wanted].some(([id,qty])=>returned.get(id)!==qty))
  throw new Error("The service returned different items or quantities. Check your basket and the order status before continuing.");
}
