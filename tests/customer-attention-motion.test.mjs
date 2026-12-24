import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(p,'utf8');
test('only verified unread pickup alerts can activate the decorative bell animation',()=>{
 const app=read('src/App.tsx'),header=read('src/components/CustomerHeaderActions.tsx');
 assert.match(app,/orderAttention=\{customerAccountVerified&&unreadNotificationCount\(notifications\.filter\(n=>n\.type==="order"\),isReadyAcknowledged\)>0\}/);
 assert.match(app,/orderAttention=\{orderAttention&&!dataSaverEnabled&&!isHeaderSearching\}/);
 assert.match(header,/orderAttention&&unreadCount>0\?' le-order-bell-attention'/);
});
test('attention motion is transform-only, bounded and respects reduced motion',()=>{
 const css=read('src/index.css');
 assert.match(css,/@keyframes localeats-order-bell-ring/);
 assert.match(css,/animation: localeats-order-bell-ring 8s 2s ease-in-out 3;/);
 assert.match(css,/animation: localeats-ready-nudge 700ms ease-out 1;/);
 assert.match(css,/@media \(prefers-reduced-motion: no-preference\) \{[\s\S]*?\.le-order-bell-attention/);
});
