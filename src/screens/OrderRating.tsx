import React,{useEffect,useId,useRef,useState} from "react";
import {Star,Check} from "lucide-react";
import type {MealReviewAction} from "../services/pickupMealReview";
interface Props {restaurantName:string;orderReference:string;onAction:(action:MealReviewAction)=>Promise<void>;}
/** One focused pickup-only review; never preselect a rating or claim an unconfirmed save. */
export function OrderRating({restaurantName,orderReference,onAction}:Props){
 const [rating,setRating]=useState<number|null>(null),[comment,setComment]=useState("");
 const [busy,setBusy]=useState(false),[error,setError]=useState("");
 const lock=useRef(false),titleId=useId(),descriptionId=useId();
 const dialog=useRef<HTMLDialogElement>(null),heading=useRef<HTMLHeadingElement>(null);
 useEffect(()=>{
   const element=dialog.current;
   if(!element)return;
   if(!element.open)element.showModal();
   heading.current?.focus({preventScroll:true});
   return()=>{if(element.open)element.close();};
 },[]);
 const perform=async(action:MealReviewAction)=>{
  if(lock.current)return;lock.current=true;setBusy(true);setError("");
  try{await onAction(action);}catch(e){setError(e instanceof Error?e.message:"Your review choice was not confirmed. Try again.");}
  finally{lock.current=false;setBusy(false);}
 };
 const focus="focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600";
 const secondary=`le-polish-secondary min-h-[44px] flex-1 rounded-xl px-2 text-[14px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-50 ${focus}`;
 return <dialog ref={dialog} aria-labelledby={titleId} aria-describedby={descriptionId}
   onCancel={e=>{e.preventDefault();if(!lock.current)void perform({action:"later"});}}
   className="le-polish-dialog le-polish-rating fixed inset-0 m-auto w-[calc(100%_-_32px)] max-w-[400px] max-h-[calc(100dvh_-_32px)] overflow-y-auto overscroll-contain rounded-[24px] border border-slate-200/80 bg-white text-slate-900 dark:bg-slate-800 dark:text-slate-100 dark:border-slate-700 le-polish-inset py-5 shadow-[0_10px_36px_rgba(15,23,42,0.24),0_2px_8px_rgba(15,23,42,0.10)] backdrop:bg-slate-900/35">
  <div className="text-center">
   <span className="mx-auto mb-2 size-10 grid place-items-center rounded-2xl bg-orange-100 text-orange-800 dark:bg-orange-950/60 dark:text-orange-200"><Star aria-hidden="true" className="size-5"/></span>
   <h2 ref={heading} tabIndex={-1} id={titleId} className="le-polish-heading font-display text-[23px] font-bold leading-tight outline-none">How was your meal?</h2>
   <p id={descriptionId} className="mt-1 font-medium text-[14px] text-slate-700 dark:text-slate-200 break-words">Rate <span className="font-semibold">{restaurantName}</span>.</p>
  </div>
  <form onSubmit={e=>{e.preventDefault();if(rating!==null)void perform({action:"submit",rating,comment:comment.trim()});}} className="mt-4 space-y-4">
   <fieldset disabled={busy}>
    <legend className="sr-only">Your rating</legend>
    <div className="flex justify-center gap-0.5" role="group" aria-label="Rate meal from 1 to 5 stars">{[1,2,3,4,5].map(star=><button key={star} type="button" aria-label={`Rate ${star} star${star===1?"":"s"}`} aria-pressed={rating===star} onClick={()=>setRating(star)}
     className={`le-polish-star size-[44px] shrink-0 grid place-items-center rounded-xl ${focus}`}><Star aria-hidden="true" className={`size-8 transition-colors motion-reduce:transition-none ${rating!==null&&star<=rating?"fill-orange-400 text-orange-800 dark:text-orange-300":"text-slate-400 dark:text-slate-400"}`}/></button>)}</div>
    <p aria-live="polite" className="text-center text-[13px] font-medium text-slate-600 dark:text-slate-300">{rating===null?"Tap a star":`${rating} of 5 stars`}</p>
    <label className="block mt-3 text-[13px] font-medium">Optional comment<textarea value={comment} maxLength={300} onChange={e=>setComment(e.target.value)} placeholder="Share a little feedback…" className={`le-polish-field mt-1 w-full min-h-[72px] resize-y rounded-xl border border-slate-300 dark:border-slate-600 bg-transparent p-3 text-[16px] sm:text-[14px] ${focus}`}/></label>
   </fieldset>
   {error&&<p role="alert" className="text-[13px] font-medium text-rose-700 dark:text-rose-300">{error}</p>}
   <button type="submit" disabled={rating===null||busy} className={`le-polish-primary w-full min-h-[48px] px-4 rounded-xl bg-[#c2410c] hover:bg-orange-800 text-[14px] font-semibold text-white motion-safe:active:scale-[0.98] transition-transform motion-reduce:transition-none disabled:opacity-50 ${focus}`}><Check className="inline size-4 mr-1" aria-hidden="true"/>{busy?"Saving…":"Submit review"}</button>
  </form>
  <div className="mt-1 flex items-center gap-1">
   <button type="button" disabled={busy} onClick={()=>void perform({action:"later"})} className={secondary}>Remind me later</button>
   <button type="button" disabled={busy} onClick={()=>void perform({action:"skip"})} className={secondary}>Skip</button>
  </div>
 </dialog>;
}
