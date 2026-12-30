import {pickupLocationExpiryDelay,type FreshPickupLocation} from "./pickupLocationQuality.ts";

// Start before the two-minute validity limit, allowing the existing 20s
// acquisition budget. Only the device's actual fresh sample can renew it.
export const LOCATION_REFRESH_LEAD_MS=30_000;
export const LOCATION_RETRY_GAP_MS=30_000;
export const LOCATION_CHECK_INTERVAL_MS=10_000;
export const LOCATION_MAX_AUTO_FAILURES=2;

export function shouldRefreshPickupLocation({allowed,visible,online,inFlight,location,lastAttempt,failures,now=Date.now()}:{
 allowed:boolean;visible:boolean;online:boolean;inFlight:boolean;location:FreshPickupLocation|null;
 lastAttempt:number|null;failures:number;now?:number;
}):boolean{
 if(!allowed||!visible||!online||inFlight||failures>=LOCATION_MAX_AUTO_FAILURES)return false;
 if(lastAttempt!==null&&now>=lastAttempt&&now-lastAttempt<LOCATION_RETRY_GAP_MS)return false;
 return !location||pickupLocationExpiryDelay(location,now)<=LOCATION_REFRESH_LEAD_MS;
}
