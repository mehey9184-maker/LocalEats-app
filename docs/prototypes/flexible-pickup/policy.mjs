/** FUTURE POLICY PROTOTYPE — this file is deliberately outside application runtime.
 * No route, production flag, direct database write, or admin toggle calls it.
 * All inputs representing eligibility, history, quotes and distance must be
 * derived or verified by the server when it is eventually integrated.
 */
export const FLEXIBLE_PICKUP_DISTANCE_DEFAULT=false;
const ordinary=(decision,reason)=>({decision,reason});
export function evaluatePickupDistance(facts,policy={enabled:FLEXIBLE_PICKUP_DISTANCE_DEFAULT}){
 if(facts?.basePickupEligible!==true)return ordinary("blocked","base_pickup_unavailable");
 if(facts.pilotDistanceEligible===true)return ordinary("allow","existing_pilot_eligibility");
 if(policy?.enabled!==true)return ordinary("browse_only","existing_distance_gate");
 const {maxExtendedKm,repeatWarningKm}=policy;
 // Commercial thresholds must be explicitly configured after pilot evidence.
 if(!Number.isFinite(maxExtendedKm)||maxExtendedKm<=4||!Number.isFinite(repeatWarningKm)||repeatWarningKm<4||repeatWarningKm>maxExtendedKm)
  return ordinary("browse_only","extended_policy_not_configured");
 const {distanceKm,locationSource}=facts;
 if(!Number.isFinite(distanceKm)||distanceKm<0||!["device","selected_area"].includes(locationSource))
  return ordinary("browse_only","select_area_and_review_shop");
 if(distanceKm>maxExtendedKm)return ordinary("browse_only","extended_pickup_limit");
 // A manual area is not verified physical presence. Confirmation means only
 // that the customer understands the shop address and agrees to collect.
 if(facts.confirmedForCurrentIntent===true)return ordinary("allow","pickup_intent_confirmed");
 if(locationSource==="device"&&facts.collectedAtSameShop===true&&distanceKm<=repeatWarningKm)
  return ordinary("allow","verified_same_shop_repeat");
 return ordinary("confirm_pickup","review_distance_and_collection");
}
