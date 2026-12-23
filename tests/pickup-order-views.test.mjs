import test from "node:test";
import assert from "node:assert/strict";
import {trackingPickups,historyPickups,pickupAttentionCount} from "../src/services/pickupOrderViews.ts";
import {readFileSync} from "node:fs";
const order=(id,status)=>({id,status,delivery_type:"collection",payment_status:"unpaid"});
test("acknowledged Ready stays active until authoritative collection; payment remains separate",()=>{
 const rows=[order("pending","pending"),order("ready","ready_for_pickup"),order("other","ready_for_pickup"),order("complete","collected")];
 const ack=id=>id==="ready";
 assert.deepEqual(trackingPickups(rows).map(x=>x.id),["pending","ready","other"]);
 assert.equal(pickupAttentionCount(rows,ack),2);
 assert.deepEqual(historyPickups(rows,[]).map(x=>[x.id,x.status,x.payment_status]),[["complete","collected","unpaid"]]);
 const paid=rows.map(o=>o.id==="ready"?{...o,payment_status:"paid"}:o);
 assert.ok(trackingPickups(paid).some(o=>o.id==="ready"));
 assert.ok(!historyPickups(paid,[]).some(o=>o.id==="ready"));
 const collected=paid.map(o=>o.id==="ready"?{...o,status:"collected"}:o);
 assert.deepEqual(trackingPickups(collected).map(o=>o.id),["pending","other"]);
 assert.ok(historyPickups(collected,[]).some(o=>o.id==="ready"&&o.status==="collected"));
 assert.equal(rows[1].payment_status,"unpaid");
});
test("a stale older page cannot put a still-active recent pickup in History",()=>{
 const recent=[order("a","ready_for_pickup")],older=[order("a","collected"),order("old","pending")];
 assert.deepEqual(historyPickups(recent,older).map(o=>o.id),["old"]);
});
test("older authenticated pages remain accessible; switching order views does not force an extra network request",()=>{
 const recent=[order("ready","ready_for_pickup"),order("done","collected")],older=[order("old","pending"),order("done","collected")];
 assert.deepEqual(historyPickups(recent,older).map(x=>x.id),["done","old"]);
 const app=readFileSync("src/App.tsx","utf8");
 assert.match(app,/insidePickupOrders=currentScreen==="order-history"\|\|currentScreen==="order-tracking"/);
 assert.match(app,/if\(insidePickupOrders\)refreshPickupHistory\.current\(\);\s*\}, \[insidePickupOrders\]\)/);
});
test("Got it uses visible in-card feedback without a duplicate blocking toast",()=>{
 const tracking=readFileSync("src/screens/PickupTrackingScreen.tsx","utf8"),reminder=readFileSync("src/hooks/usePickupReadyReminder.ts","utf8");
 assert.match(tracking,/inlineFeedback:true/);
 assert.match(tracking,/Reminder hidden. Your pickup is still in Tracking/);
 assert.match(reminder,/if\(action==="snooze"\|\|!feedback\?\.inlineFeedback\)toast.success/);
});
