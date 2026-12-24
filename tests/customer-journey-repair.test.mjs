import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const app=readFileSync('src/App.tsx','utf8');
const menu=readFileSync('src/components/ShopCard.tsx','utf8').split('export const MenuItemCard')[1];
const checkout=readFileSync('src/components/PickupCheckoutSheet.tsx','utf8');
test('menu item has one native action, with a location recovery callback',()=>{
 assert.match(menu,/onRequestLocation/);
 assert.match(menu,/<button[\s\S]*?onClick=\{handleAction\}/);
 assert.doesNotMatch(menu.slice(menu.indexOf('<motion.div'),menu.indexOf('{/* Food Thumbnail')), /onClick=/);
 assert.match(app,/<MenuItemCard[\s\S]*?onRequestLocation=\{onRequestLocation\}/);
 assert.match(app,/showConfirm\("Check pickup location"[\s\S]*?requestLocation\(true\)/);
});
test('store displays retry guidance and paused availability, no invented distance',()=>{
 assert.match(app,/locationIssue=\{locationIssue\}/);
 assert.match(app,/locationIssue \|\| "Allow your real location/);
 assert.match(app,/!pickupOrderingEnabled\(\).*Ordering paused/);
});
test('unavailable checkout quote never labels a button Place order',()=>{
 assert.match(checkout,/p\.quote\?p\.canSubmit\?"Place order/);
 assert.match(checkout,/"Ordering unavailable"/);
});
