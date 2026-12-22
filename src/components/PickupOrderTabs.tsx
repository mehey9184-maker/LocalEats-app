import {Clock,History} from "lucide-react";
/** Same two destinations on both pickup screens. Switching views has no mutation. */
export function PickupOrderTabs({active,onTracking,onHistory}:{active:"tracking"|"history";onTracking:()=>void;onHistory:()=>void}){
 const base="flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-orange-600 motion-reduce:transition-none";
 return <nav aria-label="Pickup order views" className="mx-auto grid w-full max-w-2xl grid-cols-2 gap-1 rounded-2xl border border-slate-200 bg-slate-100 p-1 dark:border-slate-700 dark:bg-slate-950">
  <button type="button" aria-current={active==="tracking"?"page":undefined} onClick={onTracking} className={base+(active==="tracking"?" bg-white text-[#9a3412] shadow-sm dark:bg-slate-800 dark:text-orange-300":" text-slate-600 dark:text-slate-300")}><Clock className="size-4" aria-hidden="true"/>Tracking</button>
  <button type="button" aria-current={active==="history"?"page":undefined} onClick={onHistory} className={base+(active==="history"?" bg-white text-[#9a3412] shadow-sm dark:bg-slate-800 dark:text-orange-300":" text-slate-600 dark:text-slate-300")}><History className="size-4" aria-hidden="true"/>History</button>
 </nav>;
}
