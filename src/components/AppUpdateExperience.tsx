import {useEffect,useRef,useState} from "react";
import {RefreshCw,CheckCircle2,AlertCircle} from "lucide-react";
import {AnimatePresence,motion,useReducedMotion} from "motion/react";
import {LocalEatsLogo} from "./LocalEatsLogo";
import {type CustomerReleaseInfo} from "../services/customerRelease";
import {verifyRootAppUpdate,verifiedWorkerStillCurrent,type UpdateProgress,type UpdateOutcome} from "../services/appUpdateVerify";
import {ROLLBACK_PARAM} from "../services/appUpdate";
type Verify=(onProgress:(p:UpdateProgress)=>void,signal:AbortSignal,onRelease:(release:CustomerReleaseInfo)=>void)=>Promise<void|UpdateOutcome>;
const verifyInstalledWorker:Verify=(progress,signal,onRelease)=>verifyRootAppUpdate(navigator.serviceWorker,location.origin,progress,signal,12000,onRelease);
export function AppUpdateExperience({onClose,onReady,verify=verifyInstalledWorker}:{onClose:()=>void;onReady:()=>void;verify?:Verify}){
 const reduceMotion=useReducedMotion();
 const dialog=useRef<HTMLDialogElement>(null),controller=useRef<AbortController|null>(null),readyRef=useRef(onReady);
 readyRef.current=onReady;
 const [attempt,setAttempt]=useState(0),[status,setStatus]=useState<"checking"|"ready"|"failed"|"previous">("checking"),[progress,setProgress]=useState<UpdateProgress|null>(null);
 const [release,setRelease]=useState<CustomerReleaseInfo|null>(null);
 const verifyRef=useRef(verify);verifyRef.current=verify;
 useEffect(()=>{const d=dialog.current;d?.showModal();return()=>d?.close();},[]);
 useEffect(()=>{
  const ctrl=new AbortController();controller.current=ctrl;let finishTimer:ReturnType<typeof setTimeout>|undefined,reopenTimer:ReturnType<typeof setTimeout>|undefined;
  const realWorker=verifyRef.current===verifyInstalledWorker;
  const container=realWorker?navigator.serviceWorker:null;
  const worker=container?.controller??null;
  const canReopen=()=>!ctrl.signal.aborted&&(!realWorker||(container!==null&&verifiedWorkerStillCurrent(container,worker,ctrl.signal)));
  const keepCurrentPage=()=>{if(!ctrl.signal.aborted)setStatus("failed")};
  setStatus("checking");setProgress(null);setRelease(null);
  void verifyRef.current(p=>{if(!ctrl.signal.aborted)setProgress(p)},ctrl.signal,r=>{if(!ctrl.signal.aborted)setRelease(r)})
    .then(result=>{if(!canReopen()){keepCurrentPage();return;}
      if(result&&result.kind==="rollback_available"){setRelease(result.release);setProgress(null);setStatus("previous");return;}
      // Finish the real measured bar, then verify the SAME worker again before reopening.
      finishTimer=setTimeout(()=>{if(!canReopen()){keepCurrentPage();return;}setStatus("ready");
        reopenTimer=setTimeout(()=>{if(canReopen())readyRef.current();else keepCurrentPage();},650);
      },400);})
    .catch(()=>{if(!ctrl.signal.aborted)setStatus("failed");});
  return()=>{ctrl.abort();clearTimeout(finishTimer);clearTimeout(reopenTimer)};
 },[attempt]);
 const cancel=()=>{controller.current?.abort();onClose()};
 const pct=progress?Math.floor(progress.checked/progress.total*100):null;
 const noteIndex=release?Math.min(release.changes.length-1,Math.floor((pct??0)/100*release.changes.length)):0;
 return <dialog ref={dialog} aria-labelledby="update-heading" onCancel={e=>{e.preventDefault();cancel()}} className="fixed inset-0 m-0 w-screen h-[100dvh] max-w-none max-h-none border-0 bg-white dark:bg-slate-950 text-slate-900 dark:text-white p-0 backdrop:bg-white dark:backdrop:bg-slate-950">
  <div className="flex min-h-full flex-col items-center justify-center px-5 py-8 sm:py-10">
   <div className="w-full max-w-sm text-center">
    <LocalEatsLogo width={210} height={56}/>
    <div className="my-5 mx-auto grid size-14 place-items-center text-orange-700 dark:text-orange-200">
     {status==="ready"?<CheckCircle2 aria-hidden="true" className="size-10"/>:(status==="failed"||status==="previous")?<AlertCircle aria-hidden="true" className="size-9"/>:<RefreshCw aria-hidden="true" className="size-9 motion-safe:animate-spin"/>}
    </div>
    <h1 id="update-heading" className="font-display font-bold text-2xl">{status==="ready"?"Ready to reopen":status==="failed"?"Update not verified":status==="previous"?"Previous version available":"Getting LocalEats ready"}</h1>
    <p className="mt-2 text-sm font-medium text-slate-600 dark:text-slate-300" role="status">{status==="ready"?"Static app files verified. Reopening…":status==="failed"?"Reconnect and try again, or keep using this page.":status==="previous"?`Version ${release?.version} has a verified set of app files. Open it or keep using this page.`:release?`Preparing v${release.version}`:"Checking app files…"}</p>
    {release&&status!=="failed"&&status!=="previous"&&<section aria-label="Release notes" className="mt-7 text-left">
      <div className="flex items-center justify-between gap-3 text-xs font-semibold text-slate-600 dark:text-slate-300"><span>What's new</span><span className="shrink-0">{noteIndex+1} of {release.changes.length} notes</span></div>
      <div className="le-release-note-window mt-2" aria-hidden="true">
        <AnimatePresence initial={false} mode="wait">
          <motion.div key={noteIndex} className="le-release-note flex items-start gap-2.5"
            initial={reduceMotion?false:{opacity:0,y:6}} animate={{opacity:1,y:0}}
            exit={reduceMotion?{opacity:1,y:0}:{opacity:0,y:-4}}
            transition={{duration:reduceMotion?0:0.26,ease:"easeOut"}}>
            <span className="mt-1.5 size-2 shrink-0 rounded-full bg-orange-600 dark:bg-orange-300" aria-hidden="true"/>
            <span className="text-sm font-semibold leading-snug text-slate-800 dark:text-slate-100">{release.changes[noteIndex]}</span>
          </motion.div>
        </AnimatePresence>
      </div>
      <ul className="sr-only">{release.changes.map(change=><li key={change}>{change}</li>)}</ul>
    </section>}
    {status!=="failed"&&status!=="previous"&&<div className="mt-6">
      <div className="flex justify-between text-xs font-semibold text-slate-700 dark:text-slate-200"><span>{progress?`${progress.checked} of ${progress.total} files`:"Verify update"}</span><span>{pct===null?"Checking…":pct+"%"}</span></div>
      <div role="progressbar" aria-label="App file verification" aria-valuemin={0} aria-valuemax={progress?.total??1} aria-valuenow={progress?.checked} className="le-update-progress mt-2 w-full h-2 overflow-hidden rounded-full"><span aria-hidden="true" className="le-update-progress-fill" style={{transform:`scaleX(${progress?progress.checked/progress.total:0})`}}/></div>
    </div>}
    {status==="previous"&&<button type="button" className="le-polish-primary w-full mt-6 px-4 font-semibold" onClick={()=>{const target=new URL(window.location.href);target.searchParams.set(ROLLBACK_PARAM,"previous");window.location.assign(target.href)}}>Open previous version</button>}
    {status==="failed"&&<button type="button" className="le-polish-primary w-full mt-6 px-4 font-semibold" onClick={()=>setAttempt(n=>n+1)}>Try again</button>}
    {status!=="ready"&&<button type="button" onClick={cancel} className="mt-4 min-h-11 rounded-xl px-5 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-orange-600">Not now</button>}
    <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">No changes to your account or orders.</p>
   </div>
  </div>
 </dialog>
}
