/**
 * P4: truthful, consistent, human-readable discovery status.
 * This is PRESENTATION ONLY. Eligibility and pricing still come from
 * the authoritative pickup mapping/API, not this helper.
 */
export type ShopCardTrustState = {
  badge: "Outside 4 km" | "Location needed" | "Not taking orders" | "Open Now" | "Closed";
  actionHint: "Pickup at shop" | "Browse menu only";
  hoursHint: string | null;
};

export function shopCardTrustState(input:{
  outsidePickupArea:boolean;
  locationUnknown:boolean;
  notAcceptingOrders:boolean;
  isOpen:boolean;
  nextOpeningTime?:string|null;
}):ShopCardTrustState{
  const browseOnly=input.outsidePickupArea||input.locationUnknown||input.notAcceptingOrders||!input.isOpen;
  const badge=input.outsidePickupArea?"Outside 4 km":
    input.locationUnknown?"Location needed":
    input.notAcceptingOrders?"Not taking orders":
    input.isOpen?"Open Now":"Closed";
  // Never invent "Soon" if actual hours are not available.
  const hoursHint=!browseOnly || input.outsidePickupArea || input.locationUnknown || input.notAcceptingOrders
    ? null
    : input.nextOpeningTime?.trim() ? `Opens ${input.nextOpeningTime.trim()}` : "Opening time unavailable";
  return {badge,actionHint:browseOnly?"Browse menu only":"Pickup at shop",hoursHint};
}

type Guidance={title:string;detail:string};
type WarningInputs={outsidePickupArea:boolean;locationUnknown:boolean;notAcceptingOrders:boolean;isOpen:boolean;openingTime?:string|null;closingTime?:string|null;storedActive?:boolean};
/** Explain the authoritative state; this never grants ordering eligibility. */
export function shopWarningGuidance(input:WarningInputs,now=new Date()):{location:Guidance|null;availability:Guidance|null}{
 const location=input.locationUnknown?{title:"Location needed to order",detail:"Allow location on your device, then tap Check location to find pickup shops."}:input.outsidePickupArea?{title:"Outside pickup area",detail:"Choose a shop within 4 km. You can still browse this menu."}:null;
 if(input.isOpen&&!input.notAcceptingOrders)return {location,availability:null};
 const valid=(value:string|null|undefined):value is string=>typeof value==="string"&&/^([01]\d|2[0-3]):[0-5]\d$/.test(value);
 const opening=input.openingTime,closing=input.closingTime;
 if(input.storedActive!==false&&valid(opening)&&valid(closing)&&opening!==closing&&Number.isFinite(now.getTime())){
  const minute=new Intl.DateTimeFormat("en-GB",{timeZone:"Africa/Johannesburg",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).format(now);
  const scheduledOpen=opening<closing?minute>=opening&&minute<closing:minute>=opening||minute<closing;
  if(!scheduledOpen)return {location,availability:{title:"Closed now",detail:"Listed opening time: "+opening+". Check again then or choose another shop."}};
 }
 return {location,availability:{title:"Pickup unavailable",detail:"Try another shop or check later. You can still browse this menu."}};
}
