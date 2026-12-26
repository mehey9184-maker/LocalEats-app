import React,{useState,useEffect} from "react";
import {createRoot} from "react-dom/client";
import {CheckoutScreen} from "../src/screens/CheckoutScreen";
import {attachCartUnits,captureSubmittedUnits,saveSubmittedUnits} from "../src/services/pickupCartRules";
import {acceptedPickupStatusAlerts} from "../src/services/pickupStageAlerts";
import {NotificationsScreen} from "../src/screens/NotificationsScreen";
import {audioHelper} from "../src/lib/audioHelper";
import {pickupCartIntent} from "../src/services/pickupMapping";
import type {CartItem, Shop, UserProfile, NotificationState} from "../src/types";
import "../src/index.css";
const a:CartItem={id:"example-item",shopId:"shop-a",name:"Kota (example)",price:25,quantity:1,image:""};
const b:CartItem={...a,id:"second-item",shopId:"shop-b",name:"Braai (example)",price:35};
const shops=[{id:"shop-a",name:"Example Kota Kitchen"},{id:"shop-b",name:"Example Braai Kitchen"}].map(x=>({...x,logo:"",rating:0,description:"",address:"Example address",menu:[],category:"Example",is_active:true,distance:1})) as Shop[];
const profile:UserProfile={id:"demo-customer",fullName:"Example Customer",email:"customer@example.com",phone:"+27 71 234 5678",city:"Example town",address:"",country:"South Africa",role:"user"};
const key="pickup-create:"+profile.id;
function Fixture(){
 const [cart,setCart]=useState<CartItem[]>([b]),[open,setOpen]=useState(false),[notice,setNotice]=useState<NotificationState>(null),[demo,setDemo]=useState("change-shop");
 const [uid,setUid]=useState(profile.id);
 const [showAlerts,setShowAlerts]=useState<"accepted"|"ready"|null>(null);
 // Synthetic account replacement, only via the isolated browser acceptance harness.
 useEffect(()=>{
  const switchAccount=()=>{
   (window as any).__backenderFixtureUid="different-example-account";
   (window as any).__backenderFixtureGeneration=((window as any).__backenderFixtureGeneration||0)+1;
   setUid("different-example-account");setOpen(false);setCart([b]);setNotice(null);
  };
  window.addEventListener("backender-example-account-change",switchAccount);
  return()=>window.removeEventListener("backender-example-account-change",switchAccount);
 },[]);
 const prepare=(scenario:string)=>{
  (window as any).__backenderFixtureUid=profile.id;
  (window as any).__backenderFixtureGeneration=((window as any).__backenderFixtureGeneration||0)+1;
  setUid(profile.id);
  const originalCart=attachCartUnits([], [a]);
  const original=pickupCartIntent(originalCart,{lat:0,lng:0},profile.fullName,profile.phone,"cash");
  sessionStorage.setItem(key,JSON.stringify({...original,consent:{currency:"ZAR",total_minor:2500,pricing_fingerprint:"a".repeat(64)}}));
  saveSubmittedUnits(profile.id,original.idempotency_key,captureSubmittedUnits(originalCart,original));
  if(scenario==="fresh-two"){sessionStorage.removeItem(key);setCart(attachCartUnits([], [{...a,quantity:2}]));}
  else setCart(scenario==="unchanged"?originalCart:scenario==="changed-quantity"?attachCartUnits(originalCart,[{...a,quantity:2}]):scenario==="changed-notes"?attachCartUnits([], [{...a,specialInstructions:"No spice"}]):attachCartUnits([], [b]));
  setNotice(null);setDemo(scenario);setOpen(true);
 };
 return <main className="min-h-screen bg-slate-50 p-5 text-slate-900"><div className="max-w-lg mx-auto space-y-4">
 <p className="text-xs font-semibold text-orange-800">ISOLATED EXAMPLE · No real accounts, orders, payments, or location</p>
 <h1 className="font-display text-2xl font-bold">Recover a pickup order safely</h1>
 <p className="text-sm">Try a two-item order or recover an original one-item request safely. All orders and alerts below are fictional, isolated examples.</p>
 <div className="grid grid-cols-1 gap-2 min-[390px]:grid-cols-2">{[["fresh-two","Fresh two items"],["change-shop","Different shop"],["changed-quantity","Changed quantity"],["changed-notes","Changed notes"],["unchanged","Unchanged cart"]].map(([v,label])=><button key={v} type="button" className="min-h-11 border rounded-xl px-3 font-semibold" onClick={()=>prepare(v)}>{label}</button>)}</div>
 <section className="rounded-2xl border bg-white p-4"><h2 className="font-bold">Current cart</h2>{cart.length?cart.map((item)=><p key={item.id}>{item.quantity} × {item.name} · {shops.find(s=>s.id===item.shopId)?.name}{item.specialInstructions?" · "+item.specialInstructions:""}</p>):<p>Cart cleared after matching confirmation.</p>}</section>
 {notice&&<p role="status" className="rounded-xl bg-green-50 p-4">{notice.message}</p>}
 <p className="text-xs text-slate-600">Scenario: {demo}. Confirmation returns the original example order.</p>
 <div className="flex flex-wrap gap-2"><button className="min-h-11 border rounded-xl px-3" onClick={()=>{setShowAlerts("accepted");audioHelper.play("confirmed");}}>Example accepted alert 🔔</button><button className="min-h-11 border rounded-xl px-3" onClick={()=>{setShowAlerts("ready");audioHelper.play("ready");}}>Example ready alert 🔔</button></div>
 {showAlerts&&<NotificationsScreen notifications={showAlerts==="accepted"?acceptedPickupStatusAlerts(profile.id,[{id:"example-order",user_id:profile.id,delivery_type:"collection",status:"preparing"} as any]):[{id:"example-ready",orderId:"example-order",type:"order",title:"Your pickup is ready",message:"Open your order for pickup details.",timestamp:Date.parse("2026-12-26T15:02:00Z")}]} pickupOrders={[{id:"example-order",user_id:profile.id,delivery_type:"collection",status:showAlerts==="accepted"?"preparing":"ready_for_pickup"} as any]} onBack={()=>setShowAlerts(null)} onRead={()=>{}} onDelete={()=>setShowAlerts(null)}/>}
 {open&&<CheckoutScreen key={uid} userProfile={profile} session={{user:{id:uid,email:profile.email}} as any} shops={shops} onBack={()=>setOpen(false)} onConfirm={()=>setOpen(false)} onIncompleteProfile={()=>{}} cart={cart} setCart={setCart} setNotification={setNotice} showAlert={()=>{}} showConfirm={()=>{}} userLocation={{lat:0,lng:0}} runWithProcessing={async()=>{}} setPreviousScreen={()=>{}} setCurrentScreen={()=>{}} isOnline={true} triggerHaptic={()=>{}}/>}
 </div></main>
}
createRoot(document.getElementById("root")!).render(<Fixture/>);
