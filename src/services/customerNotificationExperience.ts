import type {AppNotification,Shop} from '../types';
import {isWithinPickupArea,requireRealLocation} from './pickupMapping';
import {getShopStatus} from '../utils';

const WEEK=7*24*60*60*1000;
const preferenceKey=(uid:string)=>'localeats-shop-updates-v1:'+encodeURIComponent(uid);
const lastKey=(uid:string)=>'localeats-shop-update-last-v1:'+encodeURIComponent(uid);
type Store=Pick<Storage,'getItem'|'setItem'>;

export function readShopUpdatesPreference(uid:string|undefined,storage:Store):boolean {
 if(!uid)return false;
 try{return storage.getItem(preferenceKey(uid))==='true';}catch{return false;}
}
export function saveShopUpdatesPreference(uid:string|undefined,enabled:boolean,storage:Store):boolean {
 if(!uid)return false;
 try{storage.setItem(preferenceKey(uid),String(enabled));return storage.getItem(preferenceKey(uid))===String(enabled);}catch{return false;}
}
export function isShopUpdateTime(now:number):boolean{
 if(!Number.isFinite(now)||now<0||!Number.isFinite(new Date(now).getTime()))return false;
 const hour=Number(new Intl.DateTimeFormat('en-GB',{timeZone:'Africa/Johannesburg',hour:'2-digit',hourCycle:'h23'}).format(new Date(now)));
 return hour>=8&&hour<20;
}
/** Claim locally only when an account opted in, the time is sensible and a
 * week has elapsed. Caller holds an origin Web Lock across tabs. */
export function reserveShopUpdate(uid:string|undefined,storage:Store,now=Date.now()):boolean{
 if(!uid||!readShopUpdatesPreference(uid,storage)||!isShopUpdateTime(now))return false;
 try{
  const stored=storage.getItem(lastKey(uid));
  if(stored!==null){const last=Number(stored);if(!Number.isFinite(last)||last<0||now-last<WEEK)return false;}
  storage.setItem(lastKey(uid),String(now));
  return storage.getItem(lastKey(uid))===String(now);
 }catch{return false;}
}

type ShopObservation={open:boolean;itemIds:ReadonlySet<string>};
export type ShopUpdateBaseline={locationKey:string;shops:ReadonlyMap<string,ShopObservation>};
export type ShopUpdate={shop:Shop;kind:'new_shop'|'reopened'|'new_meal'};
/** Use only a complete, freshly verified location catalog. Never interpret
 * the initial directory, a changed location or a missing item as a promotion. */
export function compareShopUpdates(baseline:ShopUpdateBaseline|null,key:string,shops:Shop[],favorites:ReadonlySet<string>):
 {baseline:ShopUpdateBaseline;candidate?:ShopUpdate}{
 const previous=baseline?.locationKey===key?baseline.shops:undefined;
 const next=new Map(previous);
 let candidate:ShopUpdate|undefined;
 const priority={new_shop:1,new_meal:2,reopened:3};
 for(const shop of shops){
  if(!isWithinPickupArea(shop)||typeof shop.id!=='string'||!shop.id||shop.is_test||shop.is_test_store||shop.is_private)continue;
  const old=previous?.get(shop.id);
  const menu=(shop.menu??[]).filter(i=>i.is_available===true&&typeof i.id==='string'&&i.id&&typeof i.name==='string'&&i.name.trim()&&Number.isFinite(i.price)&&i.price>=0);
  const open=shop.is_active===true&&getShopStatus(shop).isOpen&&menu.length>0;
  const known=new Set(old?.itemIds);
  const newMeal=old&&menu.some(i=>!known.has(i.id));
  for(const item of menu)known.add(item.id);
  next.set(shop.id,{open,itemIds:known});
  if(!previous||!open)continue;
  const kind=!old?'new_shop':favorites.has(shop.id)&&!old.open?'reopened':favorites.has(shop.id)&&newMeal?'new_meal':undefined;
  if(kind&&(!candidate||priority[kind]>priority[candidate.kind]||
    (priority[kind]===priority[candidate.kind]&&shop.distance!<candidate.shop.distance!)))candidate={shop,kind};
 }
 return {baseline:{locationKey:key,shops:next},candidate};
}

