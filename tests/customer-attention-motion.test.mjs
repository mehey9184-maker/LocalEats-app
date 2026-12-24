import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(p,'utf8');
test('only verified unread pickup alerts can activate the decorative bell animation',()=>{
 const app=read('src/App.tsx'),header=read('src/components/CustomerHeaderActions.tsx');
 assert.match(app,/orderAttentionKey=\{customerAccountVerified\?latestUnreadPickupEventId\(notifications,isReadyAcknowledged\):undefined\}/);
 assert.match(app,/orderAttentionKey=\{!dataSaverEnabled&&!isHeaderSearching\?orderAttentionKey:undefined\}/);
 assert.match(header,/orderAttentionKey&&unreadCount>0\?' le-order-bell-attention'/);
});
test('attention motion repeats on a quiet three-second cycle and respects reduced motion',()=>{
 const css=read('src/index.css');
 assert.match(css,/@keyframes localeats-order-bell-ring/);
 assert.match(css,/animation: localeats-order-bell-ring 3s 1s ease-in-out infinite;/);
 assert.match(css,/animation: localeats-ready-nudge 700ms ease-out 1;/);
 assert.match(css,/@media \(prefers-reduced-motion: no-preference\) \{[\s\S]*?\.le-order-bell-attention/);
});
test('a new order event can restart attention while repeated reads and promos cannot',async()=>{
 const inbox=await import('../src/services/notificationInbox.ts');
 assert.equal(typeof inbox.latestUnreadPickupEventId,'function');
 const older={id:'first',type:'order',read:false,orderId:'one',timestamp:1};
 const newer={id:'second',type:'order',read:false,orderId:'two',timestamp:2};
 const promo={id:'promo',type:'promo',read:false,timestamp:3};
 const ack=()=>false;
 assert.equal(inbox.latestUnreadPickupEventId([older,promo],ack),'first');
 assert.equal(inbox.latestUnreadPickupEventId([older,newer,promo],ack),'second');
 assert.equal(inbox.latestUnreadPickupEventId([promo,newer,older],ack),'second');
 assert.equal(inbox.latestUnreadPickupEventId([newer],id=>id==='two'),undefined);
 assert.equal(inbox.latestUnreadPickupEventId([{...newer,read:true},promo],ack),undefined);
});
