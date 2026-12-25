// Revalidate the static app document on a normal navigation. Only a network
// failure uses the existing offline shell; API responses and user data are not cached here.
export async function freshAppShell(
  request: Request,
  network: typeof fetch,
  offline: () => Promise<Response | undefined>,
): Promise<Response> {
  try {
    return await network(request, {cache: "no-cache"});
  } catch (error) {
    const cached = await offline();
    if (cached) return cached;
    throw error;
  }
}

export function isRootAppWorker(worker: ServiceWorker | null | undefined, origin: string): boolean {
  if (!worker) return false;
  try {
    const url = new URL(worker.scriptURL);
    return url.origin === origin && url.pathname === "/sw.js";
  } catch { return false; }
}

export const CHECK_PAGE_BUILD="LOCALEATS_CHECK_PAGE_BUILD";
export const RECOVERY_STATUS="LOCALEATS_RECOVERY_STATUS";
export const ROLLBACK_PARAM="localeats-recovery";
type ManifestAsset=string|{url:string};
const validAsset=(value:unknown):value is string=>typeof value==="string" &&
 /^\/assets\/[A-Za-z0-9_./-]+\.(js|css)$/.test(value) && !value.includes("..");
const validBuild=(assets:unknown):assets is string[]=>Array.isArray(assets)&&assets.length>0&&assets.length<=16&&
 assets.every(validAsset)&&assets.some(asset=>asset.endsWith(".js"));

/** Compare the verified worker's exact static manifest to the actual page's
 * entry module and stylesheet. Script URL /sw.js alone is not a release ID.
 * Unknown/legacy messages never create an update prompt. */
export function isPageBuildCurrent(assets:unknown,manifest:readonly ManifestAsset[],origin:string):boolean|null{
 if(!validBuild(assets))return null;
 const paths=new Set<string>();
 for(const entry of manifest){
  const value=typeof entry==="string"?entry:entry.url;
  try{const url=new URL(value,origin+"/");if(url.origin===origin&&validAsset(url.pathname))paths.add(url.pathname);}catch{/* invalid entries cannot identify a build */}
 }
 if(![...paths].some(path=>path.endsWith(".js")))return null;
 return assets.every(asset=>paths.has(asset));
}

/** Read the real built HTML, not a version endpoint or stale storage flag. */
export function rootPageEntryAssets(doc:Document,origin:string):string[]{
 const paths=new Set<string>();
 for(const node of doc.querySelectorAll('head script[type="module"][src],head link[rel="stylesheet"][href]')){
  const raw=node.getAttribute("src")??node.getAttribute("href");
  if(!raw)continue;
  try{const url=new URL(raw,origin+"/");if(url.origin===origin&&validAsset(url.pathname))paths.add(url.pathname);}catch{/* unknown */}
 }
 const assets=[...paths];
 return validBuild(assets)?assets:[];
}

function readPageBuild(worker:ServiceWorker,assets:readonly string[],timeoutMs:number):Promise<boolean|null>{
 return new Promise(resolve=>{
  const channel=new MessageChannel();let done=false;
  const finish=(value:boolean|null)=>{if(done)return;done=true;clearTimeout(timer);channel.port1.close();resolve(value);};
  const timer=setTimeout(()=>finish(null),timeoutMs);
  channel.port1.onmessage=event=>{
   const response=event.data;
   if(response?.type!==CHECK_PAGE_BUILD)return;
   finish(typeof response.current==="boolean"?response.current:null);
  };
  try{worker.postMessage({type:CHECK_PAGE_BUILD,assets:[...assets]},[channel.port2]);}
  catch{finish(null);}
 });
}

// New HTML can already be running when its root worker finishes installing.
// A controlling root worker must prove actual page mismatch, including when
// it replaced its predecessor before this observer mounted. A first claim
// after observing no controller stays quiet; no automatic reload.
export function observeRootUpdate(
 container:Pick<ServiceWorkerContainer,"controller"|"addEventListener"|"removeEventListener">,
 origin:string,assets:readonly string[],onAvailability:(available:boolean)=>void,timeoutMs=1500,
):()=>void{
 let previous=container.controller,generation=0,active=true;
 const check=(worker:ServiceWorker|null)=>{
  const ticket=++generation;
  onAvailability(false);
  if(!worker||!isRootAppWorker(worker,origin)||!validBuild(assets))return;
  void readPageBuild(worker,assets,timeoutMs).then(current=>{
   if(active&&generation===ticket&&container.controller===worker&&current===false)onAvailability(true);
  });
 };
 const changed=()=>{
  const next=container.controller;
  if(next===previous)return;
  const replaced=previous&&isRootAppWorker(previous,origin)&&isRootAppWorker(next,origin);
  previous=next;
  if(replaced)check(next);else{generation++;onAvailability(false);}
 };
 container.addEventListener("controllerchange",changed);
 // Already-controlled page: compare its actual entry files promptly.
 if(isRootAppWorker(previous,origin))check(previous);
 return()=>{active=false;generation++;container.removeEventListener("controllerchange",changed);};
}

// React.lazy retains a rejected import. Retrying the same mounted widget cannot
// recover an obsolete chunk; a user-initiated normal refresh can.
export function isChunkLoadError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  return /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|Loading chunk [^ ]+ failed|Unable to preload CSS/i.test(message);
}
