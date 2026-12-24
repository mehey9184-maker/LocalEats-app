import assert from "node:assert/strict";
import test from "node:test";
import {pickupReminderDue,schedulePickupReminder} from "../src/services/pickupReminder.ts";
import {mealReviewDue,verifyMealReviewPrompt,acceptMealReviewResult} from "../src/services/pickupMealReview.ts";
const minute=60_000, t=1_800_000_000_000;
const prompt=(offset)=>({order_id:"synthetic-pickup",restaurant_name:"Fixture restaurant",collected_at:new Date(t).toISOString(),available_at:new Date(t+offset*minute).toISOString()});
test("Ready reminder starts at 10 minutes exactly and remains one-shot",()=>{
 assert.equal(pickupReminderDue({},t,t+10*minute-1),false);
 assert.equal(pickupReminderDue({},t,t+10*minute),true);
 assert.equal(pickupReminderDue({acknowledged:true},t,t+10*minute),false);
 assert.equal(pickupReminderDue({automaticShown:true},t,t+11*minute),false);
 assert.equal(pickupReminderDue({},t,t+60*minute),false);
 assert.equal(pickupReminderDue({},undefined,t+60*minute),false);
 const snooze=schedulePickupReminder(t+11*minute);
 assert.equal(pickupReminderDue(snooze,t,t+21*minute-1),false);
 assert.equal(pickupReminderDue(snooze,t,t+21*minute),true);
});
test("rating is eligible at 15 minutes only when the authoritative server agrees",()=>{
 const newPrompt=verifyMealReviewPrompt(prompt(15));
 assert.equal(mealReviewDue(newPrompt,t+15*minute-1),false);
 assert.equal(mealReviewDue(newPrompt,t+15*minute),true);
 const oldPrompt=verifyMealReviewPrompt(prompt(20));
 assert.equal(mealReviewDue(oldPrompt,t+15*minute),false);
 assert.equal(mealReviewDue(oldPrompt,t+20*minute),true);
 assert.throws(()=>verifyMealReviewPrompt(prompt(14)),/could not be verified/);
 assert.equal(mealReviewDue(null,t+100*minute),false);
});
test("Later uses authoritative returned time and Skip/Submit stay terminal",()=>{
 const initial=verifyMealReviewPrompt(prompt(15));
 const available_at=new Date(t+75*minute).toISOString();
 const result=acceptMealReviewResult({status:"later",available_at},{action:"later"});
 const later=verifyMealReviewPrompt({...initial,available_at:result.available_at});
 assert.equal(mealReviewDue(later,t+75*minute-1),false);
 assert.equal(mealReviewDue(later,t+75*minute),true);
 assert.deepEqual(acceptMealReviewResult({status:"skipped",available_at:null},{action:"skip"}),{status:"skipped",available_at:null});
 assert.deepEqual(acceptMealReviewResult({status:"submitted",available_at:null},{action:"submit",rating:4}),{status:"submitted",available_at:null});
});
