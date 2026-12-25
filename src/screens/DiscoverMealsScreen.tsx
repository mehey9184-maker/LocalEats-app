import {useDeferredValue,useMemo,useState,useRef,useLayoutEffect} from "react";
import {ArrowLeft,ArrowRight,ChevronLeft,ChevronRight,Compass,MapPin,QrCode,Search,UtensilsCrossed,X} from "lucide-react";
import type {Shop} from "../types";
import {discoverMeals} from "../services/customerDiscovery";
import {isOutsidePickupArea,isWithinPickupArea} from "../services/pickupMapping";
import {getShopStatus} from "../utils";
import {ScreenSkeleton} from "../components/ScreenSkeleton";
import {BlurUpImage} from "../components/BlurUpImage";

const PAGE_SIZE=12;
interface Props {shops:Shop[];onHome:()=>void;onExplore:()=>void;onSelectShop:(id:string)=>void;onScanFlyer?:()=>void;isOnline:boolean;loadingShops:boolean;orderingEnabled?:boolean;fetchError?:string|null;onRetry?:()=>void}
export function DiscoverMealsScreen({shops,onHome,onExplore,onSelectShop,onScanFlyer,isOnline,loadingShops,orderingEnabled=true,fetchError,onRetry}:Props){
 const [query,setQuery]=useState(""),[category,setCategory]=useState("All"),[budget,setBudget]=useState(false),[page,setPage]=useState(0);
 const deferredQuery=useDeferredValue(query);
 const all=useMemo(()=>discoverMeals(shops,"","All"),[shops]);
 const categories=useMemo(()=>["All",...new Set(all.map(({item})=>item.category?.trim()||"Other"))],[all]);
 const selected=categories.includes(category)?category:"All";
 const found=useMemo(()=>discoverMeals(shops,deferredQuery,selected).filter(({item})=>!budget||item.price<30),[shops,deferredQuery,selected,budget]);
 const maxPage=Math.max(0,Math.ceil(found.length/PAGE_SIZE)-1),visiblePage=Math.min(page,maxPage);
 const visibleMeals=found.slice(visiblePage*PAGE_SIZE,(visiblePage+1)*PAGE_SIZE);
 const resultsHeadingRef=useRef<HTMLHeadingElement>(null);
 const paginationPending=useRef(false);
 const changePage=(next:number)=>{paginationPending.current=true;setPage(next);};
 useLayoutEffect(()=>{
  if(!paginationPending.current)return;
  paginationPending.current=false;
  const heading=resultsHeadingRef.current;
  heading?.focus({preventScroll:true});
  heading?.scrollIntoView({block:"start",behavior:"instant"});
 },[visiblePage]);
 const singleMeal=visibleMeals.length===1;
 const statusByShop=new Map([...new Set(visibleMeals.map(({shop})=>shop))].map(shop=>[shop.id,getShopStatus(shop)]));
 const sectionClass="mx-auto max-w-5xl px-4 sm:px-6";
 return <div className="min-h-[100dvh] bg-[#f6f6f9] text-slate-900 dark:bg-slate-950 dark:text-white pb-40">
  <header className="sticky top-0 z-30 border-b border-slate-200 bg-[#f6f6f9]/95 dark:border-slate-800 dark:bg-slate-950/95 backdrop-blur-md">
   <div className={`${sectionClass} flex items-center gap-2 py-3`}>
    <button type="button" aria-label="Back to Home" onClick={onHome} className="grid size-11 shrink-0 place-items-center rounded-xl text-orange-700 dark:text-orange-300 focus-visible:outline-2 focus-visible:outline-orange-600"><ArrowLeft className="size-5"/></button>
    <h1 className="le-customer-page-title flex-1">Discover</h1>
    {onScanFlyer&&<button type="button" onClick={onScanFlyer} className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl border border-orange-200 bg-white px-3 text-sm font-semibold text-orange-700 dark:border-orange-900 dark:bg-slate-900 dark:text-orange-300 motion-safe:active:scale-[0.98]"><QrCode className="size-5" aria-hidden="true"/>Scan menu</button>}
   </div>
  </header>
  <main className={`${sectionClass} space-y-3 py-3 sm:py-4`}>
   <section aria-label="Discover introduction" className="space-y-1 px-1 py-2">
    <div className="flex items-center gap-2 text-xs font-semibold text-orange-700 dark:text-orange-300"><Compass className="size-4" aria-hidden="true"/>Local flavor</div>
    <h2 className="font-display mt-1 text-[23px] sm:text-[26px] font-bold leading-tight tracking-tight">Find your next meal</h2>
    {!orderingEnabled&&<p role="status" className="text-sm text-slate-600 dark:text-slate-300">Ordering paused. Explore menus anytime.</p>}

   </section>
   <div className="relative"><label className="block"><Search aria-hidden="true" className="absolute left-4 top-3.5 size-5 text-slate-500"/><span className="sr-only">Search meals</span><input value={query} onChange={e=>{setQuery(e.target.value);setPage(0);}} placeholder="Search meals or shops" className="le-search-field min-h-12 w-full rounded-2xl border border-slate-200 bg-white pl-12 pr-12 text-sm focus:outline-2 focus:outline-orange-600 dark:border-slate-700 dark:bg-slate-900"/></label>
   {query&&<button type="button" aria-label="Clear search" onClick={()=>{setQuery("");setPage(0)}} className="le-search-clear absolute right-0.5 top-0.5 grid size-11 place-items-center rounded-xl text-slate-600 dark:text-slate-300"><X className="size-4" aria-hidden="true"/></button>}</div>
   {all.length>0&&<div aria-label="Meal filters" className="flex flex-wrap gap-2">
     {categories.map(value=><button type="button" key={value} aria-pressed={selected===value} onClick={()=>{setCategory(value);setPage(0);}} className={`le-filter-chip le-compact-chip min-h-11 max-w-full [overflow-wrap:anywhere] rounded-full border px-4 text-sm font-semibold motion-safe:transition-colors ${selected===value?"border-orange-300 bg-orange-100 text-orange-800 dark:border-orange-900 dark:bg-orange-950 dark:text-orange-200":"border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"}`}>{value}</button>)}
     <button type="button" aria-pressed={budget} onClick={()=>{setBudget(v=>!v);setPage(0)}} className={`le-filter-chip le-compact-chip min-h-11 rounded-full border px-4 text-sm font-semibold ${budget?"border-orange-300 bg-orange-100 text-orange-800 dark:bg-orange-950 dark:text-orange-200":"border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"}`}>Under R30</button>
   </div>}
   <section aria-label="Meals from local kitchens" className="space-y-3">
    <div className="flex items-baseline justify-between gap-2"><h3 ref={resultsHeadingRef} tabIndex={-1} className="scroll-mt-24 font-display text-lg font-bold focus-visible:outline-2 focus-visible:outline-orange-600">Meals</h3><span aria-live="polite" className="shrink-0 text-xs font-medium text-slate-700 dark:text-slate-200">{loadingShops&&!all.length?"Loading…":`${found.length} ${found.length===1?"meal":"meals"}`}</span></div>
    {isOnline&&fetchError&&<div role="status" className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-200"><p>{all.length?"Some menus are unavailable.":"Menus could not load."}</p>{onRetry&&<button type="button" disabled={loadingShops} onClick={onRetry} className="min-h-11 font-semibold">Retry menus</button>}</div>}
    {!isOnline&&<p role="status" className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-200">Offline. Reconnect for current prices.</p>}
    {loadingShops&&!all.length?<ScreenSkeleton label="Loading meals…" />:found.length===0&&!fetchError&&isOnline?<div className="px-4 py-8 text-center"><UtensilsCrossed className="mx-auto mb-3 size-8 text-orange-600"/><p className="font-bold">{all.length?"No matching meals":"No meals yet"}</p><p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{all.length?"Try another search or filter.":"Try Home or check back later."}</p>{all.length>0&&<button type="button" onClick={()=>{setQuery("");setCategory("All");setBudget(false);setPage(0);}} className="mt-3 min-h-11 text-sm font-semibold text-orange-700 dark:text-orange-300">Clear filters</button>}</div>:
     <div className={singleMeal?"grid grid-cols-1 gap-3 max-w-sm":"grid grid-cols-1 gap-3 min-[370px]:grid-cols-2 sm:grid-cols-3 lg:grid-cols-4"}>{visibleMeals.map(({shop,item})=>{
      const status=statusByShop.get(shop.id),outside=isOutsidePickupArea(shop),within=isWithinPickupArea(shop);
      const hoursKnown=!!shop.opening_time&&!!shop.closing_time;
      const text=outside?"Outside 4 km · Browse only":!within?"Location needed · Browse only":!orderingEnabled?"Ordering paused · Browse only":status?.message==="Away / Not Accepting Orders"?"Pickup unavailable · Browse only":status?.isOpen&&hoursKnown?"Open now":!hoursKnown?"Hours unavailable":"Closed now · Browse only";
      return <article key={shop.id+":"+item.id} className="le-product-card flex flex-col border border-slate-200 bg-white shadow-[0_2px_5px_rgba(15,23,42,0.06),0_8px_18px_rgba(15,23,42,0.035)] dark:border-slate-800 dark:bg-slate-900">
       <BlurUpImage src={item.image} alt={item.name} imageWidth={singleMeal?600:320} className="le-product-bleed aspect-[16/10] sm:aspect-[4/3] w-full [&>img]:object-[center_35%]"/>
       <div className="le-product-body flex flex-1 flex-col gap-3">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-2 gap-y-1"><h4 className="min-w-0 font-display text-[15px] font-bold leading-snug [overflow-wrap:anywhere]">{item.name}</h4><p className="min-w-0 max-w-[5.5rem] text-right [overflow-wrap:anywhere] text-[15px] font-bold tabular-nums text-slate-900 dark:text-white">R {item.price.toFixed(2)}</p></div>
        <p className="text-sm font-medium text-slate-700 dark:text-slate-200 [overflow-wrap:anywhere]">{shop.name}</p>
        <p className={`mt-auto inline-flex items-center gap-1.5 text-xs font-semibold leading-snug ${orderingEnabled&&within&&status?.isOpen&&hoursKnown?"text-emerald-800 dark:text-emerald-200":"text-slate-600 dark:text-slate-300"}`}><span aria-hidden="true" className={`size-1.5 shrink-0 rounded-full ${orderingEnabled&&within&&status?.isOpen&&hoursKnown?"bg-emerald-600":"bg-slate-400"}`}/>{text}</p>
        <button type="button" onClick={()=>onSelectShop(shop.id)} className="le-product-action flex min-h-11 w-full min-w-0 items-center justify-between gap-1 border border-orange-100 bg-orange-50 px-3 text-sm font-semibold text-orange-800 dark:border-orange-900 dark:bg-orange-950 dark:text-orange-200 motion-safe:active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-orange-600" aria-label={`View menu at ${shop.name} for ${item.name}`}>View menu<ArrowRight className="size-4 shrink-0" aria-hidden="true"/></button>
       </div>
      </article>
     })}</div>}
    {maxPage>0&&<nav aria-label="Meal results pages" className="flex items-center justify-between gap-2 border-t border-slate-200 py-2 dark:border-slate-700"><button type="button" disabled={visiblePage===0} onClick={()=>changePage(visiblePage-1)} className="flex min-h-11 items-center gap-1 px-3 text-sm font-semibold disabled:opacity-40"><ChevronLeft aria-hidden="true" className="size-4"/>Previous</button><span aria-live="polite" className="text-xs text-slate-600 dark:text-slate-300">{visiblePage*PAGE_SIZE+1}–{Math.min(found.length,(visiblePage+1)*PAGE_SIZE)} of {found.length}</span><button type="button" disabled={visiblePage===maxPage} onClick={()=>changePage(visiblePage+1)} className="flex min-h-11 items-center gap-1 px-3 text-sm font-semibold text-orange-700 disabled:opacity-40 dark:text-orange-300">Next<ChevronRight aria-hidden="true" className="size-4"/></button></nav>}
   </section>
   <button type="button" onClick={onExplore} className="flex min-h-12 w-full items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white px-4 text-sm font-semibold dark:border-slate-700 dark:bg-slate-900"><span className="flex items-center gap-2"><MapPin className="size-5 text-orange-600"/>Explore map</span><ArrowRight aria-hidden="true" className="size-4"/></button>
  </main>
 </div>
}
