import type {ServerRecoveryState} from "../services/pickupCreateRecovery";
import React,{useEffect,useId,useRef,useState} from "react";
import {ArrowLeft,ArrowRight,CheckCircle2,Loader2,MapPin,X} from "lucide-react";
import type {PickupQuote} from "../pickup/client";
import {verifiedPickupPaymentMethods,type PickupPaymentMethod} from "../services/pickupPaymentPolicy";
type Props={
 recoveryOnly?:boolean; stage:"details"|"review"; busy:boolean; quoteChecking?:boolean; progress:string; shopName:string; address?:string; count:number; estimate:number;
 name:string; phone:string; payment:"cash"|"card_machine"; cashDisabled:boolean; paymentMethods?:PickupPaymentMethod[]|null; errors:Record<string,string>;
 nameRef:React.RefObject<HTMLInputElement|null>; phoneRef:React.RefObject<HTMLInputElement|null>;
 onName:(value:string)=>void; onPhone:(value:string)=>void; onPayment:(value:"cash"|"card_machine")=>void;
 onClose:()=>void; onReview:()=>void; onEdit:()=>void; onPlace:()=>void; onRetryQuote:()=>void; onStopQuote:()=>void; onRetryPrevious:()=>void;
 priceConflict?:{previousTotalMinor:number;currentTotalMinor:number}|null; onReviewUpdatedPrice?:()=>void; updatedReview?:boolean;
 quote:PickupQuote|null; reviewNotes?:{id:string;notes:string}[]; error:string; locationIssue?:string|null; enabled:boolean; canSubmit:boolean; unresolved:boolean; retrySummary?:{count:number;totalMinor:number;shopName?:string}|null; manualRecovery?:boolean; recovery?:ServerRecoveryState|null; recoveryChecking?:boolean; legacyManual?:boolean; staleLocalDraft?:boolean;
 onCheckRecovery?:()=>void; onResolveRecovery?:(action:"acknowledge"|"discard")=>void; onClearStaleDraft?:()=>void; onOpenOrders?:()=>void; shopMissing:boolean; online:boolean;
 confirmedPickup:{id:string;shopName:string;title:string}|null; onDone:()=>void;
};
const primary="le-polish-primary w-full min-h-12 rounded-2xl bg-[#c2410c] hover:bg-orange-800 text-white font-bold px-4 py-3 flex items-center justify-center gap-2 disabled:opacity-50 motion-safe:active:scale-[0.98] transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600";
const secondary="le-polish-secondary min-h-[44px] rounded-xl px-3 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-orange-600";
const money=(amount:number)=>"R "+amount.toFixed(2);
/** Presentation only. Quote and submission remain in the authoritative checkout service. */
export function PickupCheckoutSheet(p:Props){
 const dialog=useRef<HTMLDialogElement>(null),heading=useRef<HTMLHeadingElement>(null),title=useId();
 useEffect(()=>{const d=dialog.current;if(!d)return;const overflow=document.body.style.overflow;document.body.style.overflow="hidden";if(!d.open)d.showModal();return()=>{if(d.open)d.close();document.body.style.overflow=overflow;};},[]);
 useEffect(()=>heading.current?.focus({preventScroll:true}),[p.stage,p.confirmedPickup?.id]);
 const [confirmDiscard,setConfirmDiscard]=useState(false);
 useEffect(()=>setConfirmDiscard(false),[p.recovery?.revision,p.recovery?.key]);
 const discard=()=>{if(confirmDiscard)p.onResolveRecovery?.("discard");else setConfirmDiscard(true);};
 const success=p.confirmedPickup;
 const methodPolicy=verifiedPickupPaymentMethods(p.paymentMethods);
 const policyKnown=p.paymentMethods!=null;
 const selectedAvailable=methodPolicy.includes(p.payment);
 const paymentChoices=<fieldset className="space-y-2"><legend className="font-semibold text-sm mb-2">Pay at the shop</legend>
  {methodPolicy.length>0?<div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-2">{methodPolicy.map(method=>
   <label key={method} className={"flex min-h-12 items-center gap-2 rounded-xl border px-3 text-sm font-medium "+(p.payment===method?"border-orange-600 bg-orange-50 dark:bg-orange-950/30":"border-slate-200 dark:border-slate-700")}><input type="radio" name="pickup-sheet-payment" checked={p.payment===method} disabled={p.busy} onChange={()=>p.onPayment(method)} className="size-5 accent-orange-600"/>{method==="cash"?"Cash":"Physical card machine"}</label>)}</div>:null}
  {!policyKnown?<p className="text-xs text-slate-600 dark:text-slate-300">Payment availability is checked when you review your order.</p>:methodPolicy.length===0?<p role="alert" className="text-sm text-orange-800 dark:text-orange-300">This shop has not confirmed its payment methods. Check again later.</p>:!selectedAvailable?<p role="alert" className="text-sm text-orange-800 dark:text-orange-300">Choose an available payment method to check the price.</p>:<p className="text-xs text-slate-600 dark:text-slate-300">Payment availability is checked again before your order is sent.</p>}
 </fieldset>;
 const step = success ? 4 : p.stage === "review" ? 3 : 2;
 const progressBar=<div className="le-polish-progress mt-3" role="progressbar" aria-label="Order progress" aria-valuemin={0} aria-valuemax={4} aria-valuenow={step} aria-valuetext={step===4?"Order sent":`Step ${step} of 4`}>
   <div className="flex gap-1.5" aria-hidden="true">{[1,2,3,4].map(n=><span key={n} className={"le-progress-segment "+(n<=step?"le-step-filled":"")}/>)}</div>
   <div className="mt-1.5 grid grid-cols-4 text-[11px] sm:text-xs font-semibold text-slate-500 dark:text-slate-400" aria-hidden="true">{["Cart","Details","Review","Sent"].map((label,i)=><span key={label} className={(i+1===step?"text-orange-700 dark:text-orange-300 ":"")+(i===3?"text-right":i===0?"":"text-center")}>{label}</span>)}</div>
 </div>;
 const field="le-polish-field w-full min-h-12 rounded-xl border border-slate-300 dark:border-slate-600 bg-transparent px-3 text-base focus-visible:outline-orange-600";
 return <dialog ref={dialog} aria-labelledby={title} onCancel={e=>{e.preventDefault();if(success)p.onDone();else if(!p.busy)p.onClose();}}
  className={"le-polish-dialog pickup-checkout-sheet fixed max-h-[90dvh] overflow-y-auto overscroll-contain bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 shadow-2xl backdrop:bg-slate-950/45 "+(success?"inset-0 m-auto w-[calc(100%_-_32px)] max-w-[420px] rounded-[30px]":"bottom-0 inset-x-0 mx-auto mb-0 mt-auto w-full max-w-[520px] rounded-t-[30px] sm:rounded-[30px] sm:inset-0 sm:m-auto")}>
  {success?<div className="px-6 py-8 text-center">{progressBar}
    <div className="mx-auto mt-5 mb-6 size-[144px] grid place-items-center rounded-full bg-orange-50 dark:bg-orange-950/40">
      <svg aria-hidden="true" viewBox="0 0 120 120" className="size-32"><circle cx="60" cy="60" r="50" stroke="#e2e8f0" strokeWidth="6" fill="none"/><circle cx="60" cy="60" r="50" pathLength="1" stroke="#c2410c" strokeWidth="6" strokeLinecap="round" fill="none" className="pickup-success-ring" transform="rotate(-90 60 60)"/><path d="M37 60 L53 76 L85 43" pathLength="1" stroke="#15803d" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" fill="none" className="pickup-success-tick"/></svg>
    </div>
    <h2 ref={heading} tabIndex={-1} id={title} className="le-polish-heading font-display text-3xl font-bold outline-none">{success.title}</h2>
    <p className="mt-2 font-medium text-slate-700 dark:text-slate-200">{success.shopName}</p>
    <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">Order #{success.id.slice(0,8)} · Await confirmation. Pay at pickup.</p>
    {p.count>0&&<p role="status" className="mt-3 text-sm text-slate-700 dark:text-slate-200">{p.count} {p.count===1?"item remains":"items remain"} in your basket. Review before placing another order.</p>}
    <button onClick={p.onDone} disabled={p.busy} type="button" className={primary+" mt-7"}>{p.busy?"Confirming receipt…":p.recoveryOnly?"Back to Orders":"Back to Home"} <ArrowRight aria-hidden="true" className="size-4"/></button>
  </div>:<>
   <header className="sticky top-0 z-10 bg-white dark:bg-slate-900 le-polish-inset pt-4 pb-3 border-b border-slate-100 dark:border-slate-800">
    <div aria-hidden="true" className="mx-auto mb-3 h-1.5 w-11 bg-slate-300 dark:bg-slate-600 rounded-full"/>
    <div className="flex items-start justify-between gap-2">
      <div><p className="text-xs font-semibold text-orange-700 dark:text-orange-300">{p.recoveryOnly?"Pickup recovery":p.stage==="details"?"Step 2 of 4":"Step 3 of 4"}</p>
      <h2 ref={heading} tabIndex={-1} id={title} className="le-polish-heading font-display text-xl font-bold leading-tight outline-none">{p.recoveryOnly?"Previous submission":p.stage==="details"?"Pickup details":p.enabled?"Review order":"Price review"}</h2></div>
      <button type="button" aria-label="Close checkout" onClick={p.onClose} disabled={p.busy} className="min-h-[44px] min-w-[44px] grid place-items-center rounded-full text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"><X aria-hidden="true" className="size-5"/></button>
    </div>{!p.recoveryOnly&&progressBar}
   </header>
   <div className="le-polish-inset pt-5 pb-4 space-y-4" aria-busy={p.busy}>
     {!p.enabled&&<p role="status" className="text-sm text-orange-800 dark:text-orange-300">{p.recoveryOnly?"Order recovery is paused.":"Ordering paused. Browse your cart; no order or payment sent."}</p>}
     {!p.recoveryOnly&&!p.recovery?.key&&!p.unresolved&&p.locationIssue&&p.locationIssue!==p.error&&<p role="alert" className="text-sm text-orange-800 dark:text-orange-300">{p.locationIssue}</p>}
     {!p.recoveryOnly&&!p.recovery?.key&&!p.locationIssue&&p.shopMissing&&<p role="alert" className="text-sm text-orange-800 dark:text-orange-300">Shop unavailable. Go back and refresh menu.</p>}
     {!p.online&&<p role="alert" className="text-sm text-orange-800 dark:text-orange-300">{p.recoveryOnly?"Offline. Reconnect to check previous submissions.":"Offline. Your basket stays here. Reconnect to check the price."}</p>}
     {!p.recoveryOnly&&p.recovery?.phase!=="reserved"&&p.recovery?.phase!=="committed"&&<>
     <div className="flex items-start gap-3">
       <span className="size-10 rounded-xl bg-orange-50 dark:bg-orange-950/50 grid place-items-center text-orange-700 dark:text-orange-300 shrink-0"><MapPin aria-hidden="true" className="size-5"/></span>
       <div className="min-w-0"><h3 className="font-display font-bold">{p.shopName}</h3><p className="text-sm text-slate-600 dark:text-slate-300 break-words">{p.address || "Pickup at the shop"}</p></div>
     </div>
     {p.stage==="details"?<>
       <section className="rounded-xl bg-slate-50 dark:bg-slate-800 px-3 py-2 flex items-center justify-between gap-2"><span className="text-sm font-medium">Estimated total · {p.count} {p.count===1?"item":"items"}</span><span className="font-bold">{money(p.estimate)}</span></section>
       <div className="space-y-3">
        <label className="block text-sm font-semibold">Pickup name<input ref={p.nameRef} value={p.name} onChange={e=>p.onName(e.target.value)} aria-invalid={!!p.errors.name} aria-describedby={p.errors.name?"pickup-name-error":undefined} className={field+" mt-1"+(p.errors.name?" field-attention":"")} autoComplete="name"/>{p.errors.name&&<span id="pickup-name-error" role="alert" className="text-xs text-red-700 dark:text-red-300">{p.errors.name}</span>}</label>
        <label className="block text-sm font-semibold">Mobile number<input ref={p.phoneRef} type="tel" value={p.phone} onChange={e=>p.onPhone(e.target.value)} aria-invalid={!!p.errors.phone} aria-describedby={p.errors.phone?"pickup-phone-error":undefined} className={field+" mt-1"+(p.errors.phone?" field-attention":"")} autoComplete="tel" inputMode="tel"/>{p.errors.phone&&<span id="pickup-phone-error" role="alert" className="text-xs text-red-700 dark:text-red-300">{p.errors.phone}</span>}</label>
       </div>
       {paymentChoices}
     </>:<>
       <div className="flex justify-between items-center gap-2 text-sm"><span className="text-slate-600 dark:text-slate-300">{p.name} · {p.phone}</span><button type="button" disabled={p.busy} onClick={p.onEdit} className="font-semibold text-orange-700 dark:text-orange-300 hover:underline min-h-11">Edit</button></div>
       {paymentChoices}
       {p.updatedReview&&p.quote&&<p role="status" className="text-sm text-emerald-800 dark:text-emerald-300">Previous request cleared. No order was placed from that request. Confirm the updated total below.</p>}
       {p.quote&&<section className="space-y-2"><h3 className="font-semibold">Your meal</h3><ul className="divide-y divide-slate-200 dark:divide-slate-700">{p.quote.lines.map(line=><li key={line.menu_item_id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 py-2 text-sm"><span className="min-w-0 [overflow-wrap:anywhere]">{line.quantity} × {line.name}{p.reviewNotes?.find(note=>note.id===line.menu_item_id)?.notes&&<span className="block text-xs text-slate-600 dark:text-slate-300">Your instructions: {p.reviewNotes.find(note=>note.id===line.menu_item_id)?.notes}</span>}</span><span className="font-semibold text-right tabular-nums [overflow-wrap:anywhere]">{money(line.line_minor/100)}</span></li>)}</ul><div className="flex justify-between gap-2 text-sm text-slate-600 dark:text-slate-300"><span>Subtotal</span><span>{money(p.quote.subtotal_minor/100)}</span></div><div className="flex justify-between gap-2 text-sm text-slate-600 dark:text-slate-300"><span>Service fee</span><span className="flex flex-wrap justify-end gap-x-2">{p.quote.service_fee_minor===0&&<span className="font-semibold text-emerald-700 dark:text-emerald-300">Promotion</span>}{money(p.quote.service_fee_minor/100)}</span></div>{(p.quote.delivery_fee_minor??0)>0&&<p className="flex justify-between gap-2 text-sm text-slate-600 dark:text-slate-300"><span>Delivery fee</span><span>{money((p.quote.delivery_fee_minor??0)/100)}</span></p>}{(p.quote.discount_minor??0)>0&&<p className="flex justify-between gap-2 text-sm text-slate-600 dark:text-slate-300"><span>Discount</span><span>−{money((p.quote.discount_minor??0)/100)}</span></p>}<p className="pt-2 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2 font-bold"><span>Total to pay at shop</span><span className="text-xl tabular-nums">{money(p.quote.total_minor/100)}</span></p></section>}
       {!p.quote&&p.busy&&<div className="py-5 text-center text-sm"><Loader2 aria-hidden="true" className="size-7 mx-auto mb-2 animate-spin motion-reduce:animate-none text-orange-600"/><p role="status">{p.progress}</p>{p.quoteChecking&&<button type="button" className={secondary} onClick={p.onStopQuote}>Stop checking price</button>}</div>}
       {p.quote&&p.enabled&&p.quote.can_submit!==true&&selectedAvailable&&<p role="alert" className="text-sm text-orange-800 dark:text-orange-300">Pickup ordering is not enabled for this shop or account right now. Try again later.</p>}
       {p.canSubmit&&<p className="text-sm text-slate-600 dark:text-slate-300">Wait for confirmation. Pay at pickup.</p>}
     </>}
     </>}
     {p.recoveryOnly&&p.recovery?.phase==="clear"&&!p.manualRecovery&&!p.staleLocalDraft&&<p role="status" className="text-sm font-semibold text-slate-900 dark:text-white">No unresolved submission.</p>}
     {p.error&&<p role="alert" className="rounded-xl bg-orange-50 dark:bg-orange-950/40 p-3 text-sm text-orange-800 dark:text-orange-200">{p.error}</p>}
     {p.recoveryChecking&&<p role="status" className="text-sm text-slate-600 dark:text-slate-300">Checking previous orders…</p>}
     {p.manualRecovery&&!p.recoveryChecking&&<p role="alert" className="text-sm text-orange-800 dark:text-orange-300">{p.legacyManual?"Previous order recovery could not be verified. Check Orders and contact support before ordering again.":"Previous order status is unavailable. Check again before ordering."}</p>}
     {p.recovery?.phase==="committed"&&<p role="status" className="text-sm font-semibold text-slate-900 dark:text-white">Previous pickup #{p.recovery.order_id?.slice(0,8)} was sent. Check Orders before placing another. Completed pickups appear in History.</p>}
     {p.recovery?.phase==="reserved"&&<section className="space-y-2" aria-label="Previous pickup request">
       <h3 className="font-semibold">Previous request</h3>
       <p role="status" className="text-sm text-orange-800 dark:text-orange-300">{p.priceConflict?"The original pickup request is still awaiting a confirmed outcome.":"This pickup is reserved but not yet confirmed. Retry sends only the original request, not changes to your basket."}</p>
       {p.retrySummary&&<div className="rounded-xl bg-slate-50 dark:bg-slate-800 p-3 text-sm space-y-1">
         <p className="font-medium">{p.retrySummary.shopName??"Original pickup shop"}</p>
         <p className="flex justify-between gap-2"><span>{p.retrySummary.count} {p.retrySummary.count===1?"item":"items"} · Pay at shop</span><b>{money(p.retrySummary.totalMinor/100)}</b></p>
       </div>}
       {p.priceConflict?<div className="rounded-xl border border-amber-200 bg-amber-50 dark:bg-amber-950/30 p-3 space-y-2 text-sm" aria-label="Updated pickup price">
         <h3 className="font-semibold">Price updated</h3>
         <div className="flex justify-between gap-2"><span>Previous price</span><b>{money(p.priceConflict.previousTotalMinor/100)}</b></div>
         <div className="flex justify-between gap-2"><span>Updated total</span><b>{money(p.priceConflict.currentTotalMinor/100)}</b></div>
         <p>Your items are unchanged. Review the new total; we’ll check that the previous request was not sent. You’ll confirm again before placing an order.</p>
       </div>:<p className="text-xs text-slate-600 dark:text-slate-300">Discard the reserved request safely if you want to review a different basket.</p>}
     </section>}
     {p.staleLocalDraft&&<p role="status" className="text-sm text-slate-600 dark:text-slate-300">A saved draft is no longer reserved. Check Orders before clearing this draft and starting a new quote.</p>}
     {p.unresolved&&!p.priceConflict&&p.recovery?.phase==="reserved"&&<p role="alert" className="text-sm text-orange-800 dark:text-orange-300">Previous order unconfirmed. Check it before ordering again.</p>}
   </div>
   <footer className="sticky bottom-0 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 le-polish-inset py-4 pb-[max(1rem,env(safe-area-inset-bottom))] space-y-2">
    {p.manualRecovery?<button type="button" disabled={p.busy||p.recoveryChecking} className={primary} onClick={p.legacyManual?p.onClose:p.onCheckRecovery}>{p.recoveryChecking?"Checking…":p.legacyManual?"Close checkout":"Check previous order"}</button>:
     p.recovery?.phase==="committed"?<button type="button" disabled={p.busy||!p.online} className={primary} onClick={()=>p.onResolveRecovery?.("acknowledge")}>Acknowledge previous order</button>:
     p.recovery?.phase==="reserved"&&!p.unresolved?<button type="button" disabled={p.busy||!p.online} className={primary} onClick={discard}>{confirmDiscard?"Confirm discard":"Discard reserved request"}</button>:
     p.staleLocalDraft?<button type="button" disabled={p.busy} className={primary} onClick={p.onClearStaleDraft}>Clear saved draft</button>:
     p.priceConflict&&p.unresolved&&p.enabled?<button type="button" disabled={p.busy||!p.online} className={primary} onClick={p.onReviewUpdatedPrice}>{p.busy?p.progress:"Review updated order"}</button>:
     p.unresolved&&p.enabled?<button type="button" disabled={p.busy||!p.online} className={primary} onClick={p.onRetryPrevious}>{p.busy?p.progress:"Retry previous order"}</button>:p.recoveryOnly?<button type="button" className={primary} onClick={p.onClose} disabled={p.busy}>Back to Orders</button>:p.stage==="details"?
    <button type="button" disabled={p.busy||(p.shopMissing&&!p.locationIssue)||!p.count||!p.online} onClick={p.onReview} className={primary}>{p.enabled?"Review order":"Check pickup price"} <ArrowRight className="size-4" aria-hidden="true"/></button>:
    p.locationIssue?<button type="button" disabled={p.busy} onClick={p.onClose} className={primary}>Back to browsing</button>:
    <button type="button" disabled={p.busy||!p.online||(!!p.quote&&!p.canSubmit)} onClick={p.quote?p.onPlace:p.onRetryQuote} className={primary}>{p.busy?<><Loader2 aria-hidden="true" className="size-5 animate-spin motion-reduce:animate-none"/>{p.progress}</>:p.quote?p.canSubmit?"Place order · "+money(p.quote.total_minor/100):p.enabled?selectedAvailable?"Ordering unavailable":"Choose payment method":"Price checked · ordering paused":"Check pickup price"}</button>}
    {!p.recoveryOnly&&p.stage==="review"&&p.quote&&!p.canSubmit&&!p.busy&&p.online&&!p.unresolved&&!p.manualRecovery&&(!p.recovery||p.recovery.phase==="clear")&&<button type="button" onClick={p.onRetryQuote} className={secondary+" w-full"}>Check payment methods again</button>}
    {confirmDiscard&&<p role="alert" className="text-sm text-orange-800 dark:text-orange-300">Discard applies only if the request has not been sent. If it was sent, check Orders instead.</p>}
    {p.recovery?.phase==="committed"&&p.onOpenOrders&&<button type="button" disabled={p.busy} className={secondary+" w-full"} onClick={p.onOpenOrders}>View Orders</button>}
    {p.recovery?.phase==="reserved"&&p.unresolved&&<button type="button" disabled={p.busy||!p.online} className={secondary+" w-full"} onClick={discard}>{confirmDiscard?"Confirm discard":"Discard reserved request"}</button>}
    {!p.recoveryOnly&&p.stage==="review"&&!p.busy&&!p.manualRecovery&&!p.staleLocalDraft&&(!p.recovery||p.recovery.phase==="clear")&&<button type="button" onClick={p.onEdit} className={secondary+" w-full inline-flex items-center justify-center gap-2"}><ArrowLeft className="size-4" aria-hidden="true"/>Edit details</button>}
   </footer>
  </>}
 </dialog>;
}
