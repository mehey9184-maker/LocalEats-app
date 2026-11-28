import React, {useEffect,useLayoutEffect,useMemo,useRef,useState} from "react";
import {ShoppingBag,Minus,Plus,Trash2} from "lucide-react";
import {BottomSheet} from "./BottomSheet";
import type {CartItem,Shop,UserProfile} from "../types";
import type {PickupOrder} from "../pickup/client";
import {auth} from "../lib/firebase";
import {MAX_PICKUP_ITEM_QUANTITY,isWithinPickupArea,pickupCartIntent} from "../services/pickupMapping";
import {pickupOrderingEnabled,quotePickupCart,submitPickupQuote} from "../services/customerPickup";
import {formatReviewRands,reviewPickupCart} from "../utils/pickupReview";
type Method="cash"|"card_machine";
type Review=Awaited<ReturnType<typeof quotePickupCart>>;
type Props={cart:CartItem[];shop?:Shop;location:{lat:number;lng:number}|null;online:boolean;uid?:string;profile:UserProfile;
 onClose:()=>void;onSignIn:()=>void;onReload:()=>void;onChangeQuantity:(id:string,shopId:string,delta:number,notes?:string)=>void;
 onRemoveItem:(id:string,shopId:string,notes?:string)=>void;onPlaced:(order:PickupOrder,clearReviewedCart:boolean)=>void};
