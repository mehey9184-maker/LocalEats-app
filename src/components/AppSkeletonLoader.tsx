import {useEffect,useState} from "react";
import {Store} from "lucide-react";

export function LoadingTrack(){
  // Unknown completion time: never show a fabricated percentage.
  return <span className="le-loading-track" aria-hidden="true"><span/></span>;
}

/** Match the first paint without assuming authentication or catalog results. */
export function AppSkeletonLoader() {
  return (
    <div role="status" aria-live="polite" aria-busy="true" className="le-opening-shell">
      <img src="/pwa-icon-192.png" width="64" height="64" alt="LocalEats" />
      <div className="le-opening-copy">
        <p className="le-loading-title">Checking your account…</p>
        <p className="le-loading-detail">Getting LocalEats ready for you.</p>
      </div>
      <LoadingTrack/>
    </div>
  );
}

/** A real loading status inside Home, not a pretend shop or number of results. */
export function CatalogLoadingCard() {
  const [slow,setSlow]=useState(false);
  useEffect(()=>{const id=window.setTimeout(()=>setSlow(true),6000);return ()=>window.clearTimeout(id);},[]);
  return <div role="status" aria-busy="true" aria-live="polite" className="le-radius-card flex min-h-[184px] w-full max-w-md flex-col items-center justify-center gap-3 rounded-[20px] border border-slate-200/80 dark:border-slate-700 bg-white dark:bg-slate-900 px-5 py-6 text-center">
    <span className="grid size-10 place-items-center rounded-xl bg-orange-50 dark:bg-orange-950/40 text-orange-700 dark:text-orange-300"><Store className="size-5" aria-hidden="true"/></span>
    <div className="space-y-1">
      <p className="text-sm font-bold text-slate-900 dark:text-slate-100">Loading shops…</p>
      <p className="text-xs font-medium text-slate-600 dark:text-slate-300">{slow?"Still checking menus. You can use the other tabs.":"Browse menus as they appear."}</p>
    </div>
    <LoadingTrack/>
  </div>;
}
