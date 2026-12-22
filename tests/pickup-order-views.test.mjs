import test from "node:test";
import assert from "node:assert/strict";
import {trackingPickups,historyPickups} from "../src/services/pickupOrderViews.ts";
import {readFileSync} from "node:fs";
const order=(id,status)=>({id,status,delivery_type:"collection",payment_status:"unpaid"});
test("acknowledgment changes only presentation, not status or payment",()=>{
 const rows=[order("pending","pending"),order("ready","ready_for_pickup"),order("other","ready_for_pickup"),order("complete","collected")];
 const ack=id=>id==="ready";
 assert.deepEqual(trackingPickups(rows,ack).map(x=>x.id),["pending","other"]);
 assert.deepEqual(historyPickups(rows,[],ack).map(x=>[x.id,x.status,x.payment_status]),[["ready","ready_for_pickup","unpaid"],["complete","collected","unpaid"]]);
 assert.equal(trackingPickups(rows,ack,"ready").some(x=>x.id==="ready"),true);
 assert.equal(trackingPickups(rows,ack,"ready","ready").some(x=>x.id==="ready"),false);
 assert.equal(trackingPickups(rows,()=>false).some(x=>x.id==="ready"),true);
});
test("older authenticated pages remain accessible; switching order views does not force an extra network request",()=>{
 const recent=[order("ready","ready_for_pickup"),order("done","collected")],older=[order("old","pending"),order("done","collected")];
 assert.deepEqual(historyPickups(recent,older,()=>false).map(x=>x.id),["done","old"]);
 const app=readFileSync("src/App.tsx","utf8");
 assert.match(app,/insidePickupOrders=currentScreen==="order-history"\|\|currentScreen==="order-tracking"/);
 assert.match(app,/if\(insidePickupOrders\)refreshPickupHistory\.current\(\);\s*\}, \[insidePickupOrders\]\)/);
});
test("Got it uses visible in-card feedback without a duplicate blocking toast",()=>{
 const tracking=readFileSync("src/screens/PickupTrackingScreen.tsx","utf8"),reminder=readFileSync("src/hooks/usePickupReadyReminder.ts","utf8");
 assert.match(tracking,/inlineFeedback:true/);
 assert.match(tracking,/Reminder moved to History/);
 assert.match(reminder,/if\(action==="snooze"\|\|!feedback\?\.inlineFeedback\)toast.success/);
});
