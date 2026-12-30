import React from "react";
import {AlertCircle, Bell, MapPin, RefreshCw, type LucideIcon} from "lucide-react";

type Action = {label:string; run:()=>void; disabled?:boolean};
type Tone = "required"|"optional"|"warning";
const baseButton="le-polish-secondary min-h-[44px] min-w-11 inline-flex items-center justify-center rounded-xl px-3 py-2 text-[13px] font-semibold transition-[background-color,transform,box-shadow] duration-150 motion-safe:active:scale-[0.98] motion-reduce:transition-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600 disabled:opacity-50 disabled:cursor-not-allowed";
const primaryButton=baseButton+" le-polish-primary bg-[#c2410c] text-white hover:bg-orange-800";
const secondaryButton=baseButton+" border border-slate-300 bg-white/80 text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100";

function ActionCard({title,description,icon:Icon,tone,tag,primary,secondary,compact=false}:{title:string;description:string;icon:LucideIcon;tone:Tone;tag?:string;primary:Action;secondary?:Action;compact?:boolean}){
 const required=tone==="required";
 const palette=required?"border-orange-200 bg-orange-50/80 dark:border-orange-900 dark:bg-orange-950/30":tone==="warning"?"border-amber-200 bg-amber-50/70 dark:border-amber-900 dark:bg-amber-950/25":"border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900";
 const iconPalette=required?"bg-orange-100 text-[#9a3412] dark:bg-orange-900/50 dark:text-orange-200":tone==="warning"?"bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-200":"bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200";
 return <section className={`le-polish-card le-context-action-card border ${palette} ${compact?"mb-3":"mb-4"}`}>
  <div className="le-context-action-layout flex flex-col gap-2 sm:flex-row sm:items-center">
   <div className="flex flex-1 min-w-0 items-start gap-2">
    <span aria-hidden="true" className={`grid size-8 shrink-0 place-items-center rounded-lg ${iconPalette}`}><Icon className="size-4"/></span>
    <div className="min-w-0 flex-1">
     <div className="flex flex-wrap items-center gap-1.5">
      <h3 className="min-w-0 [overflow-wrap:anywhere] font-display font-bold text-base leading-[1.25] tracking-[-0.015em] text-slate-900 dark:text-white">{title}</h3>
      {tag&&<span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[12px] font-semibold text-slate-700 dark:text-slate-300">{tag}</span>}
     </div>
     <p role="status" aria-live="polite" className="mt-1 [overflow-wrap:anywhere] text-[13px] font-medium leading-[1.4] text-slate-700 dark:text-slate-300">{description}</p>
    </div>
   </div>
   <div className="le-context-actions flex flex-wrap gap-2 justify-end sm:shrink-0">
    <button type="button" disabled={primary.disabled} onClick={primary.run} className={`flex-none ${required?primaryButton:secondaryButton}`}>{primary.label}</button>
    {secondary&&<button type="button" onClick={secondary.run} disabled={secondary.disabled} className={`flex-none ${baseButton} text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800`}>{secondary.label}</button>}
   </div>
  </div>
 </section>;
}
export function isLocationRecoveryMessage(value:string|null|undefined){return !!value&&/^Location (access denied|timed out|is unavailable|is not accurate|expired|check stopped)/i.test(value);}
export function LocationActionCard({onCheck,issue,checking=false,needsPermission=false,orderingEnabled=true}:{onCheck:()=>void;issue?:string|null;checking?:boolean;needsPermission?:boolean;orderingEnabled?:boolean}){
 const denied=!!issue&&/^Location access denied/i.test(issue);
 const timedOut=!!issue&&/^Location timed out/i.test(issue);
 const unavailable=!!issue&&/^Location is unavailable/i.test(issue);
 const qualityIssue=!!issue&&/^Location (is not accurate|expired|check stopped)/i.test(issue);
 return <ActionCard title={checking?"Finding nearby shops…":denied?"Location access blocked":timedOut?"Location timed out":unavailable?"Location unavailable":qualityIssue?"Check your location":orderingEnabled?"Location needed to order":"Find nearby shops"} description={checking?"Checking your device location. Keep browsing in the meantime.":denied?"Allow location in your browser and device settings, then return to the app. Browse anytime.":timedOut?"Turn on device location, move near a window or outside, then retry. Browsing still works.":unavailable?issue:qualityIssue?issue:needsPermission?"Allow your location to find nearby shops and check 4 km pickup. Browse anytime.":orderingEnabled?"Pickup within 4 km. Browse anytime.":"Location is optional. You can browse all menus without it."} icon={MapPin} tone={orderingEnabled?"required":"optional"} primary={{label:checking?"Checking location…":denied||timedOut||unavailable||qualityIssue?"Check again":needsPermission?"Allow location":"Check location",run:onCheck,disabled:checking}}/>;
}
export function OrderAlertActionCard({activeCount,attentionCount=activeCount,permission,onEnable,onDismiss,registrationBusy=false}:{activeCount:number;attentionCount?:number;permission:string;onEnable:()=>void;onDismiss:()=>void;registrationBusy?:boolean}){
 const reminderLabel=attentionCount<activeCount?` · ${attentionCount} reminder${attentionCount===1?"":"s"}`:"";
 const denied=permission==="denied",needsRegistration=permission==="granted";
 return <ActionCard title={denied?"Alerts blocked":needsRegistration?"Pickup alerts not connected":"Pickup alerts"} description={denied?"Allow alerts in browser and device settings. Check Orders anytime.":needsRegistration?"Browser permission is allowed. Connect this device to receive alerts.":"Get an alert when your food is ready."} icon={Bell} tone="optional" tag={activeCount>0?`${activeCount} active pickup${activeCount===1?"":"s"}${reminderLabel}`:"Optional"} primary={{label:registrationBusy?"Connecting…":denied?"Check again":needsRegistration?"Retry connection":"Enable alerts",run:onEnable,disabled:registrationBusy}} secondary={{label:"Maybe later",run:onDismiss}} compact/>;
}
export function CatalogRecoveryActionCard({message,onRetry}:{message:string;onRetry:()=>void}){
 return <ActionCard title="Shop info unavailable" description={message} icon={AlertCircle} tone="warning" primary={{label:"Retry",run:onRetry}} compact/>;
}
export function AppUpdateActionCard({onUpdate,blocked=false}:{onUpdate:()=>void;blocked?:boolean}){
 return <ActionCard title="App update ready" description={blocked?"Finish your cart first.":"Reopen to use the new version."} icon={RefreshCw} tone="required" primary={{label:"Update app",run:onUpdate,disabled:blocked}} compact/>;
}
