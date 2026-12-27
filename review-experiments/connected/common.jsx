import React,{useState,useEffect,useRef} from "react";
import {createRoot} from "react-dom/client";
import {Toaster,toast} from "sonner";
const noop=()=>{};
const unavailable=()=>toast.error("Unavailable in local delivery mode");
const request=async(role,path,body)=>{
  if(!navigator.onLine)throw Error("Offline. Reconnect to continue.");
  const r=await fetch("/api/v1/"+role+"/"+path,{method:body?"POST":"GET",
    signal:AbortSignal.timeout(5000),cache:"no-store",
    headers:{"Content-Type":"application/json"},body:body?JSON.stringify(body):undefined});
  const data=await r.json();
  if(!r.ok||data.success!==true)throw Object.assign(Error(data.error),{rejected:r.status<500});
  return data;
};
function useRead(load){
  const [data,set]=useState(null);
  const version=useRef(0);
  const stale=useRef(false);
  const refresh=async()=>{
    const ticket=++version.current;
    try{
      const next=await load();
      if(ticket!==version.current)return;
      if(stale.current)toast.dismiss("sync");
      stale.current=false;
      set(next);
    }catch{
      if(ticket===version.current&&!stale.current){
        stale.current=true;
        toast.error("Offline or out of sync. Reconnecting…",{id:"sync",duration:Infinity});
      }
    }
  };
  useEffect(()=>{
    let stopped=false,timer;
    async function poll(){
      if(!document.hidden)await refresh();
      if(!stopped)timer=setTimeout(poll,stale.current?4000:1800);
    }
    poll();
    const events=["online","offline","focus"];
    events.forEach(e=>window.addEventListener(e,refresh));
    return ()=>{stopped=true;clearTimeout(timer);version.current++;events.forEach(e=>window.removeEventListener(e,refresh))};
  },[]);
  return [data,refresh];
}
function mount(View){
  createRoot(document.getElementById("root")).render(<><Toaster position="top-center"/><View/></>);
}
