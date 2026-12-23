import type { Shop, MenuItem } from "../types";
import { qrShopId } from "./customerEntry";

export type DiscoverMeal = {shop: Shop; item: MenuItem};
export function discoverMeals(shops: Shop[], query: string, category: string): DiscoverMeal[] {
  const terms=query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  const results: DiscoverMeal[]=[];
  for(const shop of shops) for(const item of shop.menu??[]){
    if(item.is_available===false||!item.name?.trim()||!Number.isFinite(item.price)||item.price<0)continue;
    if(category!=="All"&&(item.category?.trim()||"Other")!==category)continue;
    const text=[item.name,item.description,item.category,shop.name,shop.category].filter(Boolean).join(" ").toLocaleLowerCase();
    if(terms.every(term=>text.includes(term)))results.push({shop,item});
  }
  return results;
}
export function resolveMenuFlyer(text:string,shops:Pick<Shop,"id">[]):string|null{
  const candidate=text.trim();
  if(!candidate||candidate.length>1000)return null;
  let id=candidate;
  try{
    const url=new URL(candidate);
    if(url.protocol!=="https:"||!["www.localeatssa.co.za","localeatssa.co.za"].includes(url.hostname)||url.username||url.password||url.port)return null;
    id=qrShopId(url.search)??"";
  }catch{/* Plain shop ID from a printed flyer. */}
  return shops.some(s=>s.id===id)?id:null;
}
