import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
const s=readFileSync('src/screens/CheckoutScreen.tsx','utf8'),sheet=readFileSync('src/components/PickupCheckoutSheet.tsx','utf8');
test("first checkout page combines payment and contact, then checks the server quote automatically",()=>{
 const proceed=s.slice(s.indexOf('const handleNextToStep2'),s.indexOf('const [userOrderCount'));
 assert.match(proceed,/setCurrentStep\(3\)/);
 assert.match(proceed,/reviewPickupQuote\(\)/);
 assert.doesNotMatch(proceed,/setCurrentStep\(2\)/);
 assert.match(sheet,/Pay at the shop[\s\S]*?Review order/);
});
test("one final affirmative click specifies quoted amount and success follows only verified submission",()=>{
 assert.match(sheet,/"Place order · "\+money\(p.quote.total_minor\/100\)/);
 assert.doesNotMatch(s,/I agree to the quoted total\.<\/label>/);
 const actual=s.slice(s.indexOf('const submitReviewedPickup'),s.indexOf('const orderingEnabled = pickupOrderingEnabled();'));
 assert.match(actual,/await submitPickupQuote\(retry \? null : pickupQuote\);[\s\S]*?Order sent/);
 assert.match(actual,/!canSubmitPickup/);
 assert.match(actual,/quoteLock\.current/);
});
