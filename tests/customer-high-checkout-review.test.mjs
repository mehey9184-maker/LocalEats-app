import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const app=readFileSync("src/App.tsx","utf8");
const checkout=readFileSync("src/screens/CheckoutScreen.tsx","utf8");
const sheet=readFileSync("src/components/PickupCheckoutSheet.tsx","utf8");
test("storefront cannot offer a free-standing review write",()=>{
 assert.doesNotMatch(app,/FirestoreService\.addReview/);
 assert.doesNotMatch(app,/Write Review/);
 assert.match(app,/Reviews are available after collection/);
 assert.match(app,/FirestoreService\.getReviewsForShop/);
});
test("checkout does not infer or silently change payment choice",()=>{
 assert.doesNotMatch(checkout,/cash_trust|cached_orders|supabase\s*\.from|setPaymentMethod\("card_machine"\)/);
 assert.match(sheet,/Payment availability is checked/);
 assert.match(checkout,/pickupQuote\?\.quote\.can_submit === true/);
});
test("manual recovery action is distinct from exact prior request retry",()=>{
 assert.match(sheet,/Check Orders/);
 assert.match(sheet,/contact support/);
 assert.match(sheet,/manualRecovery/);
});
