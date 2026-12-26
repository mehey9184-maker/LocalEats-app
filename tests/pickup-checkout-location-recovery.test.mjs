import test from 'node:test';
import assert from 'node:assert/strict';
import * as quality from '../src/services/pickupLocationQuality.ts';
import * as errors from '../src/services/pickupLocationFailure.ts';
import {PickupApiError} from '../src/pickup/client.ts';

const now=1234567, location={lat:-26.024,lng:27.92,accuracy:292,observedAt:now-1000};
const message=(options={})=>quality.pickupCheckoutLocationIssue({location,locationIssue:null,catalogCurrent:true,shop:{distance:1.2},now,...options});
test('checkout preserves the actual denied, expired or missing location explanation even while catalog refreshes',()=>{
 assert.match(message({location:null,locationIssue:'Location access denied. Allow location in settings, then check again.',catalogCurrent:false,shop:undefined}),/Location access denied.*settings.*basket is saved/i);
 assert.match(message({location:null,locationIssue:null}),/Check your location.*basket is saved/i);
 assert.match(message({location:{...location,observedAt:now-120001}}),/Location expired.*basket is saved/i);
});
test('checkout distinguishes outside, uncertain, verifying, absent shop and qualified location',()=>{
 assert.match(message({shop:{distance:5.1}}),/more than 4 km.*closer.*basket is saved/i);
 assert.match(message({shop:{distance:undefined}}),/can.t confirm.*within 4 km.*check.*basket is saved/i);
 assert.match(message({catalogCurrent:false,shop:undefined}),/verif.*location.*basket is saved/i);
 assert.equal(message({shop:undefined}),null);
 assert.equal(message(),null);
});
test('only authoritative pickup errors receive location and merchant-specific explanations',()=>{
 const make=(code,contract=true)=>new PickupApiError(422,code,code,contract);
 assert.match(errors.pickupCheckoutErrorMessage(make('OUTSIDE_PICKUP_RADIUS'),'Unknown'),/more than 4 km.*closer/i);
 assert.match(errors.pickupCheckoutErrorMessage(make('OUTSIDE_PICKUP_PILOT'),'Unknown'),/pilot area.*browse/i);
 assert.match(errors.pickupCheckoutErrorMessage(make('SHOP_UNAVAILABLE'),'Unknown'),/shop.*not accepting.*browse/i);
 assert.equal(errors.pickupCheckoutErrorMessage(make('OUTSIDE_PICKUP_RADIUS',false),'Unknown'),'OUTSIDE_PICKUP_RADIUS');
 assert.equal(errors.pickupCheckoutErrorMessage(new Error('Unconfirmed transport'), 'Unknown'),'Unconfirmed transport');
});
