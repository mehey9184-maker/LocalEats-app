type SearchStorage=Pick<Storage,"getItem"|"setItem"|"removeItem">;
const key=(owner:string)=>"localeats:recent-searches:v2:"+owner;
export function normalizedRecentSearchTerms(value:unknown):string[]{
 if(!Array.isArray(value))return [];
 const unique=new Set<string>(), result:string[]=[];
 for(const raw of value){
  if(typeof raw!=="string")continue;
  const text=raw.trim().slice(0,120), lower=text.toLowerCase();
  if(text&&!unique.has(lower)){unique.add(lower);result.push(text);}
  if(result.length===5)break;
 }
 return result;
}
export function readRecentSearchTerms(owner:string|undefined,storage:SearchStorage|null):string[]{
 if(!storage||!owner)return [];
 try{return normalizedRecentSearchTerms(JSON.parse(storage.getItem(key(owner))||"[]"));}catch{return [];}
}
export function writeRecentSearchTerms(owner:string|undefined,storage:SearchStorage|null,terms:string[]):void{
 if(!storage||!owner)return;
 try{if(terms.length)storage.setItem(key(owner),JSON.stringify(normalizedRecentSearchTerms(terms)));else storage.removeItem(key(owner));}catch{}
}
