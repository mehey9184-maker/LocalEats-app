import type {CartItem} from "../types";
import {normalizePickupCart,pickupCartMatchesIntent} from "./pickupMapping.ts";
type CartResult={items:CartItem[];error?:string};
const text=(v:unknown,max=200)=>typeof v==="string"&&v.trim().length>0&&v.length<=max;
const notes=(item:Pick<CartItem,"specialInstructions">)=>(item.specialInstructions??"").trim();
/** Matches the normalized line identity used by pickup cart mutations. */
export function pickupCartLineKey(item:Pick<CartItem,"id"|"shopId"|"specialInstructions">):string{
 return JSON.stringify([item.shopId,item.id,notes(item)]);
}
const sameLine=(a:CartItem,b:Pick<CartItem,"id"|"shopId"|"specialInstructions">)=>pickupCartLineKey(a)===pickupCartLineKey(b);
function check(cart:CartItem[]):string|undefined {
 if(!cart.length)return;
 try{normalizePickupCart(cart);if(new Set(cart.map(i=>i.id)).size>50)throw Error("Choose up to 50 different menu items.");return;}
 catch(e){return e instanceof Error?e.message:"Check the basket items.";}
}
export function restorePickupCart(raw:unknown):{items:CartItem[];repaired:boolean}{
 if(!Array.isArray(raw))return {items:[],repaired:true};
 const items:CartItem[]=[];
 for(const value of raw){
  const v=value as Partial<CartItem>|null;
  if(!v||!text(v.id)||!text(v.shopId)||["null","undefined"].includes(v.shopId!)||!text(v.name,1000)||typeof v.image!=="string"||
    typeof v.price!=="number"||!Number.isFinite(v.price)||v.price<0||!Number.isSafeInteger(Math.round(v.price*100))||Math.abs(v.price*100-Math.round(v.price*100))>0.00001||
    !Number.isSafeInteger(v.quantity)||Number(v.quantity)<1||Number(v.quantity)>20||
    (v.specialInstructions!==undefined&&typeof v.specialInstructions!=="string")||
    (v.selectedCustomizations!==undefined&&(!Array.isArray(v.selectedCustomizations)||v.selectedCustomizations.length!==0)))
   return {items:[],repaired:true};
  const line:CartItem={id:v.id!,shopId:v.shopId!,name:v.name!,image:v.image,price:v.price,quantity:v.quantity!,specialInstructions:notes(v),selectedCustomizations:[]};
  if(validUnits(v.cartUnits,line.quantity))line.cartUnits=[...v.cartUnits];
  const i=items.findIndex(x=>sameLine(x,line));
  if(i>=0){if(items[i].price!==line.price)return {items:[],repaired:true};const prior=items[i];items[i]={...prior,quantity:prior.quantity+line.quantity,cartUnits:prior.cartUnits&&line.cartUnits?[...prior.cartUnits,...line.cartUnits]:undefined};}
  else items.push(line);
 }
 return check(items)?{items:[],repaired:true}:{items,repaired:false};
}
export function addPickupCartLine(cart:CartItem[],line:CartItem):CartResult{
 const valid=restorePickupCart([line]);
 if(valid.repaired)return {items:cart,error:"Check the quantity or instructions. Priced options are unavailable for pickup."};
 const index=cart.findIndex(x=>sameLine(x,line));
 const next=index>=0?cart.map((x,i)=>i===index?{...valid.items[0],quantity:x.quantity+line.quantity}:x):[...cart,valid.items[0]];
 const error=check(next);return error?{items:cart,error}:{items:next};
}
export function changePickupCartLine(cart:CartItem[],line:Pick<CartItem,"id"|"shopId"|"specialInstructions">,delta:number):CartResult{
 const index=cart.findIndex(x=>sameLine(x,line));
 if(index<0||!Number.isSafeInteger(delta))return {items:cart,error:"Basket item unavailable."};
 const next=cart.map((x,i)=>i===index?{...x,quantity:x.quantity+delta}:x).filter(x=>x.quantity>0);
 const error=check(next);return error?{items:cart,error}:{items:next};
}

