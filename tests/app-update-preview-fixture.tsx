import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import {AppUpdateActionCard} from '../src/components/CustomerActionCards';
import {CUSTOMER_RELEASE,type CustomerReleaseInfo} from "../src/services/customerRelease";
import {isPageBuildCurrent} from '../src/services/appUpdate';
import {AppUpdateExperience} from '../src/components/AppUpdateExperience';
import {verifyPrecachedAssets,type UpdateProgress} from '../src/services/appUpdateVerify';
import '../src/index.css';
function Preview(){
 const [open,setOpen]=useState(false),[missing,setMissing]=useState(false),[done,setDone]=useState(false),[sameBuild,setSameBuild]=useState(false),[filter,setFilter]=useState("All");
 const verify=async(progress:(p:UpdateProgress)=>void,signal:AbortSignal,onRelease:(release:CustomerReleaseInfo)=>void)=>{
  onRelease(CUSTOMER_RELEASE);
  const paths=["index.html","assets/app.js","assets/app.css","assets/chunk.js","assets/icon.svg","assets/font.woff2"];
  await verifyPrecachedAssets(paths,window.location.origin,async(path)=>{await new Promise(resolve=>setTimeout(resolve,280));signal.throwIfAborted();return missing&&path.endsWith("chunk.js")?undefined:new Response('fictional cached file',{headers:{'content-type':path.endsWith('.js')?'text/javascript':path.endsWith('.css')?'text/css':path.endsWith('.html')?'text/html':'application/octet-stream'}})},progress);
 };
 const updateAvailable=isPageBuildCurrent(["/assets/index-running.js","/assets/index-running.css"],sameBuild||done?["assets/index-running.js","assets/index-running.css"]:["assets/index-new.js","assets/index-new.css"],window.location.origin)===false;
 return <main className="max-w-lg mx-auto p-5"><p className="text-xs font-semibold text-slate-600 mb-5">Isolated demonstration · simulated cache files, no live updates or orders</p><a href="/tests/customer-reviewed-polish-fixture.html" className="inline-block mb-4 text-sm font-semibold text-orange-700 underline">Review the app layout</a><h1 className="font-display font-bold text-2xl mb-4">Home filters</h1><div className="flex gap-2 overflow-x-auto pb-2 mb-6">{["All","Favorites","Nearby","Kota","Braai","Open now","Top rated","Halal"].map(label=><button key={label} type="button" aria-pressed={filter===label} onClick={()=>setFilter(label)} className="le-filter-chip px-4 shrink-0 whitespace-nowrap">{label}</button>)}</div><h2 className="font-display font-bold text-xl mb-4">App update</h2><div className="flex flex-wrap gap-2 mb-5"><button className="le-filter-chip px-4" aria-pressed={!missing&&!sameBuild} onClick={()=>{setMissing(false);setDone(false);setSameBuild(false)}}>Normal update</button><button className="le-filter-chip px-4" aria-pressed={missing&&!sameBuild} onClick={()=>{setMissing(true);setDone(false);setSameBuild(false)}}>Missing file</button><button className="le-filter-chip px-4" aria-pressed={sameBuild} onClick={()=>{setSameBuild(true);setDone(false);setMissing(false)}}>Already updated</button></div>{updateAvailable?<AppUpdateActionCard onUpdate={()=>setOpen(true)}/>:<p role="status" className="rounded-2xl p-4 bg-emerald-50 text-emerald-900">{done?"Demo reopened. All six sample files verified.":"Already up to date. No update button is needed."}</p>}{open&&<AppUpdateExperience verify={verify} onClose={()=>setOpen(false)} onReady={()=>{setOpen(false);setDone(true)}}/>}</main>
}
createRoot(document.getElementById('root')!).render(<Preview/>);
