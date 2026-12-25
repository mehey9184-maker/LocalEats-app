// Public, location-independent approved directory only. The existing nearby
// catalog policy allows 15 seconds of reuse. Never store it on disk.
export function createApprovedShopReadCache<T extends {shops?:unknown[]}>(load:(signal:AbortSignal)=>Promise<T>,now=()=>Date.now(),timeoutMs=10000){
 let cached:{at:number;value:T}|null=null;
 let pending:Promise<T>|null=null;
 let generation=0;
 // A manual refresh must not join a directory read started before it.
 function invalidate(){cached=null;generation++;pending=null;}
 async function read():Promise<T>{
  const age=cached?now()-cached.at:Infinity;
  if(cached&&age>=0&&age<15_000)return structuredClone(cached.value);
  cached=null;
  if(pending)return structuredClone(await pending);
  const started=generation;
  const task=(async()=>{
   const controller=new AbortController();
   let timer:ReturnType<typeof setTimeout>|undefined;
   let value:T;
   try{
    const deadline=new Promise<never>((_,reject)=>{
     timer=setTimeout(()=>{
      reject(Error("The shop directory took too long. Please retry."));
      controller.abort();
     },timeoutMs);
    });
    value=await Promise.race([load(controller.signal),deadline]);
   }finally{clearTimeout(timer);}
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
