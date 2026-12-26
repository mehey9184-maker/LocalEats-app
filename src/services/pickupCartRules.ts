import type {CartItem} from "../types";
import {normalizePickupCart} from "./pickupMapping.ts";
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
  const i=items.findIndex(x=>sameLine(x,line));
  if(i>=0){if(items[i].price!==line.price)return {items:[],repaired:true};items[i]={...items[i],quantity:items[i].quantity+line.quantity};}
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
