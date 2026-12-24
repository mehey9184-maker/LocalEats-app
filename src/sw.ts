/// <reference lib="webworker" />
import {PrecacheController,PrecacheRoute} from "workbox-precaching";
import {registerRoute} from "workbox-routing";
import {CHECK_PAGE_BUILD,freshAppShell,isPageBuildCurrent} from "./services/appUpdate";
import {CUSTOMER_RELEASE} from "./services/customerRelease";
import {VERIFY_UPDATE,verifyPrecachedAssets,installVerifiedApp} from "./services/appUpdateVerify";
import {initializeApp} from "firebase/app";
import {getMessaging,onBackgroundMessage,isSupported} from "firebase/messaging/sw";
import config from "../firebase-applet-config.json";
declare const self:ServiceWorkerGlobalScope & {__WB_MANIFEST:any[]};
const manifest=self.__WB_MANIFEST;
const precache=new PrecacheController();
precache.addToCacheList(manifest);
// Remove only a verified-bad revisioned cache entry so a retry can fetch it again.
const removeInvalid=async(url:string)=>{const key=precache.getCacheKeyForURL(url);if(key)await (await caches.open(precache.strategy.cacheName)).delete(key)};
// Revalidate only root navigations; never cache private API responses.
registerRoute(({request,url,sameOrigin}) => sameOrigin && request.mode === 'navigate' &&
  (url.pathname === '/' || url.pathname === '/index.html'),
  ({request}) => freshAppShell(request,fetch,()=>precache.matchPrecache('/index.html')));
registerRoute(new PrecacheRoute(precache));
// Business reads/writes are network-only: no cached authority or queued order success.
// Reject a bad install before activation; the browser retains the previous active worker.
self.addEventListener("install",event=>event.waitUntil(installVerifiedApp(
  ()=>precache.install(event),()=>verifyPrecachedAssets(manifest,self.location.origin,url=>precache.matchPrecache(url),()=>{},removeInvalid),()=>self.skipWaiting()
)));
self.addEventListener("activate",event=>event.waitUntil(precache.activate(event).then(()=>self.clients.claim())));
// Install already downloads Workbox's revisioned assets. Report actual verification,
// rather than claiming an invented download percentage or caching business data.
self.addEventListener("message",event=>{
 if(event.data?.type===CHECK_PAGE_BUILD&&event.ports[0]){
  event.ports[0].postMessage({type:CHECK_PAGE_BUILD,current:isPageBuildCurrent(event.data.assets,manifest,self.location.origin)});return;
 }
 if(event.data?.type!==VERIFY_UPDATE||!event.ports[0])return;
 const port=event.ports[0];
 port.postMessage({type:VERIFY_UPDATE,status:"release",release:CUSTOMER_RELEASE});
 event.waitUntil(verifyPrecachedAssets(manifest,self.location.origin,url=>precache.matchPrecache(url),
   progress=>port.postMessage({type:VERIFY_UPDATE,status:"progress",...progress}),removeInvalid)
   .then(()=>port.postMessage({type:VERIFY_UPDATE,status:"ready"}))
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
