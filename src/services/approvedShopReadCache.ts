// Public, location-independent approved directory only. The existing nearby
// catalog policy allows 15 seconds of reuse. Never store it on disk.
export function createApprovedShopReadCache<T extends {shops?:unknown[]}>(load:()=>Promise<T>,now=()=>Date.now()){
 let cached:{at:number;value:T}|null=null;
 let pending:Promise<T>|null=null;
 let generation=0;
 function invalidate(){cached=null;generation++;}
 async function read():Promise<T>{
  const age=cached?now()-cached.at:Infinity;
  if(cached&&age>=0&&age<15_000)return structuredClone(cached.value);
  cached=null;
  if(pending)return structuredClone(await pending);
  const started=generation;
  const task=(async()=>{
   const value=await load();
   if(!Array.isArray(value.shops))throw Error("The approved shop catalog is unavailable.");
   if(started===generation)cached={at:now(),value:structuredClone(value)};
   return value;
  })();
  pending=task;
  try{return structuredClone(await task);}
  finally{if(pending===task)pending=null;}
 }
 return {read,invalidate};
}
