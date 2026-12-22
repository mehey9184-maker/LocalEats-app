import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
const s=readFileSync('src/screens/CheckoutScreen.tsx','utf8');
test("first checkout page combines payment and contact, then checks the server quote automatically",()=>{
 const proceed=s.slice(s.indexOf('const handleNextToStep2'),s.indexOf('const handleNextToStep3'));
 assert.match(proceed,/setCurrentStep\(3\)/);
 assert.match(proceed,/reviewPickupQuote\(\)/);
 assert.doesNotMatch(proceed,/setCurrentStep\(2\)/);
 assert.match(s,/Pay at the shop[\s\S]*?Review pickup quote/);
});
test("one final affirmative click specifies quoted amount and success follows only verified submission",()=>{
 assert.match(s,/Place pickup order · R /);
 assert.doesNotMatch(s,/I agree to the quoted total\.<\/label>/);
 const actual=s.slice(s.indexOf('const submitReviewedPickup'),s.indexOf('const orderingEnabled = pickupOrderingEnabled();'));
 assert.match(actual,/await submitPickupQuote\(retry \? null : pickupQuote\);[\s\S]*?Order sent/);
 assert.match(actual,/!canSubmitPickup/);
 assert.match(actual,/quoteLock\.current/);
});