const money=(minor:number)=>formatReviewRands(minor);
const owned=(uid?:string)=>!!uid&&auth.currentUser?.uid===uid&&auth.currentUser?.isAnonymous===false;
function pendingFor(uid?:string){if(!owned(uid))return false;try{return !!sessionStorage.getItem("pickup-create:"+uid);}catch{return true;}}
// Read only this registered account's pending intent; never display contact fields.
function pendingReview(uid?:string){
 if(!owned(uid))return null;
 try{
  const raw=JSON.parse(sessionStorage.getItem("pickup-create:"+uid)||"null");
  if(!raw||raw.consent?.currency!=="ZAR"||!Number.isSafeInteger(raw.consent.total_minor)||raw.consent.total_minor<0||
    typeof raw.consent.pricing_fingerprint!=="string"||!raw.consent.pricing_fingerprint||
    !["cash","card_machine"].includes(raw.payment_method)||typeof raw.shop_id!=="string"||
    !Array.isArray(raw.items)||!raw.items.length)return null;
  return raw;
 }catch{return null;}
}
/** R5.2T recovered review layout. No countdown, simulated success, card credentials or automatic order creation. */
export function PickupReviewModal({cart,shop,location,online,uid,profile,onClose,onSignIn,onReload,onChangeQuantity,onRemoveItem,onPlaced}:Props){
 const [name,setName]=useState(uid&&profile.id===uid?profile.fullName||profile.name||"":"");
 const [phone,setPhone]=useState(uid&&profile.id===uid?profile.phone||"":"");
 const methods=useMemo(()=>{const raw=(shop as (Shop&{pickup_payment_methods?:unknown})|undefined)?.pickup_payment_methods;
  return Array.isArray(raw)?Array.from(new Set(raw.filter((v):v is Method=>v==="cash"||v==="card_machine"))):[];},[shop]);
 const [choice,setChoice]=useState<Method>("cash");
 const method=methods.includes(choice)?choice:methods[0];
 const [review,setReview]=useState<{scope:string;value:Review}|null>(null);
 const [error,setError]=useState("");
 const [loading,setLoading]=useState(false),[placing,setPlacing]=useState(false),[retry,setRetry]=useState(0);
 const [pending,setPending]=useState(()=>pendingFor(uid));
 const lock=useRef(false),revision=useRef(0),active=useRef(true);
 const summary=useMemo(()=>reviewPickupCart(cart,shop),[cart,shop]);
 const structurallyValid=!!shop&&cart.length>0&&cart.every(i=>i.shopId===shop.id&&shop.menu.some(m=>m.id===i.id)&&Number.isSafeInteger(i.quantity)&&i.quantity>=1&&i.quantity<=MAX_PICKUP_ITEM_QUANTITY&&!i.selectedCustomizations?.length);
 const contactValid=!!name.trim()&&/^\+?[0-9 ()-]{9,20}$/.test(phone.trim());
 const eligible=!!uid&&owned(uid)&&online&&!!location&&!!shop&&shop.isOpen!==false&&isWithinPickupArea(shop)&&structurallyValid&&contactValid&&!!method;
 const scope=JSON.stringify([uid,online,location?.lat,location?.lng,shop?.id,shop?.isOpen,shop?.distance,shop?.menu.map(m=>[m.id,m.price]),methods,method,name.trim(),phone.trim(),cart.map(i=>[i.id,i.shopId,i.quantity,i.price,i.specialInstructions,i.selectedCustomizations])]);
 const latestScope=useRef(scope);
 useLayoutEffect(()=>{latestScope.current=scope;revision.current++;setReview(null);setError("");setLoading(false);},[scope,retry]);
 useEffect(()=>{active.current=true;return()=>{active.current=false;revision.current++;};},[]);
 useEffect(()=>{setPending(pendingFor(uid));},[uid]);
 // A quote is read-only pricing verification, never order creation. The server decides current eligibility and amounts.
 useEffect(()=>{
  if(!eligible||pending||lock.current||!method||!location)return;
  const version=revision.current,controller=new AbortController();let timeout:ReturnType<typeof setTimeout>|undefined;
  setLoading(true);
  const timer=setTimeout(()=>{
   if(controller.signal.aborted||version!==revision.current||!owned(uid)||!navigator.onLine)return;
   timeout=setTimeout(()=>controller.abort(new Error("Price check timed out. Try again.")),15000);
   const stopped=new Promise<never>((_,reject)=>controller.signal.addEventListener("abort",()=>reject(controller.signal.reason),{once:true}));
   void Promise.race([stopped,quotePickupCart(cart,location,name,phone,method,controller.signal)])
    .then(value=>{
      const expected=new Map(value.intent.items.map(i=>[i.menu_item_id,i.quantity]));
      const lines=value.quote.lines;
      if(!value.quote.pricing_fingerprint||lines.length!==expected.size||new Set(lines.map(l=>l.menu_item_id)).size!==expected.size||
        lines.some(l=>expected.get(l.menu_item_id)!==l.quantity||!Number.isSafeInteger(l.unit_minor)||l.unit_minor<0||l.unit_minor*l.quantity!==l.line_minor))
        throw Error("The service did not confirm the selected items. Check the total again.");
      if(active.current&&revision.current===version&&owned(uid)&&latestScope.current===scope)setReview({scope,value});
    })
    .catch(e=>{if(active.current&&revision.current===version&&owned(uid))setError(e instanceof Error?e.message:"Could not verify the price.");})
    .finally(()=>{clearTimeout(timeout);if(active.current&&revision.current===version)setLoading(false);});
  },250);
  return()=>{clearTimeout(timer);clearTimeout(timeout);controller.abort();};
 },[scope,retry,eligible,pending]); 
 const current=review?.scope===scope?review.value:null;
 const recovered=pending?pendingReview(uid):null;
 const canConfirm=eligible&&!!current&&current.quote.can_submit===true&&pickupOrderingEnabled()&&!pending&&!placing&&!loading;
 const place=async(recover=false)=>{
  if(lock.current||!pickupOrderingEnabled()||!owned(uid)||!online||!navigator.onLine)return;
  if(recover?!pendingFor(uid)||!recovered:(!canConfirm||!current||latestScope.current!==scope||pendingFor(uid)))return;
  if(!recover){try{pickupCartIntent(cart,location!,name,phone,method!);}catch(e){setError(e instanceof Error?e.message:"Check your cart.");return;}}
  let clearReviewedCart=!recover;
  if(recover&&recovered){try{const candidate=pickupCartIntent(cart,recovered.launch_location,recovered.customer_details.name,recovered.customer_details.phone,recovered.payment_method);clearReviewedCart=candidate.shop_id===recovered.shop_id&&JSON.stringify(candidate.items)===JSON.stringify(recovered.items);}catch{clearReviewedCart=false;}}
  lock.current=true;setPlacing(true);setError("");
  try{
   const order=await submitPickupQuote(recover?null:current);
   if(active.current&&owned(uid)&&order.user_id===uid){setPending(false);onPlaced(order,clearReviewedCart);}
  }catch(e){if(active.current&&owned(uid)){setPending(pendingFor(uid));setReview(null);setError(e instanceof Error?e.message:"Order outcome unconfirmed. Retry the previous request.");}}
  finally{lock.current=false;if(active.current)setPlacing(false);}
 };
 const close=()=>{if(!lock.current)onClose();};
 return <BottomSheet isOpen onClose={close} title="Review your pickup order" subtitle={(shop?.name||"Pickup shop")+" · Pay at the shop"} maxHeight="max-h-[94dvh]" showHandle={false} footer={<>{!pending&&current&&current.quote.total_minor!==summary.totalMinor&&<p role="status" data-testid="pickup-price-change" className="text-[length:max(12px,0.75rem)] font-semibold leading-snug text-orange-800 dark:text-orange-200">Price updated: {money(summary.totalMinor)} estimate → {money(current.quote.total_minor)} verified. Review before confirming.</p>}   <div className="flex items-center justify-between gap-2 "><span className="text-sm font-bold">{pending?"Previously confirmed total":current?"Verified total payable at shop":"Estimated total payable at shop"}</span><strong className="whitespace-nowrap text-xl tabular-nums">{pending?(recovered?money(recovered.consent.total_minor):"Unavailable"):money(current?current.quote.total_minor:summary.totalMinor)}</strong></div>
   {pending?<button type="button" disabled={placing||!pickupOrderingEnabled()||!uid||!online||!recovered} onClick={e=>{if(e.detail<=1)void place(true);}} className="min-h-[48px] w-full rounded-2xl bg-orange-600 text-white font-black disabled:opacity-50">Retry previous submission</button>:<button type="button" disabled={!canConfirm} onClick={()=>void place(false)} className="min-h-[48px] w-full rounded-2xl bg-orange-600 text-white font-black disabled:opacity-50 flex items-center justify-center gap-2"><ShoppingBag className="size-5"/>{placing?"Confirming…":"Confirm pickup order"}</button>}</>}>
  <div className="space-y-3">
   <p className="text-sm font-bold text-slate-800 dark:text-slate-200">Check your food and quantities before confirming.</p>
   {cart.length===0&&<p role="alert">Your cart is empty. Return to the menu to add food.</p>}
   {summary.items.map(({item,quantity,unitMinor,lineMinor},index)=><div key={item.id+"-"+item.shopId+"-"+index} className="rounded-2xl border border-slate-200 p-3 dark:border-slate-700">
    <div className="flex items-start justify-between gap-2"><div className="min-w-0"><p className="font-black text-slate-900 dark:text-white">{item.name}</p><p className="text-xs whitespace-nowrap text-slate-600 dark:text-slate-300">{money(unitMinor)} each (estimate)</p></div><p className="shrink-0 whitespace-nowrap text-lg font-black tabular-nums text-slate-900 dark:text-white">{money(lineMinor)}</p></div>
    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
     <div className="flex items-center gap-2"><button type="button" disabled={placing||pending} aria-label={quantity===1?"Remove "+item.name:"Decrease quantity of "+item.name} onClick={()=>onChangeQuantity(item.id,item.shopId,-1,item.specialInstructions)} className="flex size-[44px] items-center justify-center rounded-xl border border-slate-200 bg-slate-100 text-slate-800 dark:border-slate-600 dark:bg-slate-800 dark:text-white disabled:opacity-50"><Minus className="size-5"/></button><span aria-label={quantity+" "+item.name} className="min-w-8 text-center text-xl font-black tabular-nums">{quantity}</span><button type="button" disabled={placing||pending||quantity>=MAX_PICKUP_ITEM_QUANTITY} aria-label={"Increase quantity of "+item.name} onClick={()=>onChangeQuantity(item.id,item.shopId,1,item.specialInstructions)} className="flex size-[44px] items-center justify-center rounded-xl bg-orange-600 text-white disabled:opacity-40"><Plus className="size-5"/></button></div>
     <button type="button" disabled={placing||pending} onClick={()=>onRemoveItem(item.id,item.shopId,item.specialInstructions)} className="flex min-h-[44px] items-center gap-1 rounded-xl px-3 text-xs font-bold text-rose-700 dark:text-rose-300 disabled:opacity-50"><Trash2 className="size-4"/> Remove</button>
    </div>{quantity>1&&<p className="mt-2 rounded-xl bg-amber-50 p-2 text-xs font-bold text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">{quantity} × {item.name} · {money(lineMinor)} estimated</p>}
   </div>)}
   {!pending&&<fieldset disabled={placing} className="space-y-2"><legend className="text-sm font-bold">Pickup contact</legend><label className="block text-xs font-semibold">Name<input value={name} onChange={e=>setName(e.target.value)} autoComplete="name" className="block w-full min-h-[44px] rounded-xl border border-slate-300 bg-transparent p-2 dark:border-slate-700"/></label><label className="block text-xs font-semibold">Phone<input value={phone} onChange={e=>setPhone(e.target.value)} type="tel" autoComplete="tel" className="block w-full min-h-[44px] rounded-xl border border-slate-300 bg-transparent p-2 dark:border-slate-700"/></label></fieldset>}
   <div className="rounded-xl bg-slate-50 p-3 text-sm text-slate-800 dark:bg-slate-800 dark:text-slate-200"><p className="font-bold">Pay at the shop</p><p className="text-xs">No online payment or card details required.</p>
    {methods.length>1&&!pending&&<label className="mt-2 block text-xs font-semibold">Payment method (at the counter)<select disabled={placing} value={method} onChange={e=>setChoice(e.target.value as Method)} className="block min-h-[44px] w-full rounded-xl border border-slate-300 bg-white p-2 dark:border-slate-700 dark:bg-slate-900">{methods.map(m=><option key={m} value={m}>{m==="cash"?"Cash":"Physical card terminal"}</option>)}</select></label>}
    {methods.length===1&&<p className="text-xs mt-1">{method==="cash"?"Cash at the counter":"Card at the shop’s physical terminal"}</p>}
    {!methods.length&&<p role="status" className="text-xs mt-1">Payment availability not verified. Refresh the shop before ordering.</p>}
   </div>
   {!uid&&<button type="button" onClick={onSignIn} className="min-h-[44px] w-full rounded-xl bg-slate-900 text-white">Sign in to continue</button>}
   {(!online||!location||!shop||!isWithinPickupArea(shop)||shop.isOpen===false||!structurallyValid||!methods.length)&&<div role="status" className="rounded-xl bg-orange-50 p-3 text-sm text-orange-900 dark:bg-orange-950/40 dark:text-orange-200">{!online?"Reconnect before ordering.":!location?"Allow location to verify pickup within 4 km.":!shop||!isWithinPickupArea(shop)?"Pickup shop unavailable or outside 4 km.":shop.isOpen===false?"This shop is closed.":!structurallyValid?"Check available items and quantities.":"Refresh the shop’s payment methods."}<button type="button" onClick={onReload} disabled={placing} className="block min-h-[44px] font-bold underline">Refresh shops</button></div>}
   {!pickupOrderingEnabled()&&<p role="status" className="text-sm text-orange-700 dark:text-orange-300">Ordering is temporarily disabled. No order or payment will be submitted.</p>}
   {pending&&<div role="alert" className="text-sm font-bold"><p>A previous confirmed submission has an unresolved outcome. Retry that same request, not a new order.</p>{recovered?<p>Original payment: {recovered.payment_method==="cash"?"Cash at the counter":"Physical card terminal"}.</p>:<p>The previous request cannot be safely verified. Contact support before retrying.</p>}</div>}
   {error&&<div role="alert" className="text-sm text-rose-700 dark:text-rose-300">{error}{!pending&&<button type="button" onClick={()=>setRetry(v=>v+1)} className="block min-h-[44px] font-bold underline">Check total again</button>}</div>}
   {loading&&<p role="status" className="text-sm">Checking the latest pickup total…</p>}
   
   {current&&<div className="space-y-1 rounded-xl border border-slate-200 p-3 dark:border-slate-700"><p className="text-sm font-bold">Verified pickup prices</p>{current.quote.lines.map((line,index)=><div key={line.menu_item_id+"-"+index} className="flex justify-between gap-2 text-sm"><span>{line.quantity} × {line.name}</span><span className="shrink-0">{money(line.line_minor)}</span></div>)}<p className="text-xs">Service fee {money(current.quote.service_fee_minor)} · Pay at shop</p></div>}

  </div>
 </BottomSheet>;
}
