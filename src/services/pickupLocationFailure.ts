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
