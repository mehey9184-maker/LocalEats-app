import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
test('local acknowledgement works for a previously verified same-account Ready pickup during refresh, never mutates another order',async()=>{
 const {canAcknowledgeReadyPickup}=await import('../src/services/pickupReminder.ts');
 const ready={id:'a',user_id:'owner',status:'ready_for_pickup',delivery_type:'collection'};
 const history={userId:'owner',orders:[ready],refreshing:true,error:true};
 assert.equal(canAcknowledgeReadyPickup('owner',history,'a'),true);
 assert.equal(canAcknowledgeReadyPickup('different',history,'a'),false);
 assert.equal(canAcknowledgeReadyPickup('owner',history,'b'),false);
 assert.equal(canAcknowledgeReadyPickup('owner',{...history,orders:[{...ready,status:'collected'}]},'a'),false);
});
test('tracking displays durable inline Got it feedback and identifies the next active pickup',()=>{
 const tracking=readFileSync('src/screens/PickupTrackingScreen.tsx','utf8'),app=readFileSync('src/App.tsx','utf8'),mini=readFileSync('src/components/ActiveOrderMiniTracker.tsx','utf8');
 assert.match(tracking,/Got it/);assert.match(tracking,/Reminder hidden/);assert.match(tracking,/aria-live="polite"/);
 assert.match(app,/isReadyAcknowledged=\{isReadyAcknowledged\}/);
 assert.match(mini,/activeOrder\.id\)\.slice\(0,8\)/);
});
