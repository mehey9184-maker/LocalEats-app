import React,{useState,useLayoutEffect} from "react";
import {createRoot} from "react-dom/client";
import {AppSkeletonLoader,CatalogLoadingCard} from "../src/components/AppSkeletonLoader";
import {ScreenSkeleton} from "../src/components/ScreenSkeleton";
import {CustomerThemeButton} from "../src/components/CustomerThemeButton";
import {LocalEatsLogo} from "../src/components/LocalEatsLogo";
import {ShopCard} from "../src/components/ShopCard";
import {SettingsScreen} from "../src/screens/SettingsScreen";
import {BottomNavigation} from "../src/components/BottomNavigation";
import {useCustomerPreference} from "../src/hooks/useCustomerPreference";
import {mapPickupShop} from "../src/services/pickupMapping";
import type {Screen} from "../src/types";
import "../src/index.css";
import "../src/components/homePolish.css";
import html from "../index.html?raw";
const style=document.createElement("style");style.textContent=html.match(/<style>([\s\S]*?)<\/style>/)?.[1]??"";document.head.append(style);
const example=mapPickupShop({id:"example",name:"Example Kota Kitchen",category:"Kota",location:"Example street",lat:-26.1,lng:28.1,is_active:false},[{id:"meal",name:"Cheese kota",price:25,is_available:true}]);
function Preview(){
 const [phase,setPhase]=useState("catalog");
 const [dark,setDark]=useCustomerPreference("preview_theme","theme"),[data,setData,autoData]=useCustomerPreference("preview_data","data");
 const [again,setAgain]=useState(()=>localStorage.getItem("preview_again")!=="false"),[feedback,setFeedback]=useState(()=>localStorage.getItem("preview_feedback")!=="false");
 useLayoutEffect(()=>{document.documentElement.classList.toggle("dark",dark);},[dark]);
 const tabs=[["opening","Opening"],["catalog","Loading shops"],["ready","Shops loaded"],["screen","Loading page"],["settings","Defaults"]];
 return <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white">
  <aside className="border-b border-slate-200 dark:border-slate-700 p-3 text-center">
   <p className="text-xs font-semibold mb-2">Isolated preview · Example data only</p>
   <div className="flex flex-wrap justify-center gap-2">{tabs.map(([id,label])=><button key={id} type="button" aria-pressed={phase===id} onClick={()=>setPhase(id)} className="min-h-11 rounded-full border border-slate-300 dark:border-slate-700 px-3 text-xs font-semibold aria-pressed:bg-orange-100 aria-pressed:text-orange-900">{label}</button>)}</div>
  </aside>
  {phase==="opening"?<AppSkeletonLoader/>:phase==="screen"?<ScreenSkeleton label="Loading orders…"/>:phase==="settings"?<SettingsScreen userProfile={{fullName:"Example customer"} as any} signedIn={false} onBack={()=>setPhase("ready")} onLogout={()=>{}} onProfile={()=>{}} onOrderHistory={()=>{}} isDarkMode={dark} onToggleDarkMode={()=>setDark(!dark)} dataSaverEnabled={data} onToggleDataSaver={()=>setData(!data)} systemDataSaver={autoData} onUseSystemDataSaver={()=>setData(null)} orderAgainEnabled={again} onToggleOrderAgain={()=>{setAgain(!again);localStorage.setItem("preview_again",String(!again))}} hapticEnabled={feedback} onToggleHaptic={()=>{setFeedback(!feedback);localStorage.setItem("preview_feedback",String(!feedback))}}/>:
  <div className="le-home-polish">
    <header className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 py-3"><div className="max-w-screen-xl mx-auto flex items-center justify-between"><LocalEatsLogo width={130} height={34}/><CustomerThemeButton dark={dark} onToggle={()=>setDark(!dark)}/></div></header>
    <main className="max-w-screen-xl mx-auto p-4 pb-28 space-y-5">
      <h1 className="text-2xl font-bold">Explore local menus</h1><h2 className="text-lg font-bold">Local Merchants</h2>
      {phase==="catalog"?<CatalogLoadingCard/>:<div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3"><ShopCard shop={example} isFollowed={false} priorityImage locationGuidanceVisible dataSaverEnabled={data} onStoreInfo={()=>{}} triggerHaptic={()=>{}}/></div>}
    </main>
    <BottomNavigation activeOrdersCount={0} currentScreen="home" onNavigate={(screen:Screen)=>setPhase(screen==="profile"?"settings":screen==="home"?"ready":"screen")} isOnline/>
  </div>}
 </div>
}
createRoot(document.getElementById("root")!).render(<Preview/>);
