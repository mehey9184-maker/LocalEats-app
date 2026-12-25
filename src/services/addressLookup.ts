/** A selected pin is not evidence of positional accuracy. Only a finite,
 * positive browser-reported estimate may be displayed in metres. */
export function addressAccuracyLabel(gpsAccuracy:number|null,manuallySelected:boolean):string {
 if(manuallySelected)return "Selected map pin";
 if(typeof gpsAccuracy==="number"&&Number.isFinite(gpsAccuracy)&&gpsAccuracy>0)return "GPS ±"+Math.ceil(gpsAccuracy)+" m";
 return "Selected location · accuracy unknown";
}
/** Every new explicit lookup cancels the old one. An aborted response is
 * never allowed to update the selected address, even if transport ignores abort. */
export function createAddressLookupController(){
 let active:AbortController|null=null;
 return {
  start(){active?.abort();active=new AbortController();const controller=active;return {signal:controller.signal,current:()=>active===controller&&!controller.signal.aborted};},
  cancel(){active?.abort();active=null;},
 };
}
export async function boundedAddressJson(url:string,signal:AbortSignal,transport:typeof fetch=fetch,timeoutMs=8000):Promise<unknown>{
 const controller=new AbortController();
 const cancel=()=>controller.abort();
 if(signal.aborted)cancel();
 else signal.addEventListener("abort",cancel,{once:true});
 let timer:ReturnType<typeof setTimeout>|undefined;
 const deadline=new Promise<never>((_,reject)=>{timer=setTimeout(()=>{controller.abort();reject(new Error("Address lookup timed out"));},timeoutMs);});
 try{
  return await Promise.race([(async()=>{
   if(controller.signal.aborted)throw new Error("Address lookup cancelled");
   const response=await transport(url,{signal:controller.signal});
   if(!response.ok)throw new Error("Address lookup unavailable");
   return response.json();
  })(),deadline]);
 }finally{signal.removeEventListener("abort",cancel);if(timer!==undefined)clearTimeout(timer);}
}
