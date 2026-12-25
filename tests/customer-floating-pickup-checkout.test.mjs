import test from "node:test";import assert from "node:assert/strict";import{readFileSync}from"node:fs";
const c=readFileSync("src/screens/CheckoutScreen.tsx","utf8"),a=readFileSync("src/App.tsx","utf8");
test("pickup checkout uses a focused floating sheet and keeps the browsing background",()=>{
 assert.match(c,/PickupCheckoutSheet/);assert.match(c,/confirmedPickup/);assert.match(a,/checkoutBackground/);
 assert.match(a,/onConfirm=\{\(\) => \{setCurrentScreen\(checkoutRecoveryOnly\?"order-tracking":"home"\);setCheckoutRecoveryOnly\(false\);\}\}/);
 assert.doesNotMatch(a,/onConfirm=\{\(\) => \{setOrderAgainEnabled\(true\)/);
});
test("success animation begins only after verified order response and owns one completion",()=>{
 const submit=c.slice(c.indexOf("const submitReviewedPickup"),c.indexOf("const orderingEnabled = pickupOrderingEnabled();"));
 assert.match(submit,/const verifiedOrder = await submitPickupQuote[\s\S]*setConfirmedPickup/);
 assert.match(c,/completionRef/);assert.doesNotMatch(c,/setTimeout\(finishVerifiedPickup/);assert.match(c,/onDone=\{\(\)=>void finishVerifiedPickup\(\)\}/);
 assert.doesNotMatch(submit.slice(submit.indexOf("} catch (error)")),/setConfirmedPickup/);
});
