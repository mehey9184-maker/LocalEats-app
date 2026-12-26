import type {CartItem} from "../types";
import type {ServerRecoveryState} from "./pickupCreateRecovery.ts";
import {pickupCartMatchesIntent} from "./pickupMapping.ts";
import {savedPickupRetrySummary} from "./pickupCartRules.ts";

export type PickupPriceConflictRequest={key:string;revision:number;previousTotalMinor:number;paymentMethod:"cash"|"card_machine"};
export function isPickupPriceConflict(error:unknown):boolean {
 if(!error||typeof error!=="object")return false;
 const e=error as {status?:unknown;code?:unknown;contractRejection?:unknown};
 return e.status===409&&e.code==="PRICE_CHANGED"&&e.contractRejection===true;
}
/** A price rejection alone is not proof the previous request may be retired.
 * Bind the comparison to the exact tab request, reserved ledger and basket. */
export function pickupPriceConflictRequest(error:unknown,pending:unknown,cart:CartItem[],state:ServerRecoveryState|null):PickupPriceConflictRequest|null {
 if(!isPickupPriceConflict(error)||!state||state.phase!=="reserved"||state.order_id!==null||!state.key||!pickupCartMatchesIntent(cart,pending))return null;
 const original=pending as {idempotency_key?:unknown;payment_method?:unknown}|null;
 const summary=savedPickupRetrySummary(pending);
 if(!summary||original?.idempotency_key!==state.key||!(original?.payment_method==="cash"||original?.payment_method==="card_machine"))return null;
 return {key:state.key,revision:state.revision,previousTotalMinor:summary.totalMinor,paymentMethod:original.payment_method};
}
/** Only called after the explicit Review updated order click. The API's
 * discard operation atomically checks account, revision, key and no commit.
 * Never replay, create or assume a failed discard succeeded. */
export async function resolvePickupPriceConflict(request:PickupPriceConflictRequest,ports:{current:()=>boolean;read:()=>Promise<ServerRecoveryState>;discard:(state:ServerRecoveryState)=>Promise<ServerRecoveryState>}):Promise<{kind:"changed";state:ServerRecoveryState|null}|{kind:"cleared";state:ServerRecoveryState}>{
 if(!ports.current())return {kind:"changed",state:null};
 const latest=await ports.read();
 if(!ports.current())return {kind:"changed",state:null};
 if(latest.phase!=="reserved"||latest.order_id!==null||latest.key!==request.key||latest.revision!==request.revision)return {kind:"changed",state:latest};
 const cleared=await ports.discard(latest);
 if(!ports.current())return {kind:"changed",state:null};
 if(cleared.phase!=="clear"||cleared.key!==null||cleared.order_id!==null||cleared.revision<=latest.revision)throw Error("The previous pickup request was not confirmed as cleared. Check Orders before continuing.");
 return {kind:"cleared",state:cleared};
}
