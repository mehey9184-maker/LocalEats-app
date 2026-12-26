import {PickupApiError} from "../pickup/client.ts";
// Standard GeolocationPositionError codes: denied=1, unavailable=2, timeout=3.
// Unknown errors must not be described as a confirmed timeout.
export function pickupLocationFailure(code:unknown):{issue:string;notification:string}{
 if(code===1)return {
  issue:"Location access denied. Allow location in settings, then check again.",
  notification:"Location access denied. Allow your real location to discover pickup shops within 4 km."
 };
 if(code===3)return {
  issue:"Location timed out. Enable location, then check again.",
  notification:"Location timed out. Please retry; no default discovery location is used."
 };
 return {
  issue:"Location is unavailable. Check device location settings, then check again.",
  notification:"Location is unavailable. You can still browse."
 };
}

/** No coordinates are displayed or substituted; only accuracy guidance. */
export function pickupLocationQualityRecovery(position:GeolocationPosition):string{
 const accuracy=position?.coords?.accuracy;
 const detail=Number.isFinite(accuracy)&&accuracy>500?` Current accuracy is about ${Math.ceil(accuracy)} m; 500 m or better is needed, and we must be sure you are within 4 km.`:"";
 return "Location is not accurate or recent enough."+detail+" On your phone, allow precise location in device and browser settings. Move outside or near a window, then check again. You can still browse.";
}

/** Translate only verified API contract errors; preserve uncertainty and
 * recovery guidance for transport and unrecognized failures. */
export function pickupCheckoutErrorMessage(error:unknown,fallback:string):string{
 if(error instanceof PickupApiError&&error.contractRejection){
  switch(error.code){
   case "OUTSIDE_PICKUP_RADIUS":return "This shop is more than 4 km away. Move closer or choose a nearby shop. Your basket is saved.";
   case "OUTSIDE_PICKUP_PILOT":return "Pickup ordering is not available in this pilot area yet. You can still browse.";
   case "INVALID_COORDINATES":return "We could not verify your location. Close checkout and check your location again. Your basket is saved.";
   case "SHOP_LOCATION_UNAVAILABLE":return "This shop has no verified pickup location. Try another shop or check later.";
   case "SHOP_UNAVAILABLE":return "This shop is not accepting pickup orders. You can still browse.";
  }
 }
 return error instanceof Error?error.message:fallback;
}
