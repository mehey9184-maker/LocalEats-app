import {useEffect,useState} from "react";
import {RECOVERY_STATUS,ROLLBACK_PARAM,isRootAppWorker,rootPageEntryAssets} from "../services/appUpdate";
import {AppUpdateExperience} from "./AppUpdateExperience";
/** A quiet, truthful notice only for a page matching the selected recovered build. */
export function AppRecoveryNotice({blocked}:{blocked:boolean}){
 const [version,setVersion]=useState<string|null>(null);
 const [open,setOpen]=useState(false);
 useEffect(()=>{
  if(!("serviceWorker" in navigator))return;
  const sw=navigator.serviceWorker;
  let cleanup:()=>void=()=>{};
  const check=()=>{
   cleanup();const worker=sw.controller;
   setVersion(null);
   if(!isRootAppWorker(worker,window.location.origin)||!worker)return;
   const channel=new MessageChannel(),timer=setTimeout(()=>channel.port1.close(),1500);
   cleanup=()=>{clearTimeout(timer);channel.port1.close()};
   channel.port1.onmessage=({data})=>{
    cleanup();if(sw.controller!==worker||data?.type!==RECOVERY_STATUS||data.previous!==true||data.matches!==true||typeof data.version!=="string"||!/^\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(data.version))return;
    setVersion(data.version);
    const target=new URL(window.location.href);
    if(target.searchParams.has(ROLLBACK_PARAM)){target.searchParams.delete(ROLLBACK_PARAM);window.history.replaceState(window.history.state,"",target);}
   };
   try{worker.postMessage({type:RECOVERY_STATUS,assets:rootPageEntryAssets(document,window.location.origin)},[channel.port2]);}catch{cleanup()}
  };
  check();sw.addEventListener("controllerchange",check);
  return()=>{cleanup();sw.removeEventListener("controllerchange",check)};
 },[]);
 if(!version)return null;
 return <div className="max-w-[640px] w-fit mb-3 text-sm border border-amber-200 bg-amber-50 dark:bg-slate-900 dark:border-slate-700 rounded-2xl p-3 text-slate-800 dark:text-slate-100">
  <p className="font-semibold" role="status">Using previous verified version {version}.</p>
  <button type="button" disabled={blocked} onClick={()=>setOpen(true)} className="min-h-11 px-0 text-sm text-orange-700 dark:text-orange-300 font-semibold disabled:opacity-50">Check for recovery</button>
  {open&&!blocked&&<AppUpdateExperience onClose={()=>setOpen(false)} onReady={()=>window.location.reload()}/>}
 </div>;
}
