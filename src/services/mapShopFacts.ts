import type {Shop} from "../types";
type Point={lat:number;lng:number};
export function verifiedShopPoint(shop:Pick<Shop,"latitude"|"longitude">):Point|null{
 const lat=shop.latitude,lng=shop.longitude;
 return typeof lat==="number"&&Number.isFinite(lat)&&Math.abs(lat)<=90&&
  typeof lng==="number"&&Number.isFinite(lng)&&Math.abs(lng)<=180?{lat,lng}:null;
}
export function hasKnownMapHours(shop:Pick<Shop,"opening_time"|"closing_time">):boolean{
 const time=/^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/;
 return typeof shop.opening_time==="string"&&time.test(shop.opening_time)&&typeof shop.closing_time==="string"&&time.test(shop.closing_time);
}
export function mapShopStatus(shop:Pick<Shop,"opening_time"|"closing_time">,status:{isOpen:boolean;message:string}){
 if(!hasKnownMapHours(shop)&&status.message!=="Away / Not Accepting Orders")return {isOpen:false,message:"Hours unavailable"};
 return status;
}
