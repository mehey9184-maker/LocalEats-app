export const REVIEW_DELAY_MS=15*60_000;
export type MealReviewPrompt={order_id:string;restaurant_name:string;collected_at:string;available_at:string};
export type MealReviewAction={action:"later"}|{action:"skip"}|{action:"submit";rating:number;comment?:string};
export type MealReviewResult={status:"later"|"skipped"|"submitted";available_at:string|null};
export const pickupMealReviewsEnabled=()=>import.meta.env?.VITE_PICKUP_MEAL_REVIEWS_ENABLED==="true";
export function verifyMealReviewPrompt(value:unknown):MealReviewPrompt|null{
 if(value===null)return null;
 if(!value||typeof value!=="object"||Array.isArray(value))throw Error("Review availability could not be verified.");
 const p=value as MealReviewPrompt;
 if(typeof p.order_id!=="string"||!p.order_id||typeof p.restaurant_name!=="string"||!p.restaurant_name.trim()||
    typeof p.collected_at!=="string"||typeof p.available_at!=="string"||!Number.isFinite(Date.parse(p.collected_at))||
    !Number.isFinite(Date.parse(p.available_at))||Date.parse(p.available_at)<Date.parse(p.collected_at)+REVIEW_DELAY_MS)throw Error("Review availability could not be verified.");
 return p;
}
export function mealReviewDue(prompt:MealReviewPrompt|null,now:number){return !!prompt&&Number.isFinite(now)&&now>=Date.parse(prompt.available_at)&&now>=Date.parse(prompt.collected_at)+REVIEW_DELAY_MS;}
export function acceptMealReviewResult(value:unknown,action:MealReviewAction):MealReviewResult{
 const r=value as MealReviewResult;
 const expected=action.action==="later"?"later":action.action==="skip"?"skipped":"submitted";
 if(!r||r.status!==expected||(expected==="later"?(typeof r.available_at!=="string"||!Number.isFinite(Date.parse(r.available_at))):r.available_at!==null))throw Error("Your review choice was not confirmed. Try again.");
 return r;
}

export const MEAL_REVIEW_READ_BACKOFF_MS=5*60_000;
export type MealReviewReadAttempt={key:string;at:number;entry:number};
/** A null prompt is not a permanent verdict. Only fresh candidates or a
 * real reentry after backoff can ask again; history polling never does. */
export function canReadMealReview(last:MealReviewReadAttempt|null,key:string,entry:number,hasPrompt:boolean,now=Date.now()){
 if(!key||hasPrompt)return false;
 return !last||last.key!==key||(last.entry!==entry&&now-last.at>=MEAL_REVIEW_READ_BACKOFF_MS);
}
