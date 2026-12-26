import {ScreenSkeleton} from "../components/ScreenSkeleton";
import {useEffect,useRef,useState} from 'react';
import {motion,useReducedMotion} from 'motion/react';
import {ArrowLeft,RefreshCw,ShoppingBag,Check,Clock,ChefHat,PackageCheck,ChevronDown,ChevronUp,MapPin} from 'lucide-react';
import type {PickupTrackingOrder} from '../pickup/client';
import type {Shop} from '../types';
import {pickupDirectionsUrl} from '../services/customerNotificationExperience';
import {PickupOrderTabs} from '../components/PickupOrderTabs';
import {trackingPickups} from '../services/pickupOrderViews';

interface Props {
 signedIn:boolean; orders:PickupTrackingOrder[]|null; error:boolean; refreshing:boolean; shops:Shop[];
 trackingComplete?:boolean;
 onCheckPreviousSubmission?:()=>void;
 changesEnabled:boolean; hasPendingCancellation:(order:PickupTrackingOrder)=>boolean;
 onCancel:(order:PickupTrackingOrder,reason:string)=>Promise<unknown>;
 onReadyReminder?:(orderId:string,action:'snooze'|'acknowledge',feedback?:{inlineFeedback?:boolean})=>boolean|void;
 isReadyAcknowledged?:(orderId:string)=>boolean;
 attentionMotion?:boolean;
 focusedOrderId?:string;
 onBack:()=>void; onRetry:()=>void; onHistory:()=>void; onSignIn:()=>void; onBrowse:()=>void;
}
const stages=[{status:'pending',label:'Pending',icon:Clock},{status:'preparing',label:'Preparing',icon:ChefHat},
 {status:'ready_for_pickup',label:'Ready',icon:PackageCheck},{status:'collected',label:'Collected',icon:Check}];
const descriptions:Record<string,string>={pending:'Waiting for the shop to accept.',
 preparing:'The kitchen is preparing your food.',ready_for_pickup:'Collect at the shop.'};
const cardShadow="le-polish-card shadow-[0_2px_6px_rgba(15,23,42,0.075),0_9px_24px_rgba(15,23,42,0.065)] dark:shadow-[0_6px_18px_rgba(0,0,0,0.25)]";
const actionFeedback='focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600';

