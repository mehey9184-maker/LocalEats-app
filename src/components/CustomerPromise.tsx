import { ChevronRight, Clock3, HeartHandshake, ShieldCheck, Compass } from "lucide-react";

export const CUSTOMER_PROMISE_TAGLINE = "Good food. Closer to home.";
export const CUSTOMER_PROMISE_MISSION = "LocalEats exists to make local food easier to find and help independent businesses grow.";
const promises = [
  { Icon: Clock3, title: "Your time matters.", detail: "Clear prices and useful updates; simple pickup when ordering is available." },
  { Icon: Compass, title: "Your choice matters.", detail: "Discover local businesses without unnecessary distractions." },
  { Icon: ShieldCheck, title: "Your privacy matters.", detail: "We explain why information is needed and give you control over optional preferences." },
  { Icon: HeartHandshake, title: "Your community matters.", detail: "Every order supports a local business." },
] as const;

/** Brand commitments are informational, never a consent or permission gate. */
export function CustomerPromise() {
  return <details id="localeats-about" className="group border-t border-slate-200 dark:border-slate-700 px-1">
    <summary className="min-h-12 flex items-center justify-between gap-3 cursor-pointer rounded-lg text-sm font-semibold list-none focus-visible:outline-2 focus-visible:outline-orange-600">
      <span>About LocalEats</span>
      <ChevronRight className="size-4 shrink-0 text-slate-600 dark:text-slate-300 transition-transform duration-200 group-open:rotate-90 motion-reduce:transition-none" aria-hidden="true"/>
    </summary>
    <div className="py-4 sm:px-3">
      <p className="text-xs font-semibold text-orange-700 dark:text-orange-300">Our promise</p>
      <h2 className="mt-2 font-display text-2xl font-bold leading-tight text-slate-900 dark:text-white">{CUSTOMER_PROMISE_TAGLINE}</h2>
      <p className="mt-2 text-sm font-medium leading-relaxed text-slate-600 dark:text-slate-300">{CUSTOMER_PROMISE_MISSION}</p>
      <ul className="mt-6 space-y-5">
        {promises.map(({Icon,title,detail})=><li key={title} className="flex min-w-0 items-start gap-3">
          <Icon className="mt-0.5 size-5 shrink-0 text-orange-700 dark:text-orange-300" aria-hidden="true"/>
          <div className="min-w-0"><h3 className="text-sm font-bold text-slate-900 dark:text-white">{title}</h3><p className="mt-1 text-sm font-medium leading-relaxed text-slate-600 dark:text-slate-300">{detail}</p></div>
        </li>)}
      </ul>
    </div>
  </details>;
}
