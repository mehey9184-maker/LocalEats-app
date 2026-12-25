import type {PickupTrackingOrder,PickupOrder} from '../pickup/client';
import {trackingPickups} from './pickupOrderViews.ts';

const RECENT_LIMIT=50;
const ACTIVE_LIMIT=100;
const ACTIVE_STATES=new Set(['pending','preparing','ready_for_pickup']);
type TrackingOptions={uid:string;current:()=>boolean;signal:AbortSignal};
type TrackingResult={orders:PickupTrackingOrder[];complete:boolean};
/** A full recent page requires an explicit active-only completeness response.
 * Older API versions, unknown outcomes and malformed responses remain incomplete.
 * Never combine incomplete or stale history pages to infer active membership. */
export async function readTrackingPickups(recent:PickupOrder[],readActive:(signal:AbortSignal)=>Promise<unknown>,options:TrackingOptions):Promise<TrackingResult>{
 const current=()=>options.current()&&!options.signal.aborted;
 const fallback:TrackingResult={orders:trackingPickups(recent).filter(row=>row.user_id===options.uid),complete:false};
 if(!current()||recent.some(row=>row.user_id!==options.uid))return {orders:[],complete:false};
 if(recent.length<RECENT_LIMIT)return {...fallback,complete:true};
 try{
  const response=await readActive(options.signal);
  if(!current())return {orders:[],complete:false};
  if(!response||typeof response!=='object')return fallback;
  const result=response as {success?:unknown;complete?:unknown;active_count?:unknown;orders?:unknown};
  if(result.success!==true||result.complete!==true||typeof result.active_count!=='number'||!Number.isSafeInteger(result.active_count)||
    result.active_count<0||result.active_count>ACTIVE_LIMIT||!Array.isArray(result.orders)||result.orders.length!==result.active_count)return fallback;
  const seen=new Set<string>();const verified:PickupTrackingOrder[]=[];
  for(const row of result.orders){
   if(!row||row.user_id!==options.uid||row.delivery_type!=='collection'||typeof row.id!=='string'||!row.id||seen.has(row.id)||
     typeof row.shop_id!=='string'||!row.shop_id||!ACTIVE_STATES.has(row.status)||typeof row.payment_status!=='string'||
     !Number.isSafeInteger(row.revision)||row.revision<0||typeof row.total_price!=='number'||!Number.isFinite(row.total_price)||row.total_price<0||
     typeof row.created_at!=='string'||!Number.isFinite(Date.parse(row.created_at))||!Array.isArray(row.items))return fallback;
   if(row.items.some((item:unknown)=>{const line=item as {name?:unknown;quantity?:unknown}|null;return !line||typeof line.name!=='string'||!line.name.trim()||typeof line.quantity!=='number'||!Number.isSafeInteger(line.quantity)||line.quantity<1;}))return fallback;
   seen.add(row.id);
   verified.push({id:row.id,shop_id:row.shop_id,user_id:row.user_id,delivery_type:row.delivery_type,status:row.status,payment_status:row.payment_status,
     revision:row.revision,total_price:row.total_price,created_at:row.created_at,items:row.items.map((item:PickupTrackingOrder['items'][number])=>({name:item.name,quantity:item.quantity}))});
  }
  return {orders:verified,complete:true};
 }catch{return current()?fallback:{orders:[],complete:false};}
}
