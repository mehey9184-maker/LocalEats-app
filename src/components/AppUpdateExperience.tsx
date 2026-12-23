import {useEffect,useRef,useState} from "react";
import {RefreshCw,CheckCircle2,AlertCircle} from "lucide-react";
import {LocalEatsLogo} from "./LocalEatsLogo";
import {verifyRootAppUpdate,type UpdateProgress} from "../services/appUpdateVerify";
type Verify=(onProgress:(p:UpdateProgress)=>void,signal:AbortSignal)=>Promise<void>;
export function AppUpdateExperience({onClose,onReady,verify=(progress,signal)=>verifyRootAppUpdate(navigator.serviceWorker,location.origin,progress,signal)}:{onClose:()=>void;onReady:()=>void;verify?:Verify}){
 const dialog=useRef<HTMLDialogElement>(null),controller=useRef<AbortController|null>(null),readyRef=useRef(onReady);
 readyRef.current=onReady;
 const [attempt,setAttempt]=useState(0),[status,setStatus]=useState<"checking"|"ready"|"failed">("checking"),[progress,setProgress]=useState<UpdateProgress|null>(null);
 const verifyRef=useRef(verify);verifyRef.current=verify;
 useEffect(()=>{const d=dialog.current;d?.showModal();return()=>d?.close();},[]);
 useEffect(()=>{
  const ctrl=new AbortController();controller.current=ctrl;let finishTimer:ReturnType<typeof setTimeout>|undefined,reopenTimer:ReturnType<typeof setTimeout>|undefined;
  setStatus("checking");setProgress(null);
  void verifyRef.current(p=>{if(!ctrl.signal.aborted)setProgress(p)},ctrl.signal)
    .then(()=>{if(ctrl.signal.aborted)return; // Let the measured 100% fill finish before revealing success.
      finishTimer=setTimeout(()=>{if(ctrl.signal.aborted)return;setStatus("ready");reopenTimer=setTimeout(()=>{if(!ctrl.signal.aborted)readyRef.current()},650);},400);})
    .catch(()=>{if(!ctrl.signal.aborted)setStatus("failed");});
  return()=>{ctrl.abort();clearTimeout(finishTimer);clearTimeout(reopenTimer)};
 },[attempt]);
 const cancel=()=>{controller.current?.abort();onClose()};
 const pct=progress?Math.floor(progress.checked/progress.total*100):null;
 return <dialog ref={dialog} aria-labelledby="update-heading" onCancel={e=>{e.preventDefault();cancel()}} className="fixed inset-0 m-0 w-screen h-[100dvh] max-w-none max-h-none border-0 bg-white dark:bg-slate-950 text-slate-900 dark:text-white p-0 backdrop:bg-white dark:backdrop:bg-slate-950">
  <div className="flex min-h-full flex-col items-center justify-center px-6 py-10">
   <div className="w-full max-w-sm text-center">
    <LocalEatsLogo width={210} height={56}/>
    <div className="my-8 mx-auto grid size-[72px] place-items-center rounded-full bg-orange-50 text-orange-700 dark:bg-orange-950 dark:text-orange-200">
     {status==="ready"?<CheckCircle2 aria-hidden="true" className="size-10"/>:status==="failed"?<AlertCircle aria-hidden="true" className="size-9"/>:<RefreshCw aria-hidden="true" className="size-9 motion-safe:animate-spin"/>}
    </div>
    <h1 id="update-heading" className="font-display font-bold text-2xl">{status==="ready"?"Ready to reopen":status==="failed"?"Update not verified":"Getting LocalEats ready"}</h1>
    <p className="mt-2 text-sm font-medium text-slate-600 dark:text-slate-300" role="status">{status==="ready"?"App files checked. Reopening…":status==="failed"?"Try again or keep using your app.":progress?"Checking cached app files":"Preparing to verify app files…"}</p>
    {status!=="failed"&&<div className="mt-6">
      <div className="flex justify-between text-xs font-semibold text-slate-700 dark:text-slate-200"><span>{progress?`${progress.checked} of ${progress.total} files`:"Verify update"}</span><span>{pct===null?"Checking…":pct+"%"}</span></div>
      <div role="progressbar" aria-label="App file verification" aria-valuemin={0} aria-valuemax={progress?.total??1} aria-valuenow={progress?.checked} className="le-update-progress mt-2 w-full h-2 overflow-hidden rounded-full"><span aria-hidden="true" className="le-update-progress-fill" style={{transform:`scaleX(${progress?progress.checked/progress.total:0})`}}/></div>
    </div>}
    {status==="failed"&&<button type="button" className="le-polish-primary w-full mt-6 px-4 font-semibold" onClick={()=>setAttempt(n=>n+1)}>Try again</button>}
    {status!=="ready"&&<button type="button" onClick={cancel} className="le-polish-secondary mt-4 w-full rounded-xl text-sm font-semibold">Not now</button>}
    <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">Your account and orders stay unchanged.</p>
   </div>
  </div>
 </dialog>
}