export function consumePickupAlert(href:string):{requested:boolean;cleanPath:string}{
 const url=new URL(href);
 const values=url.searchParams.getAll('pickupAlert');
 const requested=values.length===1&&values[0]==='1';
 url.searchParams.delete('pickupAlert');
 return {requested,cleanPath:url.pathname+url.search+url.hash};
}
export function isCustomerPushOpenMessage(event:Pick<MessageEvent,'data'|'origin'|'source'>,origin:string):boolean{
 if(event.data?.type!=='localeats-pickup-open'||event.origin&&event.origin!==origin)return false;
 try{
  const source=(event.source as ServiceWorker|null)?.scriptURL;
  if(typeof source!=='string')return false;
  const url=new URL(source);
  return url.origin===origin&&url.pathname==='/firebase-messaging-sw.js';
 }catch{return false;}
}
let badgeQueue=Promise.resolve();
type BadgePort={setAppBadge?:(count:number)=>Promise<void>;clearAppBadge?:()=>Promise<void>};
export function syncCustomerAppBadge(count:number,port:BadgePort=typeof navigator==='undefined'?{}:navigator):void{
 const safe=Number.isSafeInteger(count)&&count>0?Math.min(99,count):0;
 badgeQueue=badgeQueue.catch(()=>{}).then(async()=>{
  if(safe&&port.setAppBadge)await port.setAppBadge(safe);
  else if(!safe){if(port.clearAppBadge)await port.clearAppBadge();else if(port.setAppBadge)await port.setAppBadge(0);}
 }).catch(()=>{});
}

export function pickupDirectionsUrl(shop:Pick<Shop,'latitude'|'longitude'>|undefined):string|undefined{
 if(!shop||typeof shop.latitude!=='number'||typeof shop.longitude!=='number')return undefined;
 try{
  const {lat,lng}=requireRealLocation({lat:shop.latitude,lng:shop.longitude});
  return 'https://www.google.com/maps/dir/?'+new URLSearchParams({api:'1',destination:lat+','+lng});
 }catch{return undefined;}
}
async function orderTag(id:string|undefined):Promise<string|undefined>{
 if(!id||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)||!globalThis.crypto?.subtle)return undefined;
 const digest=await globalThis.crypto.subtle.digest('SHA-256',new TextEncoder().encode(id.toLowerCase()));
 return 'localeats-pickup-order-'+Array.from(new Uint8Array(digest)).map(b=>b.toString(16).padStart(2,'0')).join('').slice(0,32);
}
/** Closing a device notification changes neither order nor payment state.
 * Close only the verified inbox events the current account actually read. */
export async function closeReadPickupNotifications(events:AppNotification[],current:()=>boolean){
 if(!events.length||!current()||typeof navigator==='undefined'||!navigator.serviceWorker)return;
 try{
  const scope=new URL('/firebase-cloud-messaging-push-scope/',window.location.origin).href;
  const registration=await navigator.serviceWorker.getRegistration(scope);
  if(!registration||registration.scope!==scope||!current())return;
  const tags=new Set<string>();
  for(const event of events)if(event.type==='order'&&event.id&&event.orderId&&event.data?.pickupStage!=='accepted'){
   tags.add('localeats-pickup-'+event.id.slice(0,80));
   const tag=await orderTag(event.orderId);if(tag)tags.add(tag);
  }
  if(!tags.size||!current())return;
  const shown=await registration.getNotifications();
  if(current())for(const n of shown)if(n.data?.type==='pickup_ready'&&tags.has(n.tag))n.close();
 }catch{/* optional device API; durable inbox remains authoritative */}
}
