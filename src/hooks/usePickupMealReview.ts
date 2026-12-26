import {useEffect,useRef,useState} from "react";
import {toast} from "sonner";
import {capturePickupSession,customerPickupApi} from "../services/customerPickup";
import {acceptMealReviewResult,canReadMealReview,MEAL_REVIEW_READ_BACKOFF_MS,type MealReviewReadAttempt,mealReviewDue,pickupMealReviewsEnabled,verifyMealReviewPrompt,type MealReviewAction,type MealReviewPrompt} from "../services/pickupMealReview";
import type {PickupOrder} from "../pickup/client";

type History={userId:string;orders:PickupOrder[]|null;error:boolean;refreshing:boolean};
const DAY=24*60*60_000;
/** Only a fresh own paid collection can trigger one bounded server read. It is
 * not a proof of the 20-minute delay; the server returns the exact event date. */
export function reviewCandidateKey(uid:string|undefined,history:History|null,now=Date.now()){
 if(!uid||history?.userId!==uid||history.error||!history.orders)return "";
 return history.orders.filter(o=>o.user_id===uid&&o.delivery_type==="collection"&&o.status==="collected"&&o.payment_status==="paid"&&
   (now-Date.parse((o as PickupOrder&{updated_at?:string}).updated_at??o.created_at)<=8*DAY))
  .map(o=>o.id).sort().join("|");
}
export function usePickupMealReview(uid:string|undefined,history:History|null,home:boolean,online:boolean){
 const enabled=pickupMealReviewsEnabled(),candidate=reviewCandidateKey(uid,history);
 const [state,setState]=useState<{uid:string;candidate:string;prompt:MealReviewPrompt|null}|null>(null);
 const [clock,setClock]=useState(Date.now),[visible,setVisible]=useState(()=>typeof document!=="undefined"&&document.visibilityState==="visible");
 const [entry,setEntry]=useState(0);
 const last=useRef<MealReviewReadAttempt|null>(null),mutation=useRef(false);
 const previousVisit=useRef({home,online});
 const clear=()=>{setState(null);last.current=null;};
 useEffect(()=>{setState(null);last.current=null;},[uid]);
 const key=uid&&candidate?uid+":"+candidate:"";
 const prompt=state!==null&&state.uid===uid&&state.candidate===candidate?state.prompt:null;
 useEffect(()=>{
   if(!enabled)return;
   const changed=()=>{
     const now=Date.now(),shown=document.visibilityState==="visible";
     setVisible(shown);setClock(now);
     if(shown&&last.current&&now-last.current.at>=MEAL_REVIEW_READ_BACKOFF_MS)setEntry(n=>n+1);
   };
   document.addEventListener("visibilitychange",changed);window.addEventListener("focus",changed);
   return()=>{document.removeEventListener("visibilitychange",changed);window.removeEventListener("focus",changed);};
 },[enabled]);
 useEffect(()=>{
   const old=previousVisit.current;previousVisit.current={home,online};
   if(enabled&&home&&online&&(!old.home||!old.online)&&last.current&&Date.now()-last.current.at>=MEAL_REVIEW_READ_BACKOFF_MS)setEntry(n=>n+1);
 },[enabled,home,online]);
 useEffect(()=>{
   if(!enabled||!home||!visible||!online||!uid||!key||history?.refreshing)return;
   // A verified prompt (including Later) stays local. Null/completed can
   // recheck only after a new entry token and backoff, not periodic history.
   if(!canReadMealReview(last.current,key,entry,!!prompt))return;
   const ticket=capturePickupSession(),current=()=>ticket.uid===uid&&ticket.current();
   if(!current())return;
   const controller=new AbortController();let active=true;
   let timer:ReturnType<typeof setTimeout>|undefined;
   // A canceled mount/effect has not started a read; don't consume budget
   // until the surviving effect actually dispatches the operation.
   queueMicrotask(()=>{
    if(!active||!current())return;
    last.current={key,at:Date.now(),entry};timer=setTimeout(()=>controller.abort(),5000);
    void customerPickupApi.mealReviewPrompt(controller.signal,()=>active&&current()).then(result=>{
       if(!active||!current())return;const p=verifyMealReviewPrompt(result.prompt);
       // Even a server result must match a local verified order for this account.
       setState({uid,candidate,prompt:p&&candidate.split("|").includes(p.order_id)?p:null});setClock(Date.now());
    }).catch(()=>{/* No new prompt or success claim on read failure. Reentry may retry after backoff. */}).finally(()=>clearTimeout(timer));
   });
   return()=>{active=false;controller.abort();clearTimeout(timer);};
 },[enabled,home,visible,online,uid,key,candidate,history?.refreshing,state?.uid,state?.candidate,entry,prompt]);
 // The timer changes only local render state, never starts another API call.
 useEffect(()=>{
   if(!enabled||!home||!visible||!prompt||mealReviewDue(prompt,clock))return;
   const delay=Math.max(0,Date.parse(prompt.available_at)-Date.now());
   const timer=setTimeout(()=>setClock(Date.now()),Math.min(delay+10,2**31-1));return()=>clearTimeout(timer);
 },[enabled,home,visible,prompt,clock]);
 const onAction=async(action:MealReviewAction)=>{
   if(!enabled||!home||!visible||!online||!uid||!prompt||!mealReviewDue(prompt,Date.now())||mutation.current)throw Error("Review unavailable. Please try again later.");
   const ticket=capturePickupSession(),current=()=>ticket.uid===uid&&ticket.current();
   if(!current())throw Error("Your sign-in changed.");
   mutation.current=true;const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),8000);
   try{
      const result=acceptMealReviewResult(await customerPickupApi.mealReviewAction(prompt.order_id,action,controller.signal,current),action);
      if(!current())throw Error("Your sign-in changed.");
      setState({uid,candidate,prompt:result.status==="later"?verifyMealReviewPrompt({...prompt,available_at:result.available_at}):null});
      setClock(Date.now());
      toast.success(result.status==="later"?"We’ll offer the review again in an hour when you open LocalEats.":result.status==="submitted"?"Thanks for reviewing your meal.":"Review skipped.");
   }finally{mutation.current=false;clearTimeout(timer);}
 };
 return {prompt:enabled&&home&&visible&&online&&mealReviewDue(prompt,clock)?prompt:null,onAction,clear};
}
