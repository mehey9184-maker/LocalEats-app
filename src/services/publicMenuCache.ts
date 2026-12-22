// Public menu snapshots only. Keep prices in memory, not browser storage.
// Shop approval/open status and checkout quotes remain fresh server decisions.
export const PUBLIC_MENU_TTL_MS=180_000;
export function createPublicMenuCache<T extends {menu_items?:unknown[]}>(
 load:(id:string)=>Promise<T>,now:()=>number=()=>Date.now()
){
 const verified=new Map<string,{time:number;result:T}>();
 const pending=new Map<string,Promise<T>>();
 async function read(id:string,priorityLoad?:(id:string)=>Promise<T>):Promise<T>{
  if(typeof id!=="string"||!id)throw Error("Invalid shop.");
  const cached=verified.get(id),age=cached?now()-cached.time:Infinity;
  if(cached&&age>=0&&age<PUBLIC_MENU_TTL_MS)return structuredClone(cached.result);
  verified.delete(id);
  const running=pending.get(id);
  if(running)return structuredClone(await running);
  const task=(async()=>{
   const result=await (priorityLoad??load)(id);
   if(!Array.isArray(result.menu_items)||result.menu_items.some(value=>{
     const row=value as Record<string,unknown>|null;
     return !row||typeof row!=="object"||String(row.shop_id)!==id||row.id==null||
       (row.is_available===true&&(typeof row.price!=="number"||!Number.isFinite(row.price)||row.price<0||typeof row.name!=="string"));
   }))throw Error("The service returned an invalid shop menu.");
   verified.set(id,{time:now(),result:structuredClone(result)});
   while(verified.size>30)verified.delete(verified.keys().next().value!);
   return result;
  })();
  pending.set(id,task);
  try{return structuredClone(await task)}
  finally{if(pending.get(id)===task)pending.delete(id);}
 }
 // The only pending reads are already going to the server. Reuse them instead
 // of duplicating requests when a user explicitly refreshes.
 function invalidate(){verified.clear()}
 return {read,invalidate};
}
