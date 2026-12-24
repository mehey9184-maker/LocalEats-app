import {LoadingTrack} from "./AppSkeletonLoader";

/** No guessed rows, timing or account information while a lazy screen loads. */
export function ScreenSkeleton({label}: {label:string}) {
  return <div role="status" aria-busy="true" className="flex min-h-[184px] flex-col items-center justify-center gap-3 p-6 text-sm font-semibold text-slate-600 dark:text-slate-300">
    <span>{label}</span><LoadingTrack/>
  </div>;
}
