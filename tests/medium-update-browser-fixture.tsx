import React,{StrictMode,useEffect,useState} from "react";
import {createRoot} from "react-dom/client";
import {useRememberedElementScroll} from "../src/hooks/useScreenScrollMemory";
import {OfflineShopDirectory} from "../src/components/OfflineShopDirectory";
import {OFFLINE_DIRECTORY_STORAGE_KEY,OFFLINE_DIRECTORY_TTL_MS} from "../src/services/offlineShopDirectory";
import {usePickupMealReview} from "../src/hooks/usePickupMealReview";
const base=Date.now();let offset=0;
Date.now=()=>base+offset;
(window as any).advanceReviewClock=(ms:number)=>{offset+=ms;window.dispatchEvent(new Event("focus"));};
const collected=new Date(base-30*60_000).toISOString();
const orders=["one","two"].map(id=>({id,user_id:"fixture-customer",delivery_type:"collection",status:"collected",payment_status:"paid",created_at:collected,updated_at:collected}));
function View({view,delay}:{view:"profile"|"explore-list";delay:boolean}){
 const ref=useRememberedElementScroll(view);
 const [rows,setRows]=useState(delay?1:20);
 useEffect(()=>{if(!delay)return;const t=setTimeout(()=>setRows(20),150);return()=>clearTimeout(t)},[delay]);
 return <section ref={ref} data-testid="viewport" style={{height:120,overflowY:"auto"}}><div>{Array.from({length:rows},(_,i)=><div key={i} style={{height:40}}>{view} {i}</div>)}</div></section>;
}
function Fixture(){
 const [view,setView]=useState<"profile"|"explore-list"|"away">("profile"),[delay,setDelay]=useState(false);
 const [home,setHome]=useState(true),[refreshing,setRefreshing]=useState(false);
 const [offline,setOffline]=useState(false);
 const review=usePickupMealReview("fixture-customer",{userId:"fixture-customer",orders:orders as any,error:false,refreshing},home,true);
 return <main>
  <button onClick={()=>{setDelay(true);setView("profile")}}>Profile</button>
  <button onClick={()=>{setDelay(true);setView("explore-list")}}>Map list</button>
  <button onClick={()=>setView("away")}>Leave viewport</button>
  {view!=="away"&&<View key={view} view={view} delay={delay}/>}
  <button onClick={()=>{localStorage.setItem(OFFLINE_DIRECTORY_STORAGE_KEY,JSON.stringify({savedAt:Date.now()-OFFLINE_DIRECTORY_TTL_MS+450,shops:[{name:"Fictional kitchen",category:"Meals"}]}));setOffline(true)}}>Show offline reference</button>
  {offline&&<OfflineShopDirectory/>}
  <button onClick={()=>setHome(v=>!v)}>{home?"Leave Home":"Return Home"}</button>
  <button onClick={()=>setRefreshing(v=>!v)}>Toggle history refresh</button>
  {review.prompt?<section aria-label="review prompt">{review.prompt.order_id}<button onClick={()=>void review.onAction({action:"skip"})}>Skip</button><button onClick={()=>void review.onAction({action:"later"})}>Later</button></section>:<div>No review prompt</div>}
 </main>;
}
createRoot(document.getElementById("root")!).render(<StrictMode><Fixture/></StrictMode>);
