import test from "node:test";
import assert from "node:assert/strict";
import {createNotificationInbox,unreadNotificationCount} from "../src/services/notificationInbox.ts";
import {readFileSync} from "node:fs";
const store=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)}};
const event=(id,orderId=id)=>({id,orderId,type:"order",title:"Ready",message:"",timestamp:123,read:false});
test("opening an inbox survives an authoritative refresh and browser restart without hiding new events",()=>{
 const storage=store(),inbox=createNotificationInbox(storage);
 inbox.mark("a",["one"],"read");
 assert.deepEqual(inbox.reconcile("a",[event("one"),event("two")]).map(x=>x.read),[true,false]);
 assert.deepEqual(createNotificationInbox(storage).reconcile("a",[event("one"),event("three")]).map(x=>x.read),[true,false]);
 assert.equal(createNotificationInbox(storage).reconcile("b",[event("one")])[0].read,false);
});
test("deletion survives refresh but does not dismiss a different event or mutate order state",()=>{
 const storage=store(),inbox=createNotificationInbox(storage);
 inbox.mark("a",["one"],"deleted");
 inbox.mark("a",["one"],"read");
 assert.deepEqual(createNotificationInbox(storage).reconcile("a",[event("one","order"),event("two","order")]).map(n=>n.id),["two"]);
});
test("private mode fallback works without crossing accounts",()=>{
 const inbox=createNotificationInbox({getItem(){throw Error()},setItem(){throw Error()}});
 inbox.mark("a",["one"],"read");
 assert.equal(inbox.reconcile("a",[event("one")])[0].read,true);
 assert.equal(inbox.reconcile("b",[event("one")])[0].read,false);
});
test("notification badge counts only new events, not already acknowledged pickup reminders",()=>{
 assert.equal(unreadNotificationCount([{...event("read"),read:true},event("ack"),event("new")],id=>id==="ack"),1);
});
test("live UI uses account-scoped reconciliation and a calm, separate order counter",()=>{
 const app=readFileSync("src/App.tsx","utf8"),nav=readFileSync("src/components/BottomNavigation.tsx","utf8");
 assert.match(app,/notificationInbox\.reconcile\(historyUserId/);
 assert.match(app,/currentScreen !== "notifications"[\s\S]{0,800}notificationInbox\.mark/);
 assert.match(app,/trackingPickups\(currentPickupTracking\?\.orders/);
 assert.match(app,/currentPickupTracking = useMemo\(\(\)=>currentPickupHistory\?\{\.\.\.currentPickupHistory,orders:currentPickupHistory\.trackingOrders/);
 assert.match(nav,/aria-label=\{activeOrdersCount>0/);
 assert.doesNotMatch(nav,/bg-orange-400 opacity-30/);
});
