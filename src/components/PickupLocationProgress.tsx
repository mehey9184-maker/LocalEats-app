import {useEffect,useRef} from "react";
import {MapPin} from "lucide-react";
export function PickupLocationProgress({accuracy,onCancel}:{accuracy:number|null;onCancel:()=>void}){
 const ref=useRef<HTMLDialogElement>(null);
 const cancelRef=useRef(onCancel);cancelRef.current=onCancel;
 useEffect(()=>{const el=ref.current;const previous=document.activeElement;if(el&&!el.open)el.showModal();return()=>{el?.close();if(previous instanceof HTMLElement&&previous.isConnected)previous.focus({preventScroll:true});};},[]);
 return <dialog ref={ref} aria-labelledby="pickup-location-progress-title" onCancel={event=>{event.preventDefault();cancelRef.current();}}
  className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-3xl border border-slate-200 bg-white p-6 text-slate-900 shadow-xl backdrop:bg-slate-900/40 dark:border-slate-700 dark:bg-slate-900 dark:text-white">
  <div className="mx-auto grid size-14 place-items-center rounded-full bg-orange-100 text-orange-700 dark:bg-orange-900/50 dark:text-orange-200"><MapPin className="size-7" aria-hidden="true"/></div>
  <h2 id="pickup-location-progress-title" className="mt-3 text-center font-display text-xl font-bold">Finding your pickup location</h2>
  <p role="status" aria-live="polite" className="mt-2 text-center text-sm text-slate-600 dark:text-slate-300">{accuracy===null?"Getting a fresh reading from your device…":`Current reading: about ${accuracy} m accuracy. Checking for a better fix…`}</p>
  <progress aria-label="Checking location" className="mt-4 h-2 w-full accent-orange-600"/>
  <p className="mt-3 text-center text-xs text-slate-600 dark:text-slate-300">We’ll only confirm pickup if your location is safely within 4 km. This check stops after 20 seconds.</p>
  <button type="button" onClick={onCancel} className="mt-4 min-h-11 w-full rounded-xl border border-slate-300 text-sm font-semibold dark:border-slate-600">Cancel and keep browsing</button>
 </dialog>;
}