const unitPattern=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function validUnits(units:unknown,quantity:number):units is string[] {
 return Array.isArray(units)&&units.length===quantity&&new Set(units).size===units.length&&units.every(id=>typeof id==="string"&&unitPattern.test(id));
}
/** Preserve opaque units through quantity edits, not through replacement baskets. */
export function attachCartUnits(previous:CartItem[],next:CartItem[]):CartItem[]{
 if(typeof globalThis.crypto?.randomUUID!=="function")return next;
 const used=new Set<string>();
 return next.map(line=>{
  const prior=previous.find(item=>sameLine(item,line));
  const existing=validUnits(line.cartUnits,line.quantity)?line.cartUnits:prior?.cartUnits?.slice(0,line.quantity)??[];
  const units:string[]=[];
  for(let i=0;i<line.quantity;i++){
   const candidate=existing[i];
   const id=candidate&&unitPattern.test(candidate)&&!used.has(candidate)?candidate:globalThis.crypto.randomUUID();
   units.push(id);used.add(id);
  }
  return {...line,cartUnits:units};
 });
}
export function captureSubmittedUnits(cart:CartItem[],intent:unknown):string[]{
 if(!pickupCartMatchesIntent(cart,intent)||cart.some(line=>!validUnits(line.cartUnits,line.quantity)))return [];
 const units=cart.flatMap(line=>line.cartUnits!);
 return new Set(units).size===units.length?units:[];
}
export function removeSubmittedUnits(cart:CartItem[],submitted:string[]):CartItem[]{
 if(!submitted.length)return cart;
 const sent=new Set(submitted);
 return cart.flatMap(line=>{
  if(!validUnits(line.cartUnits,line.quantity))return [line];
  const units=line.cartUnits.filter(id=>!sent.has(id));
  return units.length===line.quantity?[line]:units.length?[{...line,quantity:units.length,cartUnits:units}]:[];
 });
}
export function savedPickupRetrySummary(raw:unknown):{shopId:string;count:number;totalMinor:number}|null{
 const value=raw as {shop_id?:unknown;items?:{menu_item_id?:unknown;quantity?:unknown}[];consent?:{currency?:unknown;total_minor?:unknown}}|null;
 if(!value||typeof value.shop_id!=="string"||!value.shop_id||!Array.isArray(value.items)||!value.items.length||value.items.length>50||value.consent?.currency!=="ZAR"||typeof value.consent.total_minor!=="number"||!Number.isSafeInteger(value.consent.total_minor)||value.consent.total_minor<0)return null;
 const seen=new Set<string>();let count=0;
 for(const item of value.items){if(!item||typeof item.menu_item_id!=="string"||!item.menu_item_id||seen.has(item.menu_item_id)||typeof item.quantity!=="number"||!Number.isSafeInteger(item.quantity)||item.quantity<1||item.quantity>20)return null;seen.add(item.menu_item_id);count+=item.quantity;}
 return {shopId:value.shop_id,count,totalMinor:value.consent.total_minor};
}
const snapshotKey=(uid:string)=>"pickup-cart-units:"+encodeURIComponent(uid);
export function saveSubmittedUnits(uid:string,key:string,units:string[]){
 if(!uid||!unitPattern.test(key)||!units.length||units.length>1000||!validUnits(units,units.length))return;
 try{sessionStorage.setItem(snapshotKey(uid),JSON.stringify({key,units}));}catch{/* optional tab recovery */}
}
export function readSubmittedUnits(uid:string,key:string):string[]{
 try{const record=JSON.parse(sessionStorage.getItem(snapshotKey(uid))??"null");return record?.key===key&&Array.isArray(record.units)&&record.units.length<=1000&&validUnits(record.units,record.units.length)?record.units:[];}catch{return [];}
}
export function clearSubmittedUnits(uid:string,key:string){
 try{const record=JSON.parse(sessionStorage.getItem(snapshotKey(uid))??"null");if(record?.key===key)sessionStorage.removeItem(snapshotKey(uid));}catch{}
}
