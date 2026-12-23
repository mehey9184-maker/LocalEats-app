import {useMemo,useState} from "react";
import {ArrowLeft,ArrowRight,Compass,MapPin,QrCode,Search,UtensilsCrossed} from "lucide-react";
import type {Shop} from "../types";
import {discoverMeals} from "../services/customerDiscovery";
import {isOutsidePickupArea,isWithinPickupArea} from "../services/pickupMapping";
import {getShopStatus} from "../utils";
import {BlurUpImage} from "../components/BlurUpImage";

const PAGE_SIZE=12;
interface Props {shops:Shop[];onHome:()=>void;onExplore:()=>void;onSelectShop:(id:string)=>void;onScanFlyer?:()=>void;isOnline:boolean;loadingShops:boolean}
export function DiscoverMealsScreen({shops,onHome,onExplore,onSelectShop,onScanFlyer,isOnline,loadingShops}:Props){
 const [query,setQuery]=useState(""),[category,setCategory]=useState("All"),[limit,setLimit]=useState(PAGE_SIZE);
 const all=useMemo(()=>discoverMeals(shops,"","All"),[shops]);
 const categories=useMemo(()=>["All",...new Set(all.map(({item})=>item.category?.trim()||"Other"))],[all]);
 const selected=categories.includes(category)?category:"All";
 const found=useMemo(()=>discoverMeals(shops,query,selected),[shops,query,selected]);
 return <div className="min-h-[100dvh] bg-[#f6f6f9] text-slate-900 dark:bg-slate-950 dark:text-white pb-40">
  <header className="sticky top-0 z-30 border-b border-slate-200 bg-[#f6f6f9]/95 dark:border-slate-800 dark:bg-slate-950/95">
   <div className="mx-auto flex max-w-5xl items-center gap-2 px-4 py-3">
    <button type="button" aria-label="Back to Home" onClick={onHome} className="grid size-11 place-items-center rounded-xl text-orange-700 dark:text-orange-300"><ArrowLeft className="size-5"/></button>
    <h1 className="flex-1 text-xl font-bold">Discover</h1>
    {onScanFlyer&&<button type="button" onClick={onScanFlyer} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-orange-200 px-3 text-sm font-semibold text-orange-700 dark:text-orange-300"><QrCode className="size-5" aria-hidden="true"/>Scan menu</button>}
   </div>
  </header>
  <main className="mx-auto max-w-5xl space-y-5 px-4 py-6 sm:px-6">
   <section className="space-y-2">
    <div className="flex items-center gap-2 text-sm font-semibold text-orange-700 dark:text-orange-300"><Compass className="size-4" aria-hidden="true"/>Local flavor</div>
    <h2 className="font-display text-2xl font-bold tracking-tight">Find something delicious</h2>
    <p className="text-sm text-slate-600 dark:text-slate-300">Explore real meals from local kitchens. Open a menu when something catches your eye.</p>
   </section>
   <label className="relative block"><Search aria-hidden="true" className="absolute left-3 top-3.5 size-5 text-slate-500"/><span className="sr-only">Search meals</span><input value={query} onChange={e=>{setQuery(e.target.value);setLimit(PAGE_SIZE);}} placeholder="Search meals or kitchens" className="min-h-12 w-full rounded-2xl border border-slate-200 bg-white pl-11 pr-4 text-sm focus:outline-2 focus:outline-orange-600 dark:border-slate-700 dark:bg-slate-900"/></label>
   {categories.length>1&&<div aria-label="Meal categories" className="flex flex-wrap gap-2">{categories.map(value=><button type="button" key={value} aria-pressed={selected===value} onClick={()=>{setCategory(value);setLimit(PAGE_SIZE);}} className={`min-h-11 rounded-full border px-4 text-sm font-semibold ${selected===value?"border-orange-300 bg-orange-100 text-orange-800 dark:border-orange-900 dark:bg-orange-950 dark:text-orange-200":"border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"}`}>{value}</button>)}</div>}
   <section aria-label="Meals from local kitchens" className="space-y-3">
    <div className="flex items-center justify-between gap-2"><h3 className="font-display text-lg font-bold">Meals from local kitchens</h3><span className="shrink-0 text-xs text-slate-600 dark:text-slate-300">{found.length} {found.length===1?"meal":"meals"}</span></div>
    {!isOnline&&<p role="status" className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-200">You are offline. Menus and prices must be confirmed when you reconnect.</p>}
    {loadingShops&&!all.length?<p role="status" className="rounded-xl bg-white p-5 text-sm dark:bg-slate-900">Loading local meals…</p>:found.length===0?<div className="rounded-2xl border border-slate-200 bg-white p-6 text-center dark:border-slate-700 dark:bg-slate-900"><UtensilsCrossed className="mx-auto mb-3 size-8 text-orange-600"/><p className="font-bold">{all.length?"No matching meals":"No meals to explore yet"}</p><p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{all.length?"Try another search or category.":"Browse shops on Home or check back later."}</p>{all.length>0&&<button type="button" onClick={()=>{setQuery("");setCategory("All");setLimit(PAGE_SIZE);}} className="mt-3 min-h-11 text-sm font-semibold text-orange-700 dark:text-orange-300">Clear filters</button>}</div>:
     <div className="grid grid-cols-1 gap-3 min-[370px]:grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">{found.slice(0,limit).map(({shop,item})=>{
      const status=getShopStatus(shop),outside=isOutsidePickupArea(shop),within=isWithinPickupArea(shop);
      return <article key={shop.id+":"+item.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
       <BlurUpImage src={item.image} alt={item.name} imageWidth={320} className="aspect-[4/3] w-full"/>
       <div className="space-y-2 p-3"><h4 className="font-display text-base font-bold leading-snug break-words">{item.name}</h4><p className="text-xs text-slate-600 dark:text-slate-300 break-words">{shop.name}</p><p className="font-bold tabular-nums">R {item.price.toFixed(2)}</p>
       <p className="text-xs leading-snug text-slate-600 dark:text-slate-300">{outside?"Outside 4 km · Browse only":!within?"Location needed · Browse only":!status.isOpen?"Closed now · Browse only":"Open now"}</p>
       <button type="button" onClick={()=>onSelectShop(shop.id)} className="flex min-h-11 w-full items-center justify-between gap-1 rounded-xl bg-orange-50 px-3 text-sm font-semibold text-orange-800 dark:bg-orange-950 dark:text-orange-200" aria-label={`View menu at ${shop.name} for ${item.name}`}>View menu<ArrowRight className="size-4 shrink-0" aria-hidden="true"/></button></div>
      </article>
     })}</div>}
    {found.length>limit&&<button type="button" onClick={()=>setLimit(n=>n+PAGE_SIZE)} className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold dark:border-slate-700 dark:bg-slate-900">Show more meals</button>}
   </section>
   <button type="button" onClick={onExplore} className="flex min-h-12 w-full items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white px-4 text-sm font-semibold dark:border-slate-700 dark:bg-slate-900"><span className="flex items-center gap-2"><MapPin className="size-5 text-orange-600"/>Find kitchens on the map</span><ArrowRight aria-hidden="true" className="size-4"/></button>
  </main>
 </div>
}
