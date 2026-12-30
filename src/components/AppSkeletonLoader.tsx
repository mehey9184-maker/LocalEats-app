import {useEffect,useState} from "react";
import {ShopFeedSkeleton} from "./ShopFeedSkeleton";

export function LoadingTrack(){
  // Unknown completion time: never show a fabricated percentage.
  return <span className="le-loading-track" aria-hidden="true"><span/></span>;
}

/** Match the first paint without assuming authentication or catalog results. */
export function AppSkeletonLoader() {
  return (
    <div role="status" aria-live="polite" aria-busy="true" className="le-opening-shell">
      <img src="/app-cover-v1-192.png" width="80" height="80" className="le-opening-icon" alt="LocalEats" />
      <div className="le-opening-copy">
        <p className="le-loading-title">Checking your account…</p>
        <p className="le-loading-detail">Getting your app ready.</p>
      </div>
      <LoadingTrack/>
    </div>
  );
}

/** A real loading status inside Home, not a pretend shop or number of results. */
export function CatalogLoadingCard() {
  const [slow,setSlow]=useState(false);
  useEffect(()=>{const id=window.setTimeout(()=>setSlow(true),6000);return ()=>window.clearTimeout(id);},[]);
  return <div role="status" aria-busy="true" aria-live="polite" className="w-full space-y-3">
    <div className="space-y-1">
      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">Loading shops…</p>
      <p className="text-xs text-slate-600 dark:text-slate-300">{slow?"Still checking menus. You can use the other tabs.":"Browse menus as they appear."}</p>
    </div>
    <ShopFeedSkeleton count={1}/>
  </div>;
}
