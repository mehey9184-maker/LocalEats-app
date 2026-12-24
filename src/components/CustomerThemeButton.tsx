import { Moon, Sun } from "lucide-react";

/** Same local preference as Settings. No network or permission request. */
export function CustomerThemeButton({dark,onToggle}:{dark:boolean;onToggle:()=>void}) {
  return <button type="button" id="customer-theme-toggle" onClick={onToggle}
    aria-label={dark?"Switch to light mode":"Switch to dark mode"}
    title={dark?"Light mode":"Dark mode"}
    className="flex size-11 shrink-0 items-center justify-center rounded-xl text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-700 active:scale-95 transition-[background-color,transform] duration-200 motion-reduce:transition-none motion-reduce:active:scale-100 focus-visible:outline-2 focus-visible:outline-orange-600">
    {dark?<Sun className="size-5" aria-hidden="true"/>:<Moon className="size-5" aria-hidden="true"/>}
  </button>;
}