export function PickupTrackingScreen(props:Props){
 const {signedIn,orders,error,refreshing,shops,changesEnabled,onBack,onRetry,onHistory,onSignIn,onBrowse}=props;
 const [editing,setEditing]=useState<string|null>(null),[reason,setReason]=useState('');
 const [busy,setBusy]=useState<string|null>(null),[notice,setNotice]=useState(''),[actionError,setActionError]=useState('');
 const reduceMotion=useReducedMotion();
 const locked=useRef(false);
 const focusedOrder=useRef<HTMLElement|null>(null);
 const [expandedAcknowledged,setExpandedAcknowledged]=useState<string|null>(null);
 const [focusFolded,setFocusFolded]=useState<string|null>(null);
 const foldedButton=useRef<HTMLButtonElement|null>(null);
 useEffect(()=>{if(focusFolded&&foldedButton.current){foldedButton.current.focus({preventScroll:true});setFocusFolded(null);}},[focusFolded]);
 const [justAcknowledgedId,setJustAcknowledgedId]=useState<string|null>(null);
 const ackNotice=useRef<HTMLParagraphElement|null>(null);
 const active=trackingPickups(orders);
 const incomplete=props.trackingComplete===false;

 useEffect(()=>{if(justAcknowledgedId)ackNotice.current?.focus({preventScroll:true});},[justAcknowledgedId]);
 const focusAvailable=active.some(order=>order.id===props.focusedOrderId);
 useEffect(()=>{
  if(focusAvailable) focusedOrder.current?.focus();
 },[props.focusedOrderId,focusAvailable]);
 const cancel=async(order:PickupTrackingOrder)=>{
  if(locked.current||error||refreshing||!changesEnabled)return;
  locked.current=true;setBusy(order.id);setActionError('');setNotice('');
  try{await props.onCancel(order,reason);setEditing(null);setReason('');setNotice('Cancellation confirmed.');}
  catch(e){setActionError(e instanceof Error?e.message:'Cancellation unconfirmed. Retry or refresh.');}
  finally{locked.current=false;setBusy(null);onRetry();}
 };
 return <div className="min-h-[100dvh] bg-slate-50 dark:bg-slate-900 pb-32">
  <header className="sticky top-0 z-30 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-4 pt-2 pb-2">
   <div className="mx-auto flex max-w-2xl items-center gap-2 mb-2">
   <button type="button" onClick={onBack} aria-label="Back" className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl"><ArrowLeft className="w-5 h-5"/></button>
   <div className="min-w-0 flex-1 text-left"><h1 className="le-customer-page-title text-slate-900 dark:text-white">Track pickup</h1></div>
   <button type="button" onClick={onRetry} disabled={!signedIn||refreshing} aria-label="Refresh pickup status" className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl disabled:opacity-50"><RefreshCw className={`w-5 h-5 ${refreshing?'motion-safe:animate-spin':''}`}/></button>
   </div><PickupOrderTabs active="tracking" onTracking={()=>{}} onHistory={onHistory}/>
  </header>
  <main className="max-w-2xl mx-auto px-4 py-3 sm:px-6 space-y-4">
   {justAcknowledgedId&&active.some(o=>o.id===justAcknowledgedId)&&<p ref={ackNotice} tabIndex={-1} role="status" aria-live="polite" className="rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 p-3 text-sm text-emerald-900 dark:text-emerald-200">Reminder hidden. Your pickup is still in Tracking.</p>}
   {signedIn&&changesEnabled&&props.onCheckPreviousSubmission&&<button type="button" onClick={props.onCheckPreviousSubmission} className="min-h-11 text-sm font-semibold text-orange-700 dark:text-orange-300 underline">Check previous submission</button>}
   {notice&&<p role="status" className="rounded-2xl bg-emerald-50 p-4 text-sm text-emerald-900">{notice}</p>}
   {actionError&&<p role="alert" className="rounded-2xl bg-amber-50 p-4 text-sm text-amber-900">{actionError}</p>}
   {signedIn&&error&&<div className="rounded-2xl border border-amber-200 p-4"><p role="status" className="text-sm">{orders?.length?'Refresh failed. Showing last known status.':'Couldn’t load orders.'}</p><button type="button" onClick={onRetry} disabled={refreshing} className="mt-2 min-h-[44px] px-4 rounded-xl border border-slate-300 disabled:opacity-50">{refreshing?'Retrying…':'Retry'}</button></div>}
   {signedIn&&!error&&incomplete&&orders!==null&&<div role="status" className="rounded-2xl border border-amber-200 p-4 text-sm">{refreshing?"Checking older pickups…":"Older pickups could not be fully checked."} <button type="button" disabled={refreshing} onClick={onRetry} className="min-h-[44px] px-3 underline disabled:opacity-50">{refreshing?"Checking…":"Retry"}</button></div>}
   {!signedIn?<section className="py-8 text-center"><h2 className="font-bold">Sign in to track your pickup</h2><p className="mt-2 text-sm text-slate-600 dark:text-slate-300">See shop updates and collection details.</p><button type="button" onClick={onSignIn} className="mt-4 min-h-[44px] px-6 rounded-xl bg-orange-600 text-white font-bold">Sign in</button><button type="button" onClick={onBrowse} className="block mx-auto mt-2 min-h-11 px-4 font-semibold text-sm text-orange-700 dark:text-orange-300">Browse shops</button></section>
   :orders===null&&!error?<ScreenSkeleton label="Loading pickup orders…"/>
   :!error&&!incomplete&&active.length===0?<section className="py-8 text-center"><ShoppingBag className="w-12 h-12 mx-auto text-orange-500"/><h2 className="mt-4 font-bold">No active pickups</h2><button type="button" onClick={onBrowse} className="mt-4 min-h-[44px] px-6 rounded-xl bg-orange-600 text-white font-bold">Browse shops</button></section>
   :active.map(order=>{
    const shop=shops.find(s=>s.id===order.shop_id),index=stages.findIndex(s=>s.status===order.status);
    const pending=props.hasPendingCancellation(order),canCancel=order.status==='pending'||pending;
    const directions=pickupDirectionsUrl(shop);
    const acknowledged=order.status==='ready_for_pickup' && props.isReadyAcknowledged?.(order.id)===true;
    const paymentLabel=order.payment_status==='paid'?'Paid at shop':order.payment_status==='unpaid'?'Unpaid · Pay at shop':'Payment status unavailable';
    if(acknowledged && expandedAcknowledged!==order.id) return (
      <motion.article key={order.id} initial={reduceMotion?false:{opacity:0,y:3}} animate={{opacity:1,y:0}} transition={{duration:reduceMotion?0:0.18,ease:"easeOut"}} ref={order.id===props.focusedOrderId?focusedOrder:undefined} tabIndex={-1} className={`scroll-mt-20 rounded-2xl border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-800 p-3.5 sm:p-4 ${cardShadow}`}>
       <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex items-start gap-3"><span className="grid size-10 place-items-center shrink-0 rounded-xl bg-emerald-100 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200"><Check aria-hidden="true" className="size-5"/></span>
          <div className="min-w-0"><h2 className="font-display font-bold text-[16px] leading-snug break-words">{shop?.name||`Store #${order.shop_id}`}</h2><p className="text-[12px] font-medium text-slate-600 dark:text-slate-300">Order #{order.id.slice(0,8)} · Ready for pickup</p><p className="text-[13px] font-semibold text-slate-700 dark:text-slate-200">{paymentLabel}</p></div>
        </div>
        <span role="status" aria-live="polite" className="text-xs font-semibold text-emerald-800 dark:text-emerald-200">Reminder hidden</span>
       </div>
       <div className="mt-3 flex flex-wrap gap-2">
        {directions&&<a href={directions} target="_blank" rel="noopener noreferrer" aria-label="Get directions" className={`min-h-[44px] flex-1 inline-flex items-center justify-center whitespace-nowrap gap-1.5 rounded-xl border border-slate-300 dark:border-slate-600 px-3 text-[14px] font-semibold ${actionFeedback}`}><MapPin aria-hidden="true" className="size-4"/>Directions</a>}
        <button type="button" ref={focusFolded===order.id?foldedButton:undefined} aria-label="View pickup details" aria-expanded="false" onClick={()=>setExpandedAcknowledged(order.id)}
          className={`min-h-[44px] flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 dark:border-slate-600 px-3 text-[14px] font-semibold ${actionFeedback}`}>Details<ChevronDown aria-hidden="true" className="size-4"/></button>
       </div>
      </motion.article>);
    return <article key={order.id} ref={order.id===props.focusedOrderId?focusedOrder:undefined} tabIndex={-1} className={`scroll-mt-20 rounded-2xl border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-800 p-4 sm:p-5 space-y-4 ${cardShadow}`}>
     <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
      <div className="min-w-0 text-left"><h2 className="font-display text-[18px] leading-snug font-bold text-slate-900 dark:text-white [overflow-wrap:anywhere]">{shop?.name||`Store #${order.shop_id}`}</h2><p className="text-[13px] font-medium text-slate-600 dark:text-slate-300 mt-1">Order #{order.id.slice(0,8)}</p></div>
      <strong className="text-[17px] font-bold text-right tabular-nums max-w-[7rem] [overflow-wrap:anywhere]">{typeof order.total_price==='number'&&Number.isFinite(order.total_price)?`R ${order.total_price.toFixed(2)}`:'Total unavailable'}</strong>
     </div>
     <div className={`grid gap-1.5 rounded-xl border px-3.5 py-3 text-left ${order.status==='ready_for_pickup'?'border-emerald-200 bg-emerald-50/80 dark:border-emerald-900 dark:bg-emerald-950/30':'border-orange-200 bg-orange-50/80 dark:border-orange-900 dark:bg-orange-950/30'}`}>
      <h3 className={`inline-flex items-center gap-2 font-display text-[16px] font-bold ${order.status==='ready_for_pickup'?'text-emerald-900 dark:text-emerald-200':'text-orange-900 dark:text-orange-200'}`}>{order.status==='ready_for_pickup'?<PackageCheck className={"size-4"+(!acknowledged&&!error&&props.attentionMotion!==false?" le-ready-attention":"")} aria-hidden="true"/>:<Clock className="size-4" aria-hidden="true"/>}{order.status==='ready_for_pickup'?'Ready for pickup':stages[index]?.label||'Status unavailable'}</h3>
      <p className="text-[13px] font-medium text-slate-700 dark:text-slate-200 pl-6">{paymentLabel}</p>
     </div>
     {order.status!=='ready_for_pickup'&&order.status!=='preparing'&&<p className="text-[14px] font-medium text-slate-600 dark:text-slate-300">{descriptions[order.status]||'Refresh for current status.'}</p>}
     {order.status==='ready_for_pickup' && (directions || props.onReadyReminder) && (
       <div className="space-y-2.5">
        <div className="flex flex-wrap gap-2">
         {props.onReadyReminder && (acknowledged
          ? <button type="button" aria-expanded="true" onClick={()=>{setExpandedAcknowledged(null);setFocusFolded(order.id);}} className={`min-h-[44px] flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-600 px-3 text-[14px] font-semibold ${actionFeedback}`}><Check aria-hidden="true" className="w-4 h-4"/>Reminder hidden<ChevronUp aria-hidden="true" className="w-4 h-4"/></button>
          : <button type="button" onClick={()=>{const result=props.onReadyReminder?.(order.id,'acknowledge',{inlineFeedback:true});if(result!==false){setExpandedAcknowledged(null);setJustAcknowledgedId(order.id);}}}
            className={`le-polish-primary min-h-[44px] flex-1 inline-flex items-center justify-center gap-2 bg-[#c2410c] hover:bg-orange-800 text-white px-4 rounded-xl text-[14px] font-semibold transition-transform duration-150 motion-safe:active:scale-[0.98] motion-reduce:transition-none ${actionFeedback}`}><Check aria-hidden="true" className="size-4"/>Got it</button>)}
         {directions && <a href={directions} target="_blank" rel="noopener noreferrer" aria-label="Get directions" className={`min-h-[44px] flex-1 inline-flex items-center justify-center whitespace-nowrap gap-1.5 px-3 rounded-xl border border-slate-300 dark:border-slate-600 text-[14px] font-semibold ${actionFeedback}`}><MapPin aria-hidden="true" className="size-4"/>Directions</a>}
        </div>
        {!acknowledged&&props.onReadyReminder&&<p className="text-xs font-medium text-slate-600 dark:text-slate-300 [overflow-wrap:anywhere]">Reminder only. Pickup and payment are unchanged.</p>}
       </div>
     )}
     <details open={acknowledged?true:undefined} className="group border-t border-slate-100 dark:border-slate-700 pt-2">
       <summary className={`list-none cursor-pointer flex min-h-[44px] items-center justify-between gap-2 text-[14px] font-semibold text-slate-700 dark:text-slate-200 rounded-lg ${actionFeedback}`}>Details<ChevronDown aria-hidden="true" className="size-4 shrink-0 motion-safe:transition-transform group-open:rotate-180"/></summary>
       <div className="space-y-3 pb-2 pt-1">
        {index>=0&&<ol aria-label="Pickup progress" className="grid grid-cols-4 gap-1">{stages.map((stage,n)=>{const Icon=stage.icon;return <li key={stage.status} aria-current={n===index?'step':undefined} className={`text-center text-[11px] font-bold ${n<=index?'text-orange-700 dark:text-orange-300':'text-slate-500'}`}><span className={`w-9 h-9 mx-auto mb-2 rounded-full flex items-center justify-center ${n<=index?'bg-orange-100 dark:bg-orange-950':'bg-slate-100 dark:bg-slate-700'}`}><Icon className="w-4 h-4"/></span>{stage.label}</li>;})}</ol>}
        {(order.status==='ready_for_pickup'||order.status==='preparing')&&<p className="text-[14px] text-slate-700 dark:text-slate-200">{descriptions[order.status]}</p>}
        {Array.isArray(order.items)&&<p className="text-[14px] [overflow-wrap:anywhere] rounded-xl bg-slate-50 dark:bg-slate-900 p-3">{order.items.map(item=>`${item.quantity} × ${item.name}`).join(', ')}</p>}
        <p className="text-xs text-slate-600 dark:text-slate-300">Collect when ready. The shop confirms payment and collection.</p>
        {order.status==='ready_for_pickup'&&props.onReadyReminder&&<button type="button" disabled={error||refreshing} onClick={()=>props.onReadyReminder?.(order.id,'snooze')}
          className={`min-h-[44px] px-3 rounded-xl text-[14px] font-semibold text-slate-700 dark:text-slate-200 underline disabled:opacity-50 ${actionFeedback}`}>Remind me in 10 min</button>}
       </div>
     </details>
     {canCancel&&(editing!==order.id?<button type="button" onClick={()=>{setEditing(order.id);setReason('');setActionError('');}} disabled={!changesEnabled||error||refreshing||!!busy} className="min-h-[44px] px-4 rounded-xl border border-rose-200 text-rose-700 font-semibold disabled:opacity-50">{pending?'Retry cancellation':'Cancel pickup'}</button>
      :<form onSubmit={event=>{event.preventDefault();void cancel(order);}} className="space-y-3 border-t pt-4">
       {pending?<p className="text-sm">Retries the same request.</p>:<label className="block text-sm font-semibold">Cancellation reason<textarea value={reason} onChange={event=>setReason(event.target.value)} maxLength={500} required className="mt-2 w-full min-h-24 border border-slate-300 rounded-xl p-3 bg-transparent"/></label>}
       <div className="flex flex-wrap gap-2"><button type="submit" disabled={!!busy||error||refreshing||!changesEnabled||(!pending&&!reason.trim())} className="min-h-[44px] px-4 bg-rose-700 text-white rounded-xl disabled:opacity-50">{busy===order.id?'Confirming cancellation…':pending?'Retry cancellation':'Confirm cancellation'}</button><button type="button" onClick={()=>setEditing(null)} disabled={!!busy} className="min-h-[44px] px-4 border rounded-xl">Keep order</button></div>
      </form>)}
    </article>;
   })}

  </main>
 </div>;
}
