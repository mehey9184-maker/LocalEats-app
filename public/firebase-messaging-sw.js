/* LocalEats customer background FCM worker.
 * Separate SW scope from the PWA's application service worker.
 * Firebase Web app identifiers below are PUBLIC config, never admin credentials.
 */
self.addEventListener('notificationclick', event => {
  event.notification.close();
  // Never navigate to a URL supplied inside an untrusted push payload.
  const destination = new URL('/', self.location.origin).href;
  event.waitUntil((async () => {
    const pages = await clients.matchAll({type:'window',includeUncontrolled:true});
    const match = pages.find(page => new URL(page.url).origin === self.location.origin);
    if (match) {
      await match.focus();
      if (event.notification.data?.type === 'pickup_ready') {
        match.postMessage({type:'localeats-pickup-ready'});
      }
      return;
    }
    await clients.openWindow(destination);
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
  event.waitUntil(showPickupReady(eventId));
});
function showPickupReady(eventId) {
  return self.registration.showNotification('Your kota is ready for collection', {
    body:'Open LocalEats to check your order. Pay at the shop before collection.',
    icon:'/notification-icon.png',badge:'/notification-badge.png',
    tag:'localeats-pickup-'+eventId.slice(0,80),renotify:false,
    data:{type:'pickup_ready'},
  });
}
