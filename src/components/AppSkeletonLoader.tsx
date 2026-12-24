/** Match the first-paint brand state, without assuming authentication or catalog results. */
export function AppSkeletonLoader() {
  return (
    <div role="status" aria-live="polite" aria-busy="true" className="le-opening-shell">
      <img src="/pwa-icon-192.png" width="64" height="64" alt="LocalEats" />
      <span className="le-opening-spinner" aria-hidden="true"/>
      <p className="startup-message">Checking your account…</p>
    </div>
  );
}

/** A single neutral loading surface in the real catalog grid. No fictitious cards or badges. */
export function CatalogLoadingCard() {
  return <div role="status" aria-busy="true" className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4">
    <div className="le-radius-card rounded-[28px] overflow-hidden border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900">
      <div className="aspect-[16/10] sm:aspect-video bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
        <span className="le-opening-spinner" aria-hidden="true"/>
      </div>
      <p className="p-4 text-sm font-semibold text-slate-600 dark:text-slate-300">Loading shops…</p>
    </div>
  </div>;
}
