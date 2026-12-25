export function readMenuCategoryOrder(storage:Pick<Storage,"getItem">|null,shopId:string):string[]{
 try{const raw=JSON.parse(storage?.getItem(`localeats_category_order_${shopId}`)??"[]");return Array.isArray(raw)?[...new Set<string>(raw.filter((v:unknown):v is string=>typeof v==="string"&&!!v.trim()&&v.length<=200))]:[];}catch{return [];}
}
export function storeDirectionsUrl(shop:{latitude?:number;longitude?:number;lat?:number;lng?:number;address?:string}):string|null{
 const lat=shop.latitude??shop.lat,lng=shop.longitude??shop.lng;
 if(typeof lat!=="number"||typeof lng!=="number"||!Number.isFinite(lat)||!Number.isFinite(lng)||Math.abs(lat)>90||Math.abs(lng)>180)return null;
 return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(lat+","+lng)}`;
}
export async function copyStoreAddress(address:string,clipboard:Pick<Clipboard,"writeText">|undefined):Promise<boolean>{
 if(!address.trim()||!clipboard)return false;
 try{await clipboard.writeText(address);return true;}catch{return false;}
}
