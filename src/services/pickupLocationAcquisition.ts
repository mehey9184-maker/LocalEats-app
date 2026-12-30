import {readFreshPickupLocation,PICKUP_LOCATION_PREFERRED_ACCURACY_METRES} from "./pickupLocationQuality.ts";

type Callbacks={
 position:(p:GeolocationPosition)=>void;
 error:(e:Pick<GeolocationPositionError,"code"|"message">)=>void;
 progress:(bestAccuracy:number|null)=>void;
};
type Timings={deadlineMs:number;refineMs:number};
const defaultTimings={deadlineMs:20_000,refineMs:8_000};
/** A single, bounded, cancellable browser acquisition. Prefer a precise fix;
 * use a less precise fresh sample only after attempting refinement. No fake
 * coordinates, permanent watch or background network polling. */
export function acquirePickupLocation(
 geo:Pick<Geolocation,"getCurrentPosition"|"watchPosition"|"clearWatch">,
 callbacks:Callbacks,timings:Timings=defaultTimings,initial:{allowRecentFix?:boolean}={},
):()=>void{
 let done=false,watchId:number|undefined,refineTimer:ReturnType<typeof setTimeout>|undefined;
 let best:GeolocationPosition|undefined,last:GeolocationPosition|undefined;
 const options:PositionOptions={enableHighAccuracy:true,maximumAge:0,timeout:Math.min(15_000,timings.deadlineMs)};
 const cleanup=()=>{
  if(done)return false;
  done=true;clearTimeout(deadline);if(refineTimer!==undefined)clearTimeout(refineTimer);
  if(watchId!==undefined)try{geo.clearWatch(watchId);}catch{/* already stopped */}
  return true;
 };
 const finish=()=>{
  if(!cleanup())return;
  if(best&&readFreshPickupLocation(best)){callbacks.position(best);return;}
  if(last){callbacks.position(last);return;}
  callbacks.error({code:3,message:"Location check timed out."});
 };
 const error=(e:Pick<GeolocationPositionError,"code"|"message">)=>{
  if(done)return;
  if(e.code===1){if(cleanup())callbacks.error(e);return;}
  if(best||last){finish();return;}
  if(cleanup())callbacks.error(e);
 };
 const sample=(position:GeolocationPosition)=>{
  if(done)return;
  last=position;
  const fresh=readFreshPickupLocation(position);
  if(fresh&&(!best||!readFreshPickupLocation(best)||fresh.accuracy<=best.coords.accuracy))best=position;
  const accuracy=best?.coords.accuracy??last.coords.accuracy;
  callbacks.progress(Number.isFinite(accuracy)&&accuracy>0?Math.ceil(accuracy):null);
  if(fresh&&fresh.accuracy<=PICKUP_LOCATION_PREFERRED_ACCURACY_METRES)finish();
 };
 const deadline=setTimeout(finish,timings.deadlineMs);
 // The browser may already have a very recent accurate OS fix. Only first
 // acquisition can use it; refresh/refinement always requests fresh GPS.
 try{geo.getCurrentPosition(position=>{
  sample(position);if(done)return;
  if(typeof geo.watchPosition!=="function"||typeof geo.clearWatch!=="function"){finish();return;}
  refineTimer=setTimeout(finish,timings.refineMs);
  try{const id=geo.watchPosition(sample,error,options);watchId=id;if(done)geo.clearWatch(id);}
  catch{finish();}
 },error,initial.allowRecentFix?{...options,maximumAge:15_000}:options);}catch{error({code:2,message:"Device location unavailable."});}
 return ()=>{cleanup();};
}
