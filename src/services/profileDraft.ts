type Draft={fullName:string;phone:string;address:string;latitude?:number;longitude?:number};
/** An address and its pin remain atomic while a customer is editing either. */
export function mergeProfileDraft(draft:Draft,previous:Draft,next:Draft):Draft {
 const untouchedAddress=draft.address===previous.address&&draft.latitude===previous.latitude&&draft.longitude===previous.longitude;
 return {
  fullName:draft.fullName===previous.fullName?next.fullName:draft.fullName,
  phone:draft.phone===previous.phone?next.phone:draft.phone,
  address:untouchedAddress?next.address:draft.address,
  latitude:untouchedAddress?next.latitude:draft.latitude,
  longitude:untouchedAddress?next.longitude:draft.longitude,
 };
}
