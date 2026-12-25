import type { UserProfile } from "../types";

const emptyProfile=():UserProfile=>({fullName:"",email:"",phone:"",city:"",address:"",country:"South Africa",role:"user"});
/** A server field that is present but cleared must not fall back to cached data.
 * Only absent fields may preserve the matching account's verified local values.
 */
export function mergeHostedProfile(previous:UserProfile,uid:string,data:Record<string,unknown>):UserProfile{
 const base=previous.id===uid?previous:emptyProfile();
 const text=(fallback:string,keys:string[])=>{
  for(const key of keys)if(Object.hasOwn(data,key))return typeof data[key]==="string"?data[key] as string:"";
  return fallback;
 };
 const number=(fallback:number|undefined,keys:string[])=>{
  for(const key of keys)if(Object.hasOwn(data,key))return typeof data[key]==="number"&&Number.isFinite(data[key])?data[key] as number:undefined;
  return fallback;
 };
 return {
  ...base,id:uid,
  fullName:text(base.fullName,["fullName","full_name","name"]),
  email:text(base.email,["email"]),
  phone:text(base.phone,["phone"]),
  city:text(base.city,["city"]),
  address:text(base.address,["address","default_address"]),
  country:text(base.country,["country"]),
  // Server/transport authorization is independent of the display model.
  role:base.role,
  photoURL:text(base.photoURL??"",["photo_url","avatar_url","photoURL"]),
  latitude:number(base.latitude,["latitude","current_latitude"]),
  longitude:number(base.longitude,["longitude","current_longitude"]),
 };
}
