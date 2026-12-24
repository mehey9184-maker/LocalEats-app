/** No guessed rows or account information while a lazy screen loads. */
export function ScreenSkeleton({label}: {label:string}) {
  return <div role="status" aria-busy="true" className="flex min-h-[180px] flex-col items-center justify-center gap-3 p-6 text-sm font-semibold text-slate-600 dark:text-slate-300">
    <span className="le-opening-spinner" aria-hidden="true"/><span>{label}</span>
  </div>;
}
