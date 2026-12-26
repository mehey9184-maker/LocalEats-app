/* LocalEats customer background FCM worker.
 * Separate SW scope from the PWA's application service worker.
 * Firebase Web app identifiers below are PUBLIC config, never admin credentials.
 */
self.addEventListener('notificationclick', event => {
  event.notification.close();
  // The payload never determines a navigation URL or order identity.
  const destination = new URL('/', self.location.origin);
  const pickup = event.notification.data?.type === 'pickup_ready';
  if (pickup) destination.searchParams.set('pickupAlert','1');
  event.waitUntil((async () => {
    const pages = await clients.matchAll({type:'window',includeUncontrolled:true});
    const match = pages.find(page => new URL(page.url).origin === self.location.origin);
    if (match) {
      await match.focus();
      if (event.notification.data?.type === 'pickup_ready') {
        match.postMessage({type:'localeats-pickup-open'});
      }
      return;
    }
    await clients.openWindow(destination.href);
  })());
});

importScripts('https://www.gstatic.com/firebasejs/10.12.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.12.0/firebase-messaging-compat.js');
firebase.initializeApp({"apiKey":"AIzaSyB8aAWQbB1BrNI8KLmuD0pOarK3F7oKNv0","authDomain":"localeats-5e26e.firebaseapp.com","projectId":"localeats-5e26e","storageBucket":"localeats-5e26e.firebasestorage.app","messagingSenderId":"281496568360","appId":"1:281496568360:web:da3ff1fc40b9fb29e1188a"});
// Initialize the FCM SDK for subscription maintenance and foreground messages.
firebase.messaging();
// FCM's onBackgroundMessage is skipped whenever any window is classified
// visible. Route our authenticated data-only Ready message through the actual
// PushEvent, as on Merchant, so that Android's background classification
// cannot suppress the system notification. Notification payloads stay SDK-owned.
self.addEventListener('push', event => {
  let payload;
  try { payload=event.data?.json(); } catch { return; }
  if (!payload || payload.from !== '281496568360') return;
  if (payload.notification) return;
  if (payload.data?.type !== 'pickup_ready') return;
  const eventId=payload.data.event_id;
  if (typeof eventId !== 'string' || !eventId.trim()) return;
  event.waitUntil((async()=>{if(await matchesPickupBinding(payload.data?.pickup_binding))await showPickupReady(eventId,payload.data);})());
});
// A provider-accepted message can arrive after logout/opt-out. Require the
// current opaque binding immediately before showing it, failing closed on old
// unbound payloads, missing storage or cache errors.
async function matchesPickupBinding(binding){
 if(typeof binding!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(binding)||!self.caches)return false;
 try{const item=await self.caches.match(new URL('/__localeats-customer-alert-binding',self.location.origin),{cacheName:'localeats-customer-alert-binding-v1'});return !!item&&await item.text()===binding;}catch{return false;}
}
// Use a one-way digest for a stable order tag: never expose the raw order ID
// in the system notification or its click data. Older browsers fall back to
// the already deduplicated event tag.
async function pickupNotificationTag(eventId,orderId) {
  if(typeof orderId==='string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(orderId) && self.crypto?.subtle) {
    try {
      const digest=await self.crypto.subtle.digest('SHA-256',new TextEncoder().encode(orderId.toLowerCase()));
      return 'localeats-pickup-order-'+Array.from(new Uint8Array(digest)).map(b=>b.toString(16).padStart(2,'0')).join('').slice(0,32);
    } catch { /* Keep event-tag fallback. */ }
  }
  return 'localeats-pickup-'+eventId.slice(0,80);
}
async function showPickupReady(eventId,data) {
  const shop=shopPushName(data?.shop_name);
  return showBrandedShopPush('LocalEats · Ready for pickup', {
    body:shop?shop+' · Pay at the shop. Tap to view.':'Pay at the shop. Tap to view your order.',
    icon:'/pwa-icon-192.png',badge:'/notification-badge.png',
    tag:await pickupNotificationTag(eventId,data?.order_id),renotify:false,
    actions:[{action:'view_pickup',title:'View pickup'}],
    data:{type:'pickup_ready'},
  },data);
}

// Only an approved, versioned image in LocalEats' own media account.
// Missing/unsupported photos leave a clear text notification, not a broken card.
function shopPushName(value) {
  if(typeof value!=='string'||/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/u.test(value))return '';
  const name=value.trim();
  return name && [...name].length<=48 ? name : '';
}
function shopPushCover(value) {
  if(self.navigator?.connection?.saveData===true||typeof value!=='string'||value.length>320)return undefined;
  return /^https:\/\/res\.cloudinary\.com\/qar6mljr\/image\/upload\/w_400,q_auto,f_auto\/v[0-9]{1,14}\/(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_.-]+\.(?:jpg|jpeg|png|webp|avif)$/i.test(value)?value:undefined;
}
async function notificationDataSaver(){
  if(self.navigator?.connection?.saveData===true)return true;
  if(!self.caches)return false;
  const read=async()=>{try{
    const setting=await self.caches.match(new URL('/__localeats-notification-data-saver',self.location.origin),{cacheName:'localeats-notification-settings-v1'});
    return setting?await setting.text()==='true':false;
  }catch{return true}};
  // Cache failures/slow devices fall back to text, not delayed order alerts.
  if(typeof self.setTimeout!=='function')return read();
  let timer;try{return await Promise.race([read(),new Promise(resolve=>{timer=self.setTimeout(()=>resolve(true),250)})])}
  finally{if(timer!==undefined)self.clearTimeout(timer)}
}
async function showBrandedShopPush(title,options,data) {
  const image=shopPushCover(data?.shop_cover_url);
  if(image && !(await notificationDataSaver())){
    try { if(!await matchesPickupBinding(data?.pickup_binding))return;await self.registration.showNotification(title,{...options,image});return; }
    catch { /* The system may not support expanded image notifications. */ }
  }
  try { if(!await matchesPickupBinding(data?.pickup_binding))return;return await self.registration.showNotification(title,options); }
  catch(error) {
    if(!options.actions?.length)throw error;
    const {actions,...plain}=options;
    if(await matchesPickupBinding(data?.pickup_binding))return self.registration.showNotification(title,plain);
  }
}
