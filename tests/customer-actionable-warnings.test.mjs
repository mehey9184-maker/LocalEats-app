import test from "node:test";
import assert from "node:assert/strict";
import * as guidance from "../src/services/shopCardTrustState.ts";
const late=new Date("2026-12-22T21:12:00Z");
const shop={outsidePickupArea:false,locationUnknown:false,notAcceptingOrders:true,isOpen:false,openingTime:"08:00",closingTime:"22:00"};
test("effective unavailable after listed closing explains hours, not a mysterious order block",()=>{
 const result=guidance.shopWarningGuidance(shop,late);assert.equal(result.availability.title,"Closed now");assert.match(result.availability.detail,/08:00/);assert.match(result.availability.detail,/check/i);
});
test("unavailable during listed hours or missing hours never promises opening",()=>{
 for(const s of [{...shop,openingTime:"00:00",closingTime:"23:59"},{...shop,openingTime:null},{...shop,storedActive:false}]){const result=guidance.shopWarningGuidance(s,late);assert.equal(result.availability.title,"Pickup unavailable");assert.match(result.availability.detail,/another shop|check later/i);}
});
test("GPS and distance guidance remain independent of availability",()=>{
 const a=guidance.shopWarningGuidance({...shop,locationUnknown:true},late);assert.match(a.location.detail,/location.*check/i);assert.equal(a.availability.title,"Closed now");
 const b=guidance.shopWarningGuidance({...shop,outsidePickupArea:true},late);assert.match(b.location.detail,/4 km/);assert.match(b.location.detail,/choose/i);
});
