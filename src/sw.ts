/// <reference lib="webworker" />
import {CHECK_PAGE_BUILD,isPageBuildCurrent,RECOVERY_STATUS} from "./services/appUpdate";
import {CUSTOMER_RELEASE} from "./services/customerRelease";
import {VERIFY_UPDATE} from "./services/appUpdateVerify";
import {createStaticReleaseRecovery,immutableStaticPath} from "./services/staticReleaseRecovery";
import {initializeApp} from "firebase/app";
import {getMessaging,onBackgroundMessage,isSupported} from "firebase/messaging/sw";
import config from "../firebase-applet-config.json";
declare const self:ServiceWorkerGlobalScope & {__WB_MANIFEST:any[]};
const manifest=self.__WB_MANIFEST;
const staticRelease=createStaticReleaseRecovery({origin:self.location.origin,storage:caches,network:fetch,manifest,release:CUSTOMER_RELEASE});
// Business reads/writes are network-only: no cached authority or queued order success.
self.addEventListener("install",event=>event.waitUntil(staticRelease.install().then(()=>self.skipWaiting())));
self.addEventListener("activate",event=>event.waitUntil(staticRelease.activate().then(()=>self.clients.claim())));
self.addEventListener("fetch",event=>{
 const {request}=event,url=new URL(request.url);
 if(request.method!=="GET"||url.origin!==self.location.origin)return;
 if(request.mode==="navigate"&&(url.pathname==="/"||url.pathname==="/index.html"))event.respondWith(staticRelease.navigate(request));
 else if(!url.search&&immutableStaticPath(url.pathname))event.respondWith(staticRelease.asset(request));
});
self.addEventListener("message",event=>{
 const port=event.ports[0];if(!port)return;
 if(event.data?.type===CHECK_PAGE_BUILD){
  event.waitUntil(staticRelease.status().then(status=>port.postMessage({type:CHECK_PAGE_BUILD,current:status?isPageBuildCurrent(event.data.assets,status.selected.files.map(file=>file.path),self.location.origin):null})).catch(()=>port.postMessage({type:CHECK_PAGE_BUILD,current:null})));
  return;
 }
 if(event.data?.type===RECOVERY_STATUS){
  event.waitUntil(staticRelease.status().then(status=>port.postMessage({type:RECOVERY_STATUS,previous:status?.previous===true,version:status?.selected.release.version,matches:status?isPageBuildCurrent(event.data.assets,status.selected.files.map(file=>file.path),self.location.origin):null})).catch(()=>port.postMessage({type:RECOVERY_STATUS,previous:false})));return;
 }
 if(event.data?.type!==VERIFY_UPDATE)return;
 event.waitUntil(staticRelease.checkUpdate(
  progress=>port.postMessage({type:VERIFY_UPDATE,status:"progress",...progress}),
  release=>port.postMessage({type:VERIFY_UPDATE,status:"release",release})
 ).then(result=>result.kind==="current"?port.postMessage({type:VERIFY_UPDATE,status:"ready"}):
  port.postMessage({type:VERIFY_UPDATE,status:"rollback_available",release:result.release}))
  .catch(()=>port.postMessage({type:VERIFY_UPDATE,status:"failed"})));
});
void isSupported().then(supported=>{
 if(!supported)return;
 const app=initializeApp({
  apiKey:import.meta.env.VITE_FIREBASE_API_KEY || config.apiKey,
  authDomain:import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || config.authDomain,
  projectId:import.meta.env.VITE_FIREBASE_PROJECT_ID || config.projectId,
  messagingSenderId:import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || config.messagingSenderId,
  appId:import.meta.env.VITE_FIREBASE_APP_ID || config.appId,
 });
 onBackgroundMessage(getMessaging(app),payload=>{
  if(payload.data?.type!=="pickup_ready" || !payload.data.event_id)return;
  return self.registration.showNotification("LocalEats pickup update",{
   body:"An order was marked Ready. Open LocalEats to check its current status.",
   icon:"/pwa-icon-192.png",badge:"/notification-badge.png",tag:payload.data.event_id,data:{url:"/"},
  });
 });
}).catch(()=>{/* Push is optional; the authorized API inbox remains available. */});
self.addEventListener("notificationclick",event=>{
 event.notification.close();
 event.waitUntil(self.clients.matchAll({type:"window",includeUncontrolled:true}).then(async clients=>{
  const client=clients.find(c=>new URL(c.url).origin===self.location.origin);
  if(client)return client.focus();
  return self.clients.openWindow("/");
 }));
});
