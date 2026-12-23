// Neutral placeholder shown while a screen's code loads. It never guesses
// orders, notifications or account details.
export function ScreenSkeleton({ label }: { label: string }) {
  return (
    <div role="status" aria-busy="true" className="mx-auto w-full max-w-lg p-4 space-y-3">
      <span className="sr-only">{label}</span>
      <div aria-hidden="true" className="space-y-3 animate-pulse motion-reduce:animate-none">
        <div className="h-8 w-40 rounded-lg bg-slate-200 dark:bg-slate-800" />
        {[0, 1, 2].map((row) => (
          <div key={row} className="flex items-center gap-3 rounded-[20px] border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
            <div className="size-12 shrink-0 rounded-xl bg-slate-200 dark:bg-slate-800" />
            <div className="flex-1 space-y-2">
              <div className="h-4 w-2/3 rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-3 w-1/2 rounded bg-slate-100 dark:bg-slate-800/70" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
