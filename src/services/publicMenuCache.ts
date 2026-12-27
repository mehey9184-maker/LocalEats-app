// Public menu snapshots only. Keep prices in memory, not browser storage.
// Shop approval/open status and checkout quotes remain fresh server decisions.
export const PUBLIC_MENU_TTL_MS=180_000;
// A proven current version can reuse the menu for much longer. The safety
// expiry bounds stale data if the change signal ever becomes unavailable.
export const VERSIONED_MENU_MAX_AGE_MS=30*60_000;
export function verifiedMenuRevision(value:unknown):number|null{
 if(typeof value!=="number"||!Number.isSafeInteger(value)||value<0)return null;
 return value;
}
export function createPublicMenuCache<T extends {menu_items?:unknown[]}>(
 load:(id:string)=>Promise<T>,now:()=>number=()=>Date.now()
){
 const verified=new Map<string,{time:number;result:T;revision:number|null}>();
 const pending=new Map<string,Promise<T>>();
 let generation=0;
 async function read(id:string,priorityLoad?:(id:string)=>Promise<T>,rawRevision?:unknown):Promise<T>{
  if(typeof id!=="string"||!id)throw Error("Invalid shop.");
  const revision=verifiedMenuRevision(rawRevision);
  const key=JSON.stringify([id,revision]);
  const ttl=revision===null?PUBLIC_MENU_TTL_MS:VERSIONED_MENU_MAX_AGE_MS;
  const cached=verified.get(key),age=cached?now()-cached.time:Infinity;
  if(cached&&age>=0&&age<ttl)return structuredClone(cached.result);
  verified.delete(key);
  const running=pending.get(key);
  if(running)return structuredClone(await running);
  const started=generation;
  const task=(async()=>{
   // Bound even transports that ignore their AbortSignal; a timed-out result
   // cannot populate a verified cache later.
   let timer:ReturnType<typeof setTimeout>|undefined;
   let result:T;
   try{
    result=await Promise.race([(priorityLoad??load)(id),new Promise<never>((_,reject)=>{
      timer=setTimeout(()=>reject(Error("Menu timed out. Refresh to try again.")),5000);
    })]);
   }finally{clearTimeout(timer);}
   const ids=new Set<string>();
   if(!Array.isArray(result.menu_items)||result.menu_items.some(value=>{
     const row=value as Record<string,unknown>|null;
     if(!row||typeof row!=="object"||String(row.shop_id)!==id||
       !(typeof row.id==="string"&&row.id.trim() || typeof row.id==="number"&&Number.isSafeInteger(row.id))||
       ids.has(String(row.id)) || typeof row.is_available!=="boolean")return true;
     ids.add(String(row.id));
     return row.is_available&&(typeof row.price!=="number"||!Number.isFinite(row.price)||row.price<0||
       typeof row.name!=="string"||!row.name.trim());
   }))throw Error("The service returned an invalid shop menu.");
   if(started===generation)verified.set(key,{time:now(),result:structuredClone(result),revision});
   while(verified.size>30)verified.delete(verified.keys().next().value!);
   return result;
  })();
  pending.set(key,task);
  try{return structuredClone(await task)}
  finally{if(pending.get(key)===task)pending.delete(key);}
 }
 // The only pending reads are already going to the server. Reuse them instead
 // of duplicating requests when a user explicitly refreshes.
 function invalidate(options:{retainVersioned?:boolean}={}) {
  generation++;
  if(!options.retainVersioned){verified.clear();return;}
  // A new authoritative directory read must supply the matching revision
  // before any retained snapshot is usable. Unknown revisions always reload.
  for(const [key,entry] of verified)if(entry.revision===null)verified.delete(key);
 }
 return {read,invalidate};
}
