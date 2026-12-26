/** Customer-only device preference, separate from marketing and browser permission. */
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const deviceKey='localeats-customer-alert-device-v1';
const prefKey=(uid:string)=>'localeats-customer-alert-preference-v1:'+encodeURIComponent(uid);
export const customerAlertPreferenceKey=prefKey;
export function readCustomerAlertPreference(uid:string,store:Pick<Storage,'getItem'>|undefined=undefined):'disabled'|'enabled'|'unconfigured'|'unknown'{
 try{store=store??(typeof window==='undefined'?undefined:window.localStorage);if(!store||!uid)return 'unknown';const value=store.getItem(prefKey(uid));return value==='disabled'||value==='enabled'?value:'unconfigured';}catch{return 'unknown';}
}
export function saveCustomerAlertPreference(uid:string,value:'disabled'|'enabled',store:Pick<Storage,'getItem'|'setItem'>|undefined=undefined):boolean{
 try{store=store??(typeof window==='undefined'?undefined:window.localStorage);if(!store||!uid)return false;store.setItem(prefKey(uid),value);return store.getItem(prefKey(uid))===value;}catch{return false;}
}
export type CustomerAlertDevice={id:string;proof:string};
export function customerAlertDeviceId(store:Pick<Storage,'getItem'|'setItem'>|undefined=undefined):CustomerAlertDevice|null{
 try{store=store??(typeof window==='undefined'?undefined:window.localStorage);if(!store)return null;const old=JSON.parse(store.getItem(deviceKey)??'null');if(old&&UUID.test(old.id)&&UUID.test(old.proof))return {id:old.id,proof:old.proof};const device={id:crypto.randomUUID(),proof:crypto.randomUUID()};const encoded=JSON.stringify(device);store.setItem(deviceKey,encoded);return store.getItem(deviceKey)===encoded?device:null;}catch{return null;}
}
export type CustomerAlertState={revision:number;preference:'unconfigured'|'enabled'|'disabled';binding:string|null};
export function parseCustomerAlertState(value:unknown):CustomerAlertState|null{
 const result=value as {success?:unknown;alert?:Partial<CustomerAlertState>}|null;const a=result?.alert;
 if(result?.success!==true||!a||typeof a.revision!=='number'||!Number.isSafeInteger(a.revision)||a.revision<0||!['enabled','disabled','unconfigured'].includes(String(a.preference))||
  (a.binding!==null&&(typeof a.binding!=='string'||!UUID.test(a.binding)||a.preference!=='enabled')))return null;
 return {revision:a.revision,preference:a.preference!,binding:a.binding!};
}
const cacheName='localeats-customer-alert-binding-v1';
const markerPath='/__localeats-customer-alert-binding';
/** Keep only an opaque server-issued UUID, never account data or an FCM token. */
export async function writeCustomerPushBinding(binding:string|null,current:()=>boolean=()=>true):Promise<boolean>{
 if(typeof window==='undefined'||typeof caches==='undefined'||!current()||(binding!==null&&!UUID.test(binding)))return false;
 const write=async()=>{try{
  if(!current())return false;const cache=await caches.open(cacheName);const url=new URL(markerPath,window.location.origin);
  if(!current())return false;await cache.put(url,new Response(binding??'disabled'));
  if(!current()&&binding!==null){const existing=await cache.match(url);if(await existing?.text()===binding)await cache.put(url,new Response('disabled'));return false;}
  const confirmed=await cache.match(url);return await confirmed?.text()===(binding??'disabled');
 }catch{return false;}};
 // No enable without serialization across same-origin tabs. Disable still attempts a tombstone.
 if(navigator.locks)return navigator.locks.request('localeats-customer-alert-binding-v1',write).catch(()=>false);
 return binding===null?write():false;
}
export async function clearCustomerPushBinding():Promise<boolean>{
 const cleared=await writeCustomerPushBinding(null);
 try{const scope=new URL('/firebase-cloud-messaging-push-scope/',window.location.origin).href;const registration=await navigator.serviceWorker?.getRegistration(scope);
  if(registration?.scope===scope)for(const notice of await registration.getNotifications())if(notice.data?.type==='pickup_ready')notice.close();
 }catch{/* Revocation state is separate from the optional device UI cleanup. */}
 return cleared;
}
