import {useState} from "react";
import {Check,ChevronDown} from "lucide-react";

const presets=[
 {id:"initials",label:"Initials",background:"bg-orange-600",foreground:"text-white"},
 {id:"braids",label:"Braids",background:"bg-amber-100",foreground:"text-amber-900"},
 {id:"short-hair",label:"Short hair",background:"bg-orange-100",foreground:"text-orange-900"},
 {id:"cap",label:"Cap",background:"bg-sky-100",foreground:"text-sky-900"},
 {id:"sunrise",label:"Sunrise",background:"bg-rose-100",foreground:"text-rose-900"},
 {id:"kota",label:"Kota",background:"bg-emerald-100",foreground:"text-emerald-900"},
] as const;
type Choice=typeof presets[number]["id"];
type StorageLike=Pick<Storage,"getItem"|"setItem">;
function storage():StorageLike|undefined{try{return typeof window!=="undefined"?window.localStorage:undefined}catch{return undefined}}
function valid(value:unknown):value is Choice{return presets.some(p=>p.id===value)}
const key=(uid:string)=>"localeats-avatar-preset:v1:"+uid;
export function readLocalAvatar(uid?:string|null,store=storage()):Choice {
 if(!uid||!store)return "initials";
 try{const value=store.getItem(key(uid));return valid(value)?value:"initials"}catch{return "initials"}
}
export function writeLocalAvatar(uid:string|null|undefined,choice:Choice,store=storage()):boolean{
 if(!uid||!store||!valid(choice))return false;
 try{store.setItem(key(uid),choice);return true}catch{return false}
}
function AvatarArt({choice,name}:{choice:Choice;name:string}){
 if(choice==="initials")return <span className="font-display text-[0.42em] font-bold leading-none tracking-tight">{name.trim().split(/\s+/).slice(0,2).map(p=>Array.from(p)[0]||"").join("").toUpperCase()||"LE"}</span>;
 if(choice==="sunrise")return <svg aria-hidden="true" viewBox="0 0 64 64" className="size-4/5"><circle cx="32" cy="27" r="13" fill="#fb923c"/><path d="M5 43l16-13 13 12 9-8 16 11v13H5z" fill="#9a3412"/><path d="M8 52h48" stroke="#fed7aa" strokeWidth="3" strokeLinecap="round"/></svg>;
 if(choice==="kota")return <svg aria-hidden="true" viewBox="0 0 64 64" className="size-4/5"><path d="M8 40h48v9a6 6 0 0 1-6 6H14a6 6 0 0 1-6-6z" fill="#d97706"/><path d="M8 36q4-17 16-18h16q12 1 16 18z" fill="#f59e0b"/><path d="M10 39h44" stroke="#166534" strokeWidth="5" strokeLinecap="round"/><path d="M16 45h32" stroke="#fef3c7" strokeWidth="3" strokeLinecap="round"/><path d="M23 25h2m9-3h2m7 5h2" stroke="#fff7ed" strokeWidth="3" strokeLinecap="round"/></svg>;
 return <svg aria-hidden="true" viewBox="0 0 64 64" className="size-4/5">
  {choice==="braids"&&<path d="M14 25q0-19 18-19t18 19v22h-7V25H21v22h-7z" fill="#35251d"/>}
  <path d="M10 60q1-18 22-18t22 18" fill={choice==="cap"?"#0369a1":choice==="braids"?"#c2410c":"#ca8a04"}/>
  <circle cx="32" cy="29" r="15" fill="#a86238"/>
  {choice==="braids"?<><path d="M16 27q-1-18 16-18 10 0 17 12-14 2-25-3l-6 12z" fill="#35251d"/><path d="M17 30v17m30-17v17" stroke="#35251d" strokeWidth="5" strokeLinecap="round"/></>:choice==="cap"?<><path d="M15 23q2-14 17-14t17 14z" fill="#075985"/><path d="M15 23h38" stroke="#075985" strokeWidth="5" strokeLinecap="round"/></>:<path d="M16 27q-3-20 16-20t17 20q-6-11-17-10-10-1-16 10" fill="#35251d"/>}
  <path d="M26 29h1m10 0h1" stroke="#35251d" strokeWidth="2.7" strokeLinecap="round"/><path d="M28 35q4 3 8 0" fill="none" stroke="#6b3825" strokeWidth="1.8" strokeLinecap="round"/>
 </svg>;
}
export function LocalAvatarBadge({uid,name,choice,className="size-12 text-[48px]"}:{uid?:string|null;name:string;choice?:Choice;className?:string}){
 const selected=choice??readLocalAvatar(uid),p=presets.find(x=>x.id===selected)??presets[0];
 return <span role="img" aria-label={`${p.label} avatar`} className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full ${p.background} ${p.foreground} ${className}`}><AvatarArt choice={p.id} name={name}/></span>
}
export function LocalAvatarPicker({uid,name}:{uid?:string|null;name:string}){
 const [open,setOpen]=useState(false),[selection,setSelection]=useState<{uid?:string|null;value:Choice}|null>(null),[notice,setNotice]=useState("");
 const chosen=selection?.uid===uid?selection?.value??"initials":readLocalAvatar(uid);
 const choose=(choice:Choice)=>{const saved=writeLocalAvatar(uid,choice);setSelection({uid,value:choice});setNotice(saved?"Avatar saved on this device.":"Avatar selected for this session.");setOpen(false)};
 return <div className="flex w-full flex-col items-center gap-3">
  <LocalAvatarBadge uid={uid} name={name} choice={chosen} className="size-24 text-[96px] border-4 border-white shadow-md dark:border-slate-800"/>
  {uid&&<button type="button" aria-expanded={open} onClick={()=>setOpen(v=>!v)} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-orange-200 bg-orange-50 px-4 text-sm font-semibold text-orange-800 dark:border-orange-900 dark:bg-orange-950 dark:text-orange-200">Choose avatar<ChevronDown aria-hidden="true" className={`size-4 motion-safe:transition-transform ${open?"rotate-180":""}`}/></button>}
  {open&&uid&&<div aria-label="Avatar choices" className="w-full max-w-xs rounded-2xl border border-slate-200 bg-white p-3 shadow-sm dark:border-slate-700 dark:bg-slate-900"><div className="grid grid-cols-3 gap-2">{presets.map(p=><button key={p.id} type="button" aria-pressed={chosen===p.id} onClick={()=>choose(p.id)} className={`relative flex min-h-[74px] flex-col items-center gap-1 rounded-xl border p-2 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-orange-600 ${chosen===p.id?"border-orange-500 bg-orange-50 text-orange-800 dark:bg-orange-950 dark:text-orange-200":"border-transparent text-slate-700 dark:text-slate-200"}`}><LocalAvatarBadge name={name} choice={p.id} className="size-11 text-[44px]"/>{p.label}{chosen===p.id&&<Check aria-hidden="true" className="absolute right-1 top-1 size-3"/>}</button>)}</div><p className="mt-2 text-center text-xs text-slate-500 dark:text-slate-300">Optional · no photo upload</p></div>}
  {notice&&<p role="status" className="text-center text-xs font-medium text-emerald-700 dark:text-emerald-300">{notice}</p>}
 </div>
}
