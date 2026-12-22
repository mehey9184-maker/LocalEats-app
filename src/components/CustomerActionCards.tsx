import React from "react";
import {AlertCircle, Bell, MapPin, RefreshCw, type LucideIcon} from "lucide-react";

type Action = {label:string; run:()=>void; disabled?:boolean};
type Tone = "required"|"optional"|"warning";
const baseButton="le-polish-secondary min-h-[44px] inline-flex items-center justify-center rounded-xl px-4 py-2 text-[14px] font-semibold transition-[background-color,transform,box-shadow] duration-150 motion-safe:active:scale-[0.98] motion-reduce:transition-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600 disabled:opacity-50 disabled:cursor-not-allowed";
const primaryButton=baseButton+" le-polish-primary bg-[#c2410c] text-white hover:bg-orange-800";
const secondaryButton=baseButton+" border border-slate-300 bg-white/80 text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100";

function ActionCard({title,description,icon:Icon,tone,tag,primary,secondary,compact=false}:{title:string;description:string;icon:LucideIcon;tone:Tone;tag?:string;primary:Action;secondary?:Action;compact?:boolean}){
 const required=tone==="required";
 const palette=required?"border-orange-200 bg-orange-50/80 dark:border-orange-900 dark:bg-orange-950/30":tone==="warning"?"border-amber-200 bg-amber-50/70 dark:border-amber-900 dark:bg-amber-950/25":"border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900";
 const iconPalette=required?"bg-orange-100 text-[#9a3412] dark:bg-orange-900/50 dark:text-orange-200":tone==="warning"?"bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-200":"bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200";
 return <section className={`le-polish-card rounded-2xl border p-4 sm:p-4 shadow-[0_2px_6px_rgba(15,23,42,0.065),0_8px_24px_rgba(15,23,42,0.05)] ${palette} ${compact?"mb-3":"mb-4"}`}>
  <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
   <div className="flex flex-1 min-w-0 items-start gap-3">
    <span aria-hidden="true" className={`grid size-10 shrink-0 place-items-center rounded-xl ${iconPalette}`}><Icon className="size-5"/></span>
    <div className="min-w-0 flex-1">
     <div className="flex flex-wrap items-center gap-1.5">
      <h3 className="font-display font-bold text-[17px] leading-[1.25] tracking-[-0.015em] text-slate-900 dark:text-white">{title}</h3>
      {tag&&<span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[12px] font-semibold text-slate-700 dark:text-slate-300">{tag}</span>}
     </div>
     <p className="mt-1.5 text-[14px] font-medium leading-[1.5] text-slate-700 dark:text-slate-300">{description}</p>
    </div>
   </div>
   <div className="flex flex-wrap gap-2 sm:shrink-0 sm:justify-end">
    <button type="button" disabled={primary.disabled} onClick={primary.run} className={`flex-1 sm:flex-none ${required?primaryButton:secondaryButton}`}>{primary.label}</button>
    {secondary&&<button type="button" onClick={secondary.run} disabled={secondary.disabled} className={`flex-1 sm:flex-none ${baseButton} text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800`}>{secondary.label}</button>}
   </div>
  </div>
 </section>;
}
export function isLocationRecoveryMessage(value:string|null|undefined){return !!value&&/^Location (access denied|timed out|is unavailable)/i.test(value);}
export function LocationActionCard({onCheck,issue}:{onCheck:()=>void;issue?:string|null}){
 const denied=!!issue&&/^Location access denied/i.test(issue);
 const timedOut=!!issue&&/^Location timed out/i.test(issue);
 const unavailable=!!issue&&/^Location is unavailable/i.test(issue);
 return <ActionCard title={denied?"Location permission is blocked":timedOut?"Location check timed out":unavailable?"Location unavailable":"Location needed to order"} description={denied?"Allow location in your browser or device settings, then check again. You can still browse menus.":timedOut?"Check that device location is on, then retry. You can still browse menus.":unavailable?"Use a browser with device location access to check nearby pickup shops. Menus remain browsable.":"Check your real location to find pickup shops within 4 km. You can still browse menus."} icon={MapPin} tone="required" primary={{label:denied||timedOut||unavailable?"Check again":"Check location",run:onCheck}}/>;
}
export function OrderAlertActionCard({activeCount,permission,onEnable,onDismiss}:{activeCount:number;permission:string;onEnable:()=>void;onDismiss:()=>void}){
 const denied=permission==="denied";
 return <ActionCard title={denied?"Notifications are blocked":"Stay updated on your pickups"} description={denied?"Allow notifications in your device and browser site settings, then check again. Orders always shows current pickup status.":activeCount>0?"Get pickup alerts. You can always check Orders.":"Optional pickup alerts. Enable them anytime."} icon={Bell} tone="optional" tag={activeCount>0?`${activeCount} active pickup${activeCount===1?"":"s"}`:"Optional"} primary={{label:denied?"Check again":"Enable alerts",run:onEnable}} secondary={{label:"Maybe later",run:onDismiss}} compact/>;
}
export function CatalogRecoveryActionCard({message,onRetry}:{message:string;onRetry:()=>void}){
 return <ActionCard title="Some shop information is unavailable" description={message} icon={AlertCircle} tone="warning" primary={{label:"Retry",run:onRetry}} compact/>;
}
export function AppUpdateActionCard({onUpdate}:{onUpdate:()=>void}){
 return <ActionCard title="LocalEats update available" description="Update when you're ready." icon={RefreshCw} tone="optional" primary={{label:"Update app",run:onUpdate}} compact/>;
}
