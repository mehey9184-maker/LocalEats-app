import React,{useState} from "react";
import {createRoot} from "react-dom/client";
import {ShopCard} from "../src/components/ShopCard";
import {LocationActionCard} from "../src/components/CustomerActionCards";
import {LoginScreen} from "../src/screens/auth/LoginScreen";
import {SignUpScreen} from "../src/screens/auth/SignUpScreen";
import type {Shop} from "../src/types";
import "../src/index.css";
const base:Shop={id:"example",name:"My-Kota (example)",logo:"",rating:0,description:"",address:"Ivory Park",category:"Kota",menu:[],opening_time:"08:00",closing_time:"22:00",is_active:false,stored_is_active:true,distance:1.4};
function Fixture(){
 const[tab,setTab]=useState("shops"),[location,setLocation]=useState(false),[msg,setMsg]=useState("");
 const controls=["shops","sign-in","sign-up"];
 const sample=[base,{...base,id:"paused",name:"Pickup unavailable (example)",stored_is_active:false},{...base,id:"outside",name:"Outside area (example)",distance:5.4,is_active:true,stored_is_active:true}];
 return <div className="min-h-[100dvh] bg-slate-50 text-slate-900"><header className="relative z-10 p-3 bg-white border-b border-slate-200"><div className="max-w-3xl mx-auto"><p className="text-xs text-slate-600">LocalEats isolated test · fictional information only, no live API or account changes</p><nav className="flex gap-1 mt-2">{controls.map(t=><button type="button" key={t} onClick={()=>{setTab(t);setMsg("");}} className={"min-h-11 px-3 rounded-xl text-sm font-bold "+(tab===t?"bg-orange-700 text-white":"bg-slate-100")}>{t==="shops"?"Shop warnings":t==="sign-in"?"Sign in":"Sign up"}</button>)}</nav></div></header>
 {tab==="shops"&&<main className="max-w-3xl mx-auto p-4"><h1 className="font-display text-xl font-bold mb-3">What can I do next?</h1>{!location&&<LocationActionCard issue="Location access denied" onCheck={()=>{setLocation(true);setMsg("Example location allowed. No real GPS used.");}}/>}<div className="grid gap-4 sm:grid-cols-2">{sample.map(s=><ShopCard key={s.id} shop={{...s,distance:location?s.distance:undefined}} isFollowed={false} onStoreInfo={()=>setMsg("Example menu. No order created.")} triggerHaptic={()=>{}}/>)}</div></main>}
 {tab==="sign-in"&&<LoginScreen onLogin={()=>{}} onSignUp={()=>setTab("sign-up")} onGuestBrowse={()=>setTab("shops")} setNotification={notice=>setMsg(notice?.message??"")} biometricsEnabled={false} onToggleBiometrics={()=>{}}/>}
 {tab==="sign-up"&&<SignUpScreen onNext={()=>setMsg("Example form passed validation. No account created.")} onLogin={()=>setTab("sign-in")} setNotification={notice=>setMsg(notice?.message??"")}/>}
 {msg&&<p role="status" className="fixed z-50 top-2 left-1/2 -translate-x-1/2 bg-white shadow-xl border rounded-xl p-3 text-sm">{msg}</p>}
 </div>
}
createRoot(document.getElementById("root")!).render(<Fixture/>);
