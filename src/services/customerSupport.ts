import {pickupApiOrigin} from "../pickup/client";
import {validateSupportDraft,type SupportDraft} from "./supportDraft";
type StorageLike=Pick<Storage,"getItem"|"setItem"|"removeItem">;
const keyPattern=/^\d{4}-\d{2}-\d{2}:[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const receiptPattern=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
export const supportTicketsEnabled=()=>import.meta.env?.VITE_SUPPORT_TICKETS_ENABLED==="true";
const today=()=>new Date().toISOString().slice(0,10);
export function supportKeyExpired(key:string,nowDay=today()){
 const day=Date.parse(key.slice(0,10)+"T00:00:00Z"),now=Date.parse(nowDay+"T00:00:00Z");
 return !keyPattern.test(key)||!Number.isFinite(day)||!Number.isFinite(now)||day>now||day<now-30*86400000;
}
/** Only an opaque request capability survives reload; no address, email,
 * message, auth token or profile data ever enters this recovery journal. */
export function createSupportJournal(scope:string,storage:()=>StorageLike=()=>window.localStorage,day=today,random=()=>crypto.randomUUID()){
 const name="localeats:support-request:v1:"+encodeURIComponent(scope);
 function read(){
  try{const saved=storage().getItem(name);if(saved!==null&&!keyPattern.test(saved))throw Error();return saved;}
  catch{throw Error("SUPPORT_STORAGE_UNAVAILABLE");}
 }
 async function reserve(){
  const run=()=>{
   const old=read();
   if(old){if(supportKeyExpired(old,day()))throw Error("SUPPORT_REQUEST_EXPIRED");return old;}
   const key=day()+":"+random();
   if(!keyPattern.test(key))throw Error("SUPPORT_STORAGE_UNAVAILABLE");
   try{storage().setItem(name,key);if(storage().getItem(name)!==key)throw Error();}
   catch{throw Error("SUPPORT_STORAGE_UNAVAILABLE");}
   return key;
  };
  // New browser installations use origin Web Locks to avoid a two-tab race.
  if(typeof navigator!=="undefined"&&navigator.locks?.request)return navigator.locks.request(name,run);
  return run();
 }
 function clear(expected:string){
  const current=read();
  if(current!==null&&current!==expected)throw Error("SUPPORT_STORAGE_UNAVAILABLE");
  if(current===expected)try{storage().removeItem(name);if(storage().getItem(name)!==null)throw Error();}
  catch{throw Error("SUPPORT_STORAGE_UNAVAILABLE");}
 }
 return {read,reserve,clear};
}
export type SupportReceipt={status:"received";receipt:string;received_at:string};
export type SupportLookup=SupportReceipt|{status:"missing"};
export function createSupportTransport(apiBase:string,transport:typeof fetch=fetch,production=false,deadlineMs=12000){
 async function request(path:string,body:Record<string,unknown>):Promise<SupportLookup>{
  const controller=new AbortController();
  let timer:ReturnType<typeof setTimeout>|undefined;
  async function work():Promise<SupportLookup>{
   const response=await transport(pickupApiOrigin(apiBase,production)+"/api/v1/support-tickets"+path,{
    method:"POST",cache:"no-store",headers:{"Content-Type":"application/json","Accept":"application/json"},body:JSON.stringify(body),signal:controller.signal,
   });
   if(!response.headers.get("content-type")?.toLowerCase().includes("application/json"))throw Error("SUPPORT_UNCONFIRMED");
   const raw=await response.json();
   if(!response.ok||raw?.success!==true){
    if(response.status===409&&raw?.code==="SUPPORT_REQUEST_CONFLICT")throw Error("SUPPORT_REQUEST_CONFLICT");
    if(response.status===503&&raw?.code==="SUPPORT_DISABLED")throw Error("SUPPORT_DISABLED");
    throw Error("SUPPORT_UNCONFIRMED");
   }
   if(path==="/receipt"&&raw.status==="missing")return {status:"missing"};
   if(raw.status!=="received"||typeof raw.receipt!=="string"||!receiptPattern.test(raw.receipt)||typeof raw.received_at!=="string"||!Number.isFinite(Date.parse(raw.received_at)))
    throw Error("SUPPORT_UNCONFIRMED");
   return {status:"received",receipt:raw.receipt,received_at:raw.received_at};
  }
  try{
   return await Promise.race([work(),new Promise<never>((_,reject)=>{
    timer=setTimeout(()=>{reject(Error("SUPPORT_UNCONFIRMED"));controller.abort();},deadlineMs);
   })]);
  }finally{if(timer!==undefined)clearTimeout(timer);}
 }
 return {
  async submit(key:string,draft:SupportDraft):Promise<SupportReceipt>{
   if(!keyPattern.test(key)||supportKeyExpired(key)||Object.keys(validateSupportDraft(draft)).length)throw Error("INVALID_SUPPORT_REQUEST");
   const result=await request("",{request_key:key,email:draft.email.trim(),subject:draft.subject.trim(),message:draft.message.trim()});
   if(result.status!=="received")throw Error("SUPPORT_UNCONFIRMED");
   return result;
  },
  lookup(key:string):Promise<SupportLookup>{
   if(!keyPattern.test(key)||supportKeyExpired(key))return Promise.reject(Error("SUPPORT_REQUEST_EXPIRED"));
   return request("/receipt",{request_key:key});
  },
 };
}
export function createCustomerSupport(scope:string){
 return {enabled:supportTicketsEnabled(),journal:createSupportJournal(scope),transport:createSupportTransport(import.meta.env.VITE_LOCALEATS_API_URL||"",fetch,import.meta.env.PROD)};
}
export type CustomerSupport=ReturnType<typeof createCustomerSupport>;
