import {ArrowUpDown,TrendingUp,TrendingDown} from "lucide-react";

export type StorePriceSortValue="default"|"low-to-high"|"high-to-low";
const sorts=[{value:"default",label:"All",icon:null},{value:"low-to-high",label:"Low → High",icon:TrendingUp},{value:"high-to-low",label:"High → Low",icon:TrendingDown}] as const;

/** A compact visual pill, with a separate minimum 44px native button. */
export function StorePriceSort({value,onChange}:{value:StorePriceSortValue;onChange:(value:StorePriceSortValue)=>void}){
 return <div role="group" aria-label="Sort prices within categories" className="flex flex-wrap items-center justify-start gap-1 shrink-0">
  <span className="inline-flex items-center gap-1 px-1 text-xs font-semibold text-slate-600 dark:text-slate-300"><ArrowUpDown className="size-4" aria-hidden="true"/>Within categories:</span>
  {sorts.map(({value:option,label,icon:Icon})=><button key={option} type="button" aria-pressed={value===option}
   onClick={()=>onChange(option)} className="le-filter-chip le-compact-chip flex items-center gap-1 cursor-pointer whitespace-nowrap">
   {Icon&&<Icon className="size-3.5" aria-hidden="true"/>}<span>{label}</span>
  </button>)}
 </div>;
}
