import type {Shop} from "../types";
import {PICKUP_ORDER_RADIUS_KM} from "./pickupMapping.ts";

// Client-side quality guidance, not proof of physical presence or authorization.
// Coordinates remain unchanged and the server independently enforces 4 km.
export const PICKUP_LOCATION_MAX_AGE_MS=120_000;
export const PICKUP_LOCATION_PREFERRED_ACCURACY_METRES=200;
export const PICKUP_LOCATION_MAX_ACCURACY_METRES=500;
export type FreshPickupLocation={lat:number;lng:number;accuracy:number;observedAt:number};

export function readFreshPickupLocation(position:GeolocationPosition,now=Date.now()):FreshPickupLocation|null{
 const {latitude:lat,longitude:lng,accuracy}=position.coords;
 const observedAt=position.timestamp;
 if(!Number.isFinite(lat)||Math.abs(lat)>90||!Number.isFinite(lng)||Math.abs(lng)>180||
    !Number.isFinite(accuracy)||accuracy<=0||accuracy>PICKUP_LOCATION_MAX_ACCURACY_METRES||
    !Number.isFinite(observedAt)||observedAt>now||now-observedAt>=PICKUP_LOCATION_MAX_AGE_MS)return null;
 return {lat,lng,accuracy,observedAt};
}

export function pickupLocationExpiryDelay(location:FreshPickupLocation,now=Date.now()):number{
 return now<location.observedAt?0:Math.max(0,location.observedAt+PICKUP_LOCATION_MAX_AGE_MS-now);
}

// A measured distance whose uncertainty spans the boundary is not known to be
// inside or outside. Keep the real menu, but withhold the eligibility claim.
export function applyPickupLocationUncertainty(shops:Shop[],location:FreshPickupLocation|null):Shop[]{
 if(!location)return shops;
 const radius=location.accuracy/1000;
 return shops.map(shop=>{
  const distance=shop.distance;
  if(typeof distance!=="number"||!Number.isFinite(distance))return shop;
  if(distance-radius<=PICKUP_ORDER_RADIUS_KM&&distance+radius>PICKUP_ORDER_RADIUS_KM)
   return {...shop,distance:undefined};
  return shop;
 });
}

/** Explain the existing checkout gate; do not derive permissions or authorize
 * pickup here. The shop distance is already uncertainty-qualified. */
export function pickupCheckoutLocationIssue({location,locationIssue,catalogCurrent,shop,now=Date.now()}:{
 location:FreshPickupLocation|null;locationIssue:string|null;catalogCurrent:boolean;shop:Pick<Shop,"distance">|undefined;now?:number;
}):string|null{
 const saved=" Close checkout to check your location. Your basket is saved.";
 if(!location)return (locationIssue||"Check your location before reviewing this pickup.")+saved;
 if(pickupLocationExpiryDelay(location,now)===0)return "Location expired."+saved;
 if(!catalogCurrent)return "We are verifying pickup availability for your location."+saved;
 if(!shop)return null; // The verified catalog, not GPS, determines shop availability.
 if(typeof shop.distance!=="number"||!Number.isFinite(shop.distance)||shop.distance<0)
  return "We can’t confirm this shop is within 4 km."+saved;
 if(shop.distance>PICKUP_ORDER_RADIUS_KM)
  return "This shop is more than 4 km away. Move closer or choose a nearby shop. Your basket is saved.";
 return null;
}
