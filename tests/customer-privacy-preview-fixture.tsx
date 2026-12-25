import React,{useRef,useState} from "react";
import {createRoot} from "react-dom/client";
import {ShopCard} from "../src/components/ShopCard";
import {WidgetErrorBoundary} from "../src/components/WidgetErrorBoundary";
import {CookieConsentBanner} from "../src/components/CookieConsentBanner";
import {LocalEatsLogo} from "../src/components/LocalEatsLogo";
import {mapPickupShop} from "../src/services/pickupMapping";
import {createLocalDiagnostic,clearLegacyDiagnosticStorage,customerRootErrorHandlers,type GlobalErrorLog} from "../src/services/customerDiagnostics";
import "../src/index.css";
import "../src/components/homePolish.css";
const shop=mapPickupShop({id:"fictional-shop",name:"Example Kota Kitchen",category:"Street Food",lat:0,lng:0,is_active:false,location:"Fictional preview address"},[{id:"fictional-meal",name:"Cheese and polony kota",category:"Main",price:25,is_available:true}]);
const logs:GlobalErrorLog[]=[];
try{clearLegacyDiagnosticStorage(localStorage)}catch{}
function Fixture(){
 const [screen,setScreen]=useState<"home"|"menu">("home");
 const failing=useRef(true);
 function Menu(){
  if(failing.current)throw new Error("synthetic-private-error-marker");
  return <section className="rounded-2xl border border-slate-200 bg-white p-4"><h2 className="font-bold text-lg">Menu</h2><div className="flex items-center justify-between gap-2 py-4 border-t border-slate-100 mt-2"><strong className="text-sm">{shop.menu[0].name}</strong><span className="font-semibold text-orange-700 whitespace-nowrap">{shop.menu[0].displayPrice}</span></div><p className="text-xs text-slate-600">Browse only · ordering paused</p></section>;
 }
 return <div className="min-h-screen bg-white text-slate-900 p-4">
 <header className="mx-auto max-w-lg flex items-center justify-between gap-3"><LocalEatsLogo width={142} height={39}/><button type="button" className="min-h-11 rounded-xl border px-3 text-sm font-semibold" onClick={()=>window.dispatchEvent(new Event("localeats_open_cookie_preferences"))}>Privacy choices</button></header>
 <main className="mx-auto max-w-lg mt-4 space-y-4">
 <p className="text-xs text-slate-600">Isolated sample · no account, data request, payment or order.</p>
 {screen==="home"?<><h1 className="text-2xl font-bold">Explore local menus</h1><p className="text-sm text-slate-600">Open the example shop to check a sample menu recovery.</p><ShopCard shop={shop} isFollowed={false} orderingEnabled={false} onStoreInfo={()=>{failing.current=true;setScreen("menu")}} triggerHaptic={()=>{}}/></>:<><button className="min-h-11 text-orange-700 font-semibold" type="button" onClick={()=>setScreen("home")}>← Back to shops</button><h1 className="text-2xl font-bold">{shop.name}</h1><p className="text-sm text-slate-600">Sample menu interruption · retry to continue browsing.</p><div onClickCapture={event=>{if((event.target as HTMLElement).closest("button")?.textContent?.includes("Try Again"))failing.current=false;}}><WidgetErrorBoundary fallbackName="Menu"><Menu/></WidgetErrorBoundary></div></>}
 </main><CookieConsentBanner/></div>;
}
createRoot(document.getElementById("root")!,customerRootErrorHandlers(type=>{logs.unshift(createLocalDiagnostic(type));logs.splice(50)})).render(<Fixture/>);
