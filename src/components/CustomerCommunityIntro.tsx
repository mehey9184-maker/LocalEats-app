import React,{useEffect,useLayoutEffect,useState,useRef,useId} from "react";
import {CUSTOMER_PROMISE_TAGLINE} from "./CustomerPromise";
import {ExternalLink,PlayCircle,Facebook,Utensils} from "lucide-react";
export const LOCAL_EATS_VIDEO_URL="https://www.facebook.com/reel/4097580040373737/?app=fbl";
export const LOCAL_EATS_FACEBOOK_URL="https://www.facebook.com/profile.php?id=61597127125744";
const label="le-polish-secondary flex min-h-[44px] items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-3 text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-orange-50 dark:hover:bg-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-orange-600";
export function CustomerCommunityLinks(){
 return <div className="grid gap-2 sm:grid-cols-2">
  <a href={LOCAL_EATS_VIDEO_URL} target="_blank" rel="noopener noreferrer" className={label}><span className="flex items-center gap-2"><PlayCircle aria-hidden="true" className="size-4 text-orange-700 dark:text-orange-300"/>How LocalEats works</span><ExternalLink aria-hidden="true" className="size-3 shrink-0"/></a>
  <a href={LOCAL_EATS_FACEBOOK_URL} target="_blank" rel="noopener noreferrer" className={label}><span className="flex items-center gap-2"><Facebook className="size-4 text-[#1877f2]" aria-hidden="true"/>Follow on Facebook</span><ExternalLink aria-hidden="true" className="size-3 shrink-0"/></a>
 </div>;
}
/** One optional welcome for new accounts; links never load until clicked. */
export function CustomerCommunityIntro({uid,createdAt,onFinished}:{uid:string;createdAt?:string|null;onFinished?:()=>void}){
 const [visibleFor,setVisibleFor]=useState<string|null>(null);
 const dialog=useRef<HTMLDialogElement>(null),heading=useRef<HTMLHeadingElement>(null),title=useId();
 const key="localeats-community-intro-v1:"+uid;
 useEffect(()=>{
  const age=Date.now()-Date.parse(createdAt??"");
  if(!uid||!Number.isFinite(age)||age<0||age>24*60*60_000){setVisibleFor(null);onFinished?.();return;}
  try{if(localStorage.getItem(key)==="dismissed"){setVisibleFor(null);onFinished?.();}else setVisibleFor(uid);}catch{setVisibleFor(null);onFinished?.();}
 },[uid,createdAt,key,onFinished]);
 useLayoutEffect(()=>{const d=dialog.current;if(visibleFor!==uid||!d)return;const old=document.body.style.overflow;document.body.style.overflow="hidden";if(!d.open)d.showModal();heading.current?.focus({preventScroll:true});return()=>{if(d.open)d.close();document.body.style.overflow=old;};},[visibleFor,uid]);
 const dismiss=()=>{try{localStorage.setItem(key,"dismissed");localStorage.setItem("localeats_tour_seen","true");localStorage.setItem("localeats_interactive_tour_seen","true");}catch{}setVisibleFor(null);onFinished?.();};
 if(visibleFor!==uid)return null;
 return <dialog ref={dialog} aria-labelledby={title} onCancel={e=>{e.preventDefault();dismiss();}} className="le-onboarding-steady le-polish-dialog le-polish-welcome fixed inset-0 m-auto w-[calc(100%_-_32px)] max-w-md max-h-[90dvh] overflow-y-auto rounded-[32px] bg-white dark:bg-slate-900 text-slate-900 dark:text-white le-polish-inset py-5 sm:py-7 shadow-2xl backdrop:bg-slate-950/45">
  <div className="min-h-0 overflow-y-auto overscroll-contain px-1">
  <p className="mb-3 text-center text-xs font-semibold text-slate-500 dark:text-slate-400">Step 4 of 4 · Welcome</p>
  <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-orange-50 dark:bg-orange-950/40 text-orange-700 dark:text-orange-300"><Utensils className="size-7" aria-hidden="true"/></div>
  <h2 ref={heading} tabIndex={-1} id={title} className="le-polish-heading mt-4 text-center font-display text-2xl font-bold outline-none">Welcome to LocalEats!</h2>
  <p className="mt-2 text-center font-display text-lg font-semibold text-orange-700 dark:text-orange-300">{CUSTOMER_PROMISE_TAGLINE}</p>
  <p className="mt-1 mb-5 text-center text-sm leading-relaxed text-slate-600 dark:text-slate-300">Discover local food. When ordering is available, order ahead and collect at the shop. Support independent businesses near you.</p>
  <div className="rounded-2xl bg-orange-50 dark:bg-orange-950/30 p-4 mb-3"><PlayCircle className="size-8 text-orange-700 dark:text-orange-300 mb-2" aria-hidden="true"/><h3 className="font-bold">See how it works</h3><p className="text-[13px] leading-relaxed text-slate-600 dark:text-slate-300 mt-1 mb-3">Watch our optional introduction on Facebook, then return here when you’re ready.</p><a href={LOCAL_EATS_VIDEO_URL} target="_blank" rel="noopener noreferrer" className="le-polish-primary flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#c2410c] text-white font-semibold text-sm">Watch video <ExternalLink className="size-4" aria-hidden="true"/></a></div>
  <div className="rounded-2xl border border-slate-200 dark:border-slate-700 p-4 mb-4"><Facebook aria-hidden="true" className="size-5 text-[#1877f2] mb-1"/><h3 className="font-bold">Stay in the loop</h3><p className="text-[13px] leading-relaxed text-slate-600 dark:text-slate-300 mt-1 mb-2">LocalEats news and updates.</p><a href={LOCAL_EATS_FACEBOOK_URL} target="_blank" rel="noopener noreferrer" className={label}>Follow on Facebook <ExternalLink aria-hidden="true" className="size-3"/></a></div>
  </div>
  <footer className="shrink-0 pt-3 border-t border-slate-100 dark:border-slate-700">
  <button type="button" onClick={dismiss} className="le-polish-secondary w-full min-h-12 rounded-xl border border-slate-300 dark:border-slate-600 text-slate-800 dark:text-slate-100 font-semibold">Continue to LocalEats</button>
  <p className="mt-2 text-center text-xs text-slate-500 dark:text-slate-400">Both links are always available in Support.</p>
  </footer>
 </dialog>;
}
