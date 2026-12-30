import {memo} from "react";

/** A single decorative placeholder, not a guessed result or actionable shop. */
export const ShopCardSkeleton = memo(() => (
  <div className="overflow-hidden rounded-[28px] bg-slate-50 dark:bg-slate-900 motion-safe:animate-pulse">
    <div className="aspect-[16/10] sm:aspect-video bg-slate-200 dark:bg-slate-800"/>
    <div className="space-y-3 p-4 sm:p-5">
      <div className="h-4 w-2/3 rounded-md bg-slate-200 dark:bg-slate-800"/>
      <div className="h-3 w-1/2 rounded-md bg-slate-200 dark:bg-slate-800"/>
      <div className="h-3 w-1/3 rounded-md bg-slate-200 dark:bg-slate-800"/>
    </div>
  </div>
));

export const ShopFeedSkeleton = memo(({count=1}:{count?:number}) => (
  <div aria-hidden="true" className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4 w-full">
    {Array.from({length:count},(_,i)=><ShopCardSkeleton key={i}/>)}
  </div>
));
