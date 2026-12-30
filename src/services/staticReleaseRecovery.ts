import {readCustomerReleaseInfo,type CustomerReleaseInfo} from "./customerRelease.ts";
import {ROLLBACK_PARAM} from "./appUpdate.ts";

type ManifestEntry=string|{url:string;revision?:string|null};
type StaticFile={path:string;digest:string};
export type StaticRelease={id:string;release:CustomerReleaseInfo;files:StaticFile[]};
type State={current:StaticRelease;previous:StaticRelease|null;selected:string};
const PREFIX="localeats-static-release-v1-";
const STATE_CACHE="localeats-static-release-state-v1";
const RECORD="/__localeats_static_record__";
const SELECTION="/__localeats_static_selection__";
const MAX_FILE_BYTES=6_000_000;
const MAX_BUILD_BYTES=64_000_000;
const VERIFY_BATCH=4;
const validId=(value:unknown):value is string=>typeof value==="string"&&/^[a-f0-9]{64}$/.test(value);
// Match the injected Vite manifest policy. Non-core unicode font subsets
// deliberately remain on-demand network reads and are never forced into this cache.
// Bump artwork filenames (and this allowlist) whenever their bytes change.
export const immutableStaticPath=(path:string)=>!path.includes("..")&&(
 /^\/assets\/[A-Za-z0-9_.-]+-[A-Za-z0-9_-]{8,}\.(js|css)$/.test(path)||
 /^\/assets\/(inter|outfit)-latin-wght-normal-[A-Za-z0-9_-]{8,}\.woff2$/.test(path)||
 /^\/app-cover-v1-(180|192|512)\.png$/.test(path)||path==="/welcome-kota-v1.webp"
);
const staticPath=(path:string)=>path==="/index.html"||immutableStaticPath(path);
const cacheName=(id:string)=>PREFIX+id;
const byteDigest=async(bytes:ArrayBuffer)=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),n=>n.toString(16).padStart(2,"0")).join("");
const textDigest=(value:string)=>byteDigest(new Uint8Array(new TextEncoder().encode(value)).buffer);
async function readBounded(response:Response,limit:number):Promise<ArrayBuffer>{
 if(Number(response.headers.get("content-length"))>limit)throw Error("Static response exceeds size limit.");
 if(!response.body)return new ArrayBuffer(0);
 const reader=response.body.getReader(),chunks:Uint8Array[]=[];let total=0;
 try{
  while(true){
   const {done,value}=await reader.read();if(done)break;
   total+=value.byteLength;if(total>limit){void reader.cancel();throw Error("Static response exceeds size limit.");}
   chunks.push(value);
  }
 }finally{reader.releaseLock();}
 const result=new Uint8Array(total);let offset=0;
 for(const chunk of chunks){result.set(chunk,offset);offset+=chunk.byteLength;}
 return result.buffer;
}
const validMedia=(path:string,response:Response)=>{
 const type=(response.headers.get("content-type")||"").split(";")[0].trim().toLowerCase();
 return response.ok&&(path.endsWith(".js")?/^(application|text)\/(javascript|ecmascript)$/.test(type):path.endsWith(".css")?type==="text/css":path.endsWith(".woff2")?type==="font/woff2":path.endsWith(".png")?type==="image/png":path.endsWith(".webp")?type==="image/webp":type==="text/html");
};
function releaseRecord(value:unknown):StaticRelease|null{
 if(!value||typeof value!=="object")return null;
 const {id,release,files}=value as StaticRelease;
 const info=readCustomerReleaseInfo(release);
 if(!validId(id)||!info||!Array.isArray(files)||files.length<2||files.length>300)return null;
 if(files.some(file=>!file||typeof file.path!=="string"||!staticPath(file.path)||!validId(file.digest)))return null;
 const paths=new Set(files.map(file=>file.path));
 if(paths.size!==files.length||!paths.has("/index.html")||!files.some(file=>file.path.endsWith(".js")))return null;
 return {id,release:info,files};
}
function recordState(value:unknown):State|null{
 if(!value||typeof value!=="object")return null;
 const raw=value as State,current=releaseRecord(raw.current),previous=releaseRecord(raw.previous);
 if(!current||(raw.previous!==null&&!previous)||(previous&&current.id===previous.id)||
    (raw.selected!==current.id&&raw.selected!==previous?.id))return null;
 return {current,previous,selected:raw.selected};
}
function manifestFiles(entries:ManifestEntry[],origin:string){
 const files=entries.flatMap(entry=>{
  const url=new URL(typeof entry==="string"?entry:entry.url,origin+"/");
  if(url.origin!==origin||url.search||url.hash||!staticPath(url.pathname))return [];
  return [{path:url.pathname,revision:(typeof entry==="string"?null:entry.revision)||null}];
 }).sort((a,b)=>a.path.localeCompare(b.path));
 if(files.length<2||files.length>300||new Set(files.map(file=>file.path)).size!==files.length||
   !files.some(file=>file.path==="/index.html"&&typeof file.revision==="string")||!files.some(file=>file.path.endsWith(".js")))
  throw Error("Verified static build manifest missing.");
 return files;
}
/** Built HTML must identify the precise immutable application entry assets in its manifest. */
function shellMatches(html:string,paths:ReadonlySet<string>,origin:string){
 const head=html.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i)?.[1]??"";
 let count=0;
 for(const match of head.matchAll(/<(script|link)\b[^>]*>/gi)){
  const tag=match[0],module=match[1].toLowerCase()==="script";
  if(module?!/\btype=["']module["']/i.test(tag):!/\brel=["']stylesheet["']/i.test(tag))continue;
  const raw=tag.match(module?/\bsrc=["']([^"']+)["']/i:/\bhref=["']([^"']+)["']/i)?.[1];
  if(!raw)continue;
  const url=new URL(raw,origin+"/");
  if(url.origin!==origin)continue;
  if(!staticPath(url.pathname)||url.search||url.hash||!paths.has(url.pathname))return false;
  if(module)count++;
 }
 return count>0;
}
const recordResponse=(value:unknown)=>new Response(JSON.stringify(value),{headers:{"Content-Type":"application/json","Cache-Control":"no-store"}});
const safeFetchRequest=(url:string,signal:AbortSignal)=>new Request(url,{method:"GET",cache:"no-store",credentials:"omit",redirect:"error",signal});

/** All CacheStorage writes are restricted to immutable build assets, public index HTML
 * and internal release metadata. Business API requests never enter this store. */
export function createStaticReleaseRecovery({origin,storage,network,manifest,release}:{
 origin:string;storage:CacheStorage;network:typeof fetch;manifest:ManifestEntry[];release:CustomerReleaseInfo;
}){
 const url=(path:string)=>origin+path;
 const paths=manifestFiles(manifest,origin);
 const idPromise=textDigest(JSON.stringify({paths,release}));
 const readJson=async(cache:Cache,path:string):Promise<unknown>=>{
  try{const response=await cache.match(url(path));if(!response)return null;const raw=await response.text();return raw.length<=100_000?JSON.parse(raw):null;}catch{return null;}
 };
 const state=async()=>{
  const value=recordState(await readJson(await storage.open(STATE_CACHE),RECORD));if(!value)return null;
  // Selection belongs to the current release's own cache, never the global
  // activation pointer: a late message from an old worker cannot rewind it.
  const selected=await readJson(await storage.open(cacheName(value.current.id)),SELECTION);
  return {...value,selected:selected===value.current.id||selected===value.previous?.id?selected as string:value.current.id};
 };
 const saveState=async(value:State)=>(await storage.open(STATE_CACHE)).put(url(RECORD),recordResponse(value));
 const saveSelection=async(value:State,selected:string)=>{
  const now=await state();
  if(now?.current.id!==value.current.id||now.previous?.id!==value.previous?.id||
    (selected!==value.current.id&&selected!==value.previous?.id))throw Error("A newer release arrived. Retry.");
  await (await storage.open(cacheName(value.current.id))).put(url(SELECTION),recordResponse(selected));
 };
 const verifiedAsset=async(record:StaticRelease,file:StaticFile)=>{
  const cache=await storage.open(cacheName(record.id)),response=await cache.match(url(file.path));
  if(!response||response.redirected||(response.url&&response.url!==url(file.path))||!validMedia(file.path,response))return undefined;
  const bytes=await readBounded(response.clone(),MAX_FILE_BYTES);
  return bytes.byteLength<=MAX_FILE_BYTES&&await byteDigest(bytes)===file.digest?{response,bytes}:undefined;
 };
 const checkedFile=async(record:StaticRelease,file:StaticFile)=>(await verifiedAsset(record,file))?.response;
 const verify=async(record:StaticRelease,progress:(p:{checked:number;total:number})=>void=()=>{})=>{
  let checked=0;progress({checked,total:record.files.length});
  // Check every digest on every open, in small batches rather than serial
  // CacheStorage round trips. No persistent or time-based trust shortcut.
  for(let offset=0;offset<record.files.length;offset+=VERIFY_BATCH){
   const verified=await Promise.all(record.files.slice(offset,offset+VERIFY_BATCH).map(file=>checkedFile(record,file)));
   if(verified.some(file=>!file))throw Error("A verified release file is missing or changed.");
   checked+=verified.length;progress({checked,total:record.files.length});
  }
 };
 const healthy=async(record:StaticRelease|null)=>{
  if(!record)return null;
  try{await verify(record);return record;}catch{return null;}
 };
 const withDeadline=async<T>(work:(signal:AbortSignal)=>Promise<T>,duration:number)=>{
  const controller=new AbortController();let timeout:ReturnType<typeof setTimeout>|undefined;
  const deadline=new Promise<never>((_,reject)=>{timeout=setTimeout(()=>{reject(Error("Static release operation took too long."));controller.abort();},duration);});
  try{return await Promise.race([work(controller.signal),deadline]);}finally{clearTimeout(timeout);controller.abort();}
 };
 const download=async(path:string,signal:AbortSignal)=>{
  signal.throwIfAborted();
  const response=await network(safeFetchRequest(url(path),signal));
  signal.throwIfAborted();
  if(response.redirected||(response.url&&response.url!==url(path))||!validMedia(path,response))throw Error("Unexpected static release response.");
  const bytes=await readBounded(response.clone(),MAX_FILE_BYTES);
  signal.throwIfAborted();
  if(bytes.byteLength>MAX_FILE_BYTES)throw Error("Static release file exceeds size limit.");
  return {response,bytes};
 };
 async function install(){
  const id=await idPromise,existing=await state();
  if(existing?.current.id===id||existing?.previous?.id===id){
   // Reinstallation of the exact build must never erase a retained release.
   const record=existing.current.id===id?existing.current:existing.previous!;
   if(!await healthy(record))await repair(record);
   return;
  }
  const cache=await storage.open(cacheName(id));
  try{
   const record=await withDeadline(async signal=>{
    let total=0;const files:StaticFile[]=[],set=new Set(paths.map(file=>file.path));
    // Only the exact, immutable Vite URL can carry over. Always fetch HTML and
    // explicitly revisioned entries. A bad cache hit is a normal download.
    for(const file of paths){
     const prior=existing && file.revision===null && immutableStaticPath(file.path)
       ? existing.current.files.find(f=>f.path===file.path) : undefined;
     const reused=existing && prior ? await verifiedAsset(existing.current,prior).catch(()=>undefined) : undefined;
     signal.throwIfAborted();
     const {response,bytes}=reused ?? await download(file.path,signal);
     total+=bytes.byteLength;if(total>MAX_BUILD_BYTES)throw Error("Static release exceeds cache limit.");
     if(file.path==="/index.html"&&!shellMatches(new TextDecoder().decode(bytes),set,origin))throw Error("App shell belongs to a different build.");
     const digest=reused && prior ? prior.digest : await byteDigest(bytes);signal.throwIfAborted();
     await cache.put(url(file.path),response);files.push({path:file.path,digest});
    }
    const record={id,release,files};
    await verify(record);signal.throwIfAborted();return record;
   },60_000);
   await cache.put(url(RECORD),recordResponse(record));
  }catch(error){await storage.delete(cacheName(id));throw error;}
 }
 async function activate(){
  const id=await idPromise,old=await state();
  const record=releaseRecord(await readJson(await storage.open(cacheName(id)),RECORD));
  const candidate=await healthy(record);
  if(!candidate||candidate.id!==id){
   // Cache lost after install: never advance the pointer to a broken release.
   if(old&&await healthy(old.current))return;
   if(old&&await healthy(old.previous))return;
   throw Error("No verified release available.");
  }
  const oldCurrent=old?.current.id!==id?old?.current:null;
  const previous=await healthy(oldCurrent??old?.previous??null)??await healthy(old?.previous?.id!==id?old?.previous??null:null);
  const next={current:candidate,previous:previous?.id===id?null:previous,selected:candidate.id};
  await (await storage.open(cacheName(candidate.id))).put(url(SELECTION),recordResponse(candidate.id));
  await saveState(next);
  // Activation serializes this root scope. Only this explicitly owned static
  // cache namespace is pruned, retaining the current and verified predecessor.
  const keep=new Set([cacheName(candidate.id),...(previous&&previous.id!==id?[cacheName(previous.id)]:[])]);
  for(const name of await storage.keys())if(name.startsWith(PREFIX)&&validId(name.slice(PREFIX.length))&&!keep.has(name))await storage.delete(name);
 }
 async function repair(record:StaticRelease){
  // A lost entry (including index HTML) may be restored only when the server
  // returns byte-identical content from the original verified release.
  await withDeadline(async signal=>{
   const cache=await storage.open(cacheName(record.id));
   for(const file of record.files){
    signal.throwIfAborted();
    if(await checkedFile(record,file))continue;
    const {response,bytes}=await download(file.path,signal);
    if(await byteDigest(bytes)!==file.digest)throw Error("Host does not have this exact verified release.");
    signal.throwIfAborted();await cache.put(url(file.path),response);
   }
   await verify(record);signal.throwIfAborted();
  },8000);
 }
 const selectedRecord=(value:State)=>value.selected===value.current.id?value.current:value.previous;
 const unavailable=(previous:StaticRelease|null,currentAvailable=false)=>{
  const prior=previous?'<p>A complete previous release is available.</p><a href="/?'+ROLLBACK_PARAM+'=previous">Open previous version</a>':currentAvailable?'<p>The current version is available. Choose Try again to reopen it.</p>':'<p>No complete verified release is available on this device. Reconnect and try again.</p>';
  return new Response('<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>LocalEats recovery</title><main><h1>LocalEats could not open</h1><p>App files are unavailable. This recovery screen did not submit a new order. Check existing Orders after reopening.</p>'+prior+'<p><a href="/?'+ROLLBACK_PARAM+'=retry">Reconnect and try again</a></p></main></html>',{status:503,headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store"}});
 };
 async function navigate(request:Request){
  const requested=new URL(request.url);
  try{
   let value=await state();if(!value)return unavailable(null);
   if(requested.searchParams.get(ROLLBACK_PARAM)==="retry"){
    try{
     await repair(value.current);
     await saveSelection(value,value.current.id);value={...value,selected:value.current.id};
    }catch{/* retain previous pointer and truthful recovery choice */}
   }
   const selected=selectedRecord(value);
   if(selected&&await healthy(selected)){
    const shell=selected.files.find(file=>file.path==="/index.html")!;
    const response=await checkedFile(selected,shell);if(response)return response;
   }
   const previous=await healthy(value.previous);
   if(previous&&requested.searchParams.get(ROLLBACK_PARAM)==="previous"){
    const shell=await checkedFile(previous,previous.files.find(file=>file.path==="/index.html")!);
    if(shell){await saveSelection(value,previous.id);return shell;}
   }
   return unavailable(previous,selected?.id!==value.current.id&&!!await healthy(value.current));
  }catch{return unavailable(null);}
 }
 async function asset(request:Request):Promise<Response>{
  try{
   const path=new URL(request.url).pathname,value=await state();
   if(value){
    const first=selectedRecord(value),other=first?.id===value.current.id?value.previous:value.current;
    const a=first?.files.find(file=>file.path===path),b=other?.files.find(file=>file.path===path);
    // A shared immutable path must refer to the same bytes across snapshots.
    if(!(a&&b&&a.digest!==b.digest)){
     if(first&&a){const cached=await checkedFile(first,a);if(cached)return cached;}
     if(other&&b){const cached=await checkedFile(other,b);if(cached)return cached;}
    }
   }
  }catch{/* never return a different build's file */}
  return new Response("Verified static file unavailable",{status:503,headers:{"Cache-Control":"no-store"}});
 }
 async function checkUpdate(progress:(p:{checked:number;total:number})=>void,onRelease:(info:CustomerReleaseInfo)=>void){
  const value=await state();if(!value)throw Error("No verified release available.");
  try{
   await repair(value.current);onRelease(value.current.release);await verify(value.current,progress);
   await saveSelection(value,value.current.id);return {kind:"current" as const};
  }catch{
   const previous=await healthy(value.previous);
   if(!previous)throw Error("Current and previous release could not be verified.");
   return {kind:"previous" as const,release:previous.release};
  }
 }
 return {install,activate,navigate,asset,checkUpdate,async status(){
  const value=await state();if(!value)return null;
  const selected=selectedRecord(value);
  return selected?{selected,previous:selected.id!==value.current.id,current:value.current.release}:null;
 }};
}
