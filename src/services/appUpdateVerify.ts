import {isRootAppWorker} from "./appUpdate.ts";
import {readCustomerReleaseInfo,type CustomerReleaseInfo} from "./customerRelease.ts";
export const VERIFY_UPDATE="LOCALEATS_VERIFY_UPDATE";
export type UpdateProgress={checked:number;total:number};
export type UpdateOutcome={kind:"rollback_available";release:CustomerReleaseInfo};
type ManifestEntry=string|{url:string};
function staticManifestUrls(entries:readonly ManifestEntry[],origin:string):string[]{
 const urls=[...new Set(entries.map(e=>typeof e==="string"?e:e.url))];
 if(!urls.length||urls.length>300||!urls.some(url=>new URL(url,origin+"/").pathname==="/index.html"))throw Error("App shell manifest unavailable.");
 if(urls.some(url=>{const u=new URL(url,origin+"/");return u.origin!==origin||u.searchParams.has("token")||u.pathname.startsWith("/api/");}))throw Error("Invalid app cache manifest.");
 return urls;
}
function assetProblem(url:string,origin:string,result:Response|undefined):string|null{
 if(!result?.ok)return "An app file is missing.";
 // A proxy/SPA fallback can return status 200 with HTML instead of a script.
 const path=new URL(url,origin+"/").pathname;
 const media=(result.headers.get("content-type")||"").split(";")[0].trim().toLowerCase();
 if((path.endsWith(".js")&&!/^(application|text)\/(javascript|ecmascript)$/.test(media))||
    (path.endsWith(".css")&&media!=="text/css")||(path.endsWith(".html")&&media!=="text/html"))
  return "An app file has an unexpected format.";
 return null;
}
/** Verify only the build-generated static cache. No private records or network fetches. */
export async function verifyPrecachedAssets(
 entries:readonly ManifestEntry[],origin:string,lookup:(url:string)=>Promise<Response|undefined>,onProgress:(progress:UpdateProgress)=>void,onInvalid?:(url:string)=>Promise<unknown>
):Promise<void>{
 const urls=staticManifestUrls(entries,origin);
 let checked=0;onProgress({checked,total:urls.length});
 for(const url of urls){
  const result=await lookup(url);
  const problem=assetProblem(url,origin,result);
  if(problem){if(result)await onInvalid?.(url);throw Error(problem);}
  checked++;onProgress({checked,total:urls.length});
 }
}

/**
 * Explicit update retry may repair only immutable, same-origin, fingerprinted
 * assets in this worker's own manifest. Never fetch HTML or private endpoints:
 * a newer server document may identify a different release. Missing HTML or
 * a missing older hashed file stays a failed update, not a fabricated rollback.
 */
export async function verifyAndRepairPrecachedAssets(
 entries:readonly ManifestEntry[],origin:string,lookup:(url:string)=>Promise<Response|undefined>,
 onProgress:(progress:UpdateProgress)=>void,restore:(url:string,response:Response)=>Promise<unknown>,
 network:typeof fetch,timeoutMs=8000,
):Promise<void>{
 const urls=staticManifestUrls(entries,origin);
 const controller=new AbortController();
 let timer:ReturnType<typeof setTimeout>|undefined;
 const deadline=new Promise<never>((_,reject)=>{timer=setTimeout(()=>{
   reject(Error("App file recovery timed out."));controller.abort();
 },timeoutMs);});
 const verify=(async()=>{
  let checked=0;onProgress({checked,total:urls.length});
  for(const url of urls){
   controller.signal.throwIfAborted();
   let result=await lookup(url);
   const problem=assetProblem(url,origin,result);
   if(problem){
    const target=new URL(url,origin+"/");
    if(target.search||target.hash||!/^\/assets\/[A-Za-z0-9_.-]+-[A-Za-z0-9_-]{8,}\.(js|css|woff2)$/.test(target.pathname))throw Error(problem);
    const request=new Request(target,{method:"GET",credentials:"omit",redirect:"error",cache:"no-store",signal:controller.signal});
    const response=await network(request);
    controller.signal.throwIfAborted();
    if(response.redirected||(response.url&&response.url!==target.href)||assetProblem(url,origin,response)||
      (target.pathname.endsWith(".woff2")&&!/^font\/woff2(?:;|$)/i.test(response.headers.get("content-type")||"")))
      throw Error("The original app file could not be recovered.");
    await restore(url,response);
    controller.signal.throwIfAborted();
    result=await lookup(url);
    if(assetProblem(url,origin,result))throw Error("The repaired file is not available.");
   }
   controller.signal.throwIfAborted();
   checked++;onProgress({checked,total:urls.length});
  }
 })();
 try{await Promise.race([verify,deadline]);}
 finally{clearTimeout(timer);controller.abort();}
}

export function verifyRootAppUpdate(container:Pick<ServiceWorkerContainer,"controller">,origin:string,onProgress:(p:UpdateProgress)=>void,signal:AbortSignal,timeoutMs=12000,onRelease?:(info:CustomerReleaseInfo)=>void):Promise<void|UpdateOutcome>{
 const worker=container.controller;
 if(!isRootAppWorker(worker,origin)||!worker)return Promise.reject(Error("App update is unavailable."));
 if(signal.aborted)return Promise.reject(Error("Update cancelled."));
 return new Promise((resolve,reject)=>{
  const channel=new MessageChannel();let completed=false,latest=0,total=0;
  const finish=(err?:Error,outcome?:UpdateOutcome)=>{if(completed)return;completed=true;clearTimeout(timeout);signal.removeEventListener("abort",abort);channel.port1.close();err?reject(err):resolve(outcome);};
  const abort=()=>finish(Error("Update cancelled."));
  const timeout=setTimeout(()=>finish(Error("Update verification timed out.")),timeoutMs);
  signal.addEventListener("abort",abort,{once:true});
  channel.port1.onmessage=event=>{
   if(container.controller!==worker)return finish(Error("Another update arrived. Try again."));
   const message=event.data;if(!message||message.type!==VERIFY_UPDATE)return;
   if(message.status==="release"){const release=readCustomerReleaseInfo(message.release);if(release)onRelease?.(release);return;}
   if(message.status==="failed")return finish(Error("App files could not be verified. Try again."));
   if(message.status==="rollback_available"){
    const release=readCustomerReleaseInfo(message.release);
    return release?finish(undefined,{kind:"rollback_available",release}):finish(Error("Previous release could not be verified."));
   }
   if(message.status==="progress"){
    const {checked,total:count}=message; if(!Number.isInteger(checked)||!Number.isInteger(count)||count<=0||count>300||checked<latest||checked>count||(total&&total!==count))return finish(Error("Invalid update progress."));
    latest=checked;total=count;onProgress({checked,total});return;
   }
   if(message.status==="ready"){if(total>0&&latest===total)finish();else finish(Error("App cache was not fully verified."));}
  };
  try{worker.postMessage({type:VERIFY_UPDATE},[channel.port2]);}catch{finish(Error("Couldn’t contact the app updater."));}
 });
}

/** Installation is not allowed to replace an active release until its local static checks pass. */
export async function installVerifiedApp(download:()=>Promise<unknown>,verify:()=>Promise<void>,activate:()=>Promise<unknown>):Promise<void>{
 await download();
 await verify();
 await activate();
}

/** Verification is bound to the worker that was checked, including during the
 * short success animation. A new controller or cancel must never reopen. */
export function verifiedWorkerStillCurrent(
 container:Pick<ServiceWorkerContainer,"controller">,
 worker:ServiceWorker|null,
 signal:AbortSignal,
):boolean {
 return !signal.aborted && worker!==null && container.controller===worker;
}
