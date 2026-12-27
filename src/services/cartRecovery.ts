import type {CartItem} from "../types";
import {readEntryChoices} from "./entryConsent.ts";
import {MAX_PICKUP_ITEM_QUANTITY} from "./pickupMapping.ts";

type CartStorage=Pick<Storage,"getItem"|"setItem"|"removeItem">;
const validId=(v:unknown):v is string=>typeof v==="string" && !!v.trim() && v!=="null" && v!=="undefined";
const price=(v:unknown):v is number=>typeof v==="number" && Number.isFinite(v) && v>=0;

// A saved line is a display estimate. Never restore a quote or silently drop
// part of a meal (especially instructions) to make a damaged cart fit.
export function restoreCart(storage:CartStorage):CartItem[] {
  try {
    if(!readEntryChoices(storage).cookies?.persistence)return [];
    const rows=JSON.parse(storage.getItem("cart")??"[]");
    if(!Array.isArray(rows))return [];
    const totals=new Map<string,number>();
    const cart:CartItem[]=[];
    for(const row of rows) {
      if(!validId(row?.id)||!validId(row.shopId)||row.shopId!==rows[0].shopId ||
         typeof row.name!=="string"||!row.name.trim()||!price(row.price)||
         !Number.isSafeInteger(row.quantity)||row.quantity<1||
         (row.specialInstructions!=null && typeof row.specialInstructions!=="string"))return [];
      const quantity=(totals.get(row.id)??0)+row.quantity;
      if(quantity>MAX_PICKUP_ITEM_QUANTITY)return [];
      totals.set(row.id,quantity);
      const extras=row.selectedCustomizations??[];
      if(!Array.isArray(extras)||extras.some(x=>typeof x?.name!=="string"||!price(x.price)))return [];
      cart.push({id:row.id,shopId:row.shopId,name:row.name,price:row.price,quantity:row.quantity,
        image:typeof row.image==="string"?row.image:"",specialInstructions:row.specialInstructions??"",
        selectedCustomizations:extras.map(({name,price}:{name:string;price:number})=>({name,price}))});
    }
    return cart;
  }catch{return [];}
}

export function rememberCart(storage:CartStorage,cart:CartItem[]):boolean {
  try {
    if(!cart.length || !readEntryChoices(storage).cookies?.persistence)storage.removeItem("cart");
    else storage.setItem("cart",JSON.stringify(cart));
    return true;
  }catch{
    // A failed write must not bring an older cart back on the next launch.
    try{storage.removeItem("cart");}catch{}
    return false;
  }
}
