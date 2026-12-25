import {useLayoutEffect,useRef,useState} from "react";
import {ShieldCheck,MapPin,ShoppingBag,Cookie,ChevronLeft,ChevronRight,Check} from "lucide-react";
import {LocalEatsLogo} from "./LocalEatsLogo";
import {cookieChoice,saveEntryChoices,ENTRY_CHANGED,type EntryCookieChoice} from "../services/entryConsent";
const cards=[
 {icon:MapPin,title:"Find food near you",detail:"Allow location access when you want to find nearby shops. You can change browser permissions anytime."},
 {icon:ShoppingBag,title:"Order ahead, collect locally",detail:"When pickup ordering is available, review your total before sending an order. Collect from the shop and pay there. Your contact and order details help the shop prepare your pickup."},
 {icon:Cookie,title:"Your information, your choice",detail:"Account and session information helps the app work. Optional app improvement preferences are separate from essential storage. You can revisit your choices in Settings."},
];
export function CustomerEntryConsent({uid,existingCookies,newAccount,onFinished,onLeave}:{uid:string;existingCookies:EntryCookieChoice|null;newAccount:boolean;onFinished:()=>void;onLeave?:()=>Promise<void>}){
 const dialog=useRef<HTMLDialogElement>(null), heading=useRef<HTMLHeadingElement>(null), start=useRef<number|null>(null);
 const [card,setCard]=useState(0),[error,setError]=useState(""),[custom,setCustom]=useState(false),[choices,setChoices]=useState(existingCookies??cookieChoice(false));
 useLayoutEffect(()=>{const el=dialog.current;if(!el)return;const prior=document.body.style.overflow;document.body.style.overflow="hidden";if(!el.open)el.showModal();heading.current?.focus({preventScroll:true});return()=>{if(el.open)el.close();document.body.style.overflow=prior;};},[]);
 const [pendingChoice,setPendingChoice]=useState<EntryCookieChoice|null>(null),[leaving,setLeaving]=useState(false);
 const save=(value:EntryCookieChoice)=>{setPendingChoice(value);try{saveEntryChoices(localStorage,uid,value);window.dispatchEvent(new Event(ENTRY_CHANGED));onFinished();}catch{setError("Your choices were not fully saved. Enable site storage and retry, or sign out to browse without your account.");}};
 const leave=async()=>{if(!onLeave||leaving)return;setLeaving(true);try{await onLeave();}catch{setError("Sign out was not confirmed. Please try again.");}finally{setLeaving(false);}};
 const info=cards[card],Icon=info.icon;
 return <dialog ref={dialog} aria-labelledby="entry-title" onCancel={e=>e.preventDefault()} className="le-onboarding-steady fixed inset-0 m-auto h-[100dvh] max-h-none w-full max-w-md overflow-hidden bg-white dark:bg-slate-950 text-slate-900 dark:text-white backdrop:bg-slate-50 dark:backdrop:bg-slate-950">
  <div className="mx-auto flex h-full min-h-0 w-full flex-col px-4 sm:px-6 pb-[max(1rem,env(safe-area-inset-bottom))]">
   <header className="flex shrink-0 justify-center pt-4 pb-2"><LocalEatsLogo width={151} height={41}/></header>
   {newAccount&&<div className="shrink-0 pb-2" aria-label="Step 3 of 4"><div className="flex justify-between text-xs font-bold text-slate-600 dark:text-slate-300"><span>Step 3 of 4</span><span>Privacy & choices</span></div><div className="mt-2 grid grid-cols-4 gap-1.5" aria-hidden="true">{[0,1,2,3].map(n=><span key={n} className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden"><span className={`block h-full rounded-full bg-orange-500 ${n<2?"w-full":n===2?"w-1/2":"w-0"}`}/></span>)}</div></div>}
   <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain pb-2">
   <div className="rounded-3xl border border-slate-200 dark:border-slate-800 p-4 text-center">
    <div className="mx-auto flex size-12 items-center justify-center rounded-full border border-orange-200 bg-orange-50 text-orange-700 dark:bg-orange-950/40 dark:text-orange-300"><ShieldCheck className="size-6" aria-hidden="true"/></div>
    <h1 id="entry-title" ref={heading} tabIndex={-1} className="mt-2 font-display text-2xl font-bold tracking-tight outline-none">Before you explore</h1>
    <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-300">A quick look at how LocalEats works.</p>
   </div>
   <div className="mt-4 rounded-3xl border border-slate-200 dark:border-slate-800 p-4 text-center" onTouchStart={e=>{start.current=e.touches[0].clientX;}} onTouchEnd={e=>{const x=start.current;start.current=null;if(x!==null){const d=e.changedTouches[0].clientX-x;if(Math.abs(d)>45)setCard(c=>Math.max(0,Math.min(cards.length-1,c+(d<0?1:-1))));}}}>
    <Icon className="size-8 mx-auto text-orange-700 dark:text-orange-300" aria-hidden="true"/>
    <h2 className="mt-2 font-display text-lg font-bold">{info.title}</h2>
    <p className="mt-2 min-h-[70px] text-sm leading-relaxed text-slate-600 dark:text-slate-300">{info.detail}</p>
    <div className="mt-1 flex items-center justify-between">
     <button type="button" disabled={card===0} onClick={()=>setCard(c=>c-1)} aria-label="Previous privacy card" className="size-11 rounded-xl border border-slate-200 dark:border-slate-700 grid place-items-center disabled:opacity-35"><ChevronLeft aria-hidden="true"/></button>
     <span className="flex gap-2" aria-label={`Card ${card+1} of 3`}>{cards.map((_,i)=><span key={i} className={`size-2 rounded-full ${i===card?"bg-orange-500":"bg-slate-300 dark:bg-slate-700"}`}/>)}</span>
     <button type="button" disabled={card===cards.length-1} onClick={()=>setCard(c=>c+1)} aria-label="Next privacy card" className="size-11 rounded-xl border border-slate-200 dark:border-slate-700 grid place-items-center disabled:opacity-35"><ChevronRight aria-hidden="true"/></button>
    </div>
   </div>
   <details className="mt-3 rounded-2xl border border-slate-200 dark:border-slate-700 p-3"><summary className="cursor-pointer min-h-9 text-sm font-semibold">See all information</summary><ul className="space-y-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{cards.map(c=><li key={c.title}><strong>{c.title}</strong><p>{c.detail}</p></li>)}</ul></details>
   </div>
   <div className="shrink-0 border-t border-slate-100 dark:border-slate-800 pt-2 space-y-1.5 max-h-[52dvh] overflow-y-auto">
    <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">Continuing acknowledges this privacy information for your account. Optional cookie choices apply to this browser.</p>
    {existingCookies?<button type="button" className="le-polish-primary w-full min-h-12 rounded-xl bg-[#c2410c] text-white font-bold" onClick={()=>save(existingCookies)}>Continue with saved choices <Check className="inline size-4"/></button>:<>
     <button type="button" className="le-polish-primary w-full min-h-12 rounded-xl bg-[#c2410c] text-white font-bold" onClick={()=>save(cookieChoice(true))}>Acknowledge & accept all</button>
     <button type="button" className="w-full min-h-12 rounded-xl border border-slate-300 dark:border-slate-700 font-semibold" onClick={()=>save(cookieChoice(false))}>Acknowledge & essential only</button>
    </>}
    <button type="button" onClick={()=>setCustom(v=>!v)} className="w-full min-h-11 text-sm font-semibold text-orange-700 dark:text-orange-300" aria-expanded={custom}>Cookie options</button>
    {custom&&<div className="space-y-2 rounded-2xl border border-slate-200 dark:border-slate-700 p-3">
      {([["persistence","Remember your basket"],["personalization","Personalized food picks"],["analytics","App improvements"]] as const).map(([k,label])=><label key={k} className="flex items-center justify-between min-h-11 gap-2 text-sm">{label}<input type="checkbox" checked={choices[k]} onChange={e=>setChoices(prev=>({...prev,[k]:e.target.checked}))} className="size-5 accent-orange-600"/></label>)}
      <button type="button" className="w-full min-h-11 rounded-xl bg-[#c2410c] text-white font-bold" onClick={()=>save(choices)}>Save choices & continue</button>
    </div>}
    {error&&<div className="space-y-1.5"><p role="alert" className="text-sm text-red-600 dark:text-red-300">{error}</p>
      {pendingChoice&&<button type="button" onClick={()=>save(pendingChoice)} disabled={leaving} className="w-full min-h-11 rounded-xl border border-slate-300 dark:border-slate-700 font-semibold">Retry saving</button>}
      {onLeave&&<button type="button" onClick={()=>void leave()} disabled={leaving} className="w-full min-h-11 text-sm font-semibold text-orange-700 dark:text-orange-300">{leaving?"Signing out…":"Sign out"}</button>}
    </div>}
   </div>
  </div>
 </dialog>;
}
