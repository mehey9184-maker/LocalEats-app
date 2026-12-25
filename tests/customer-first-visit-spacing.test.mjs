import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const app=readFileSync('src/App.tsx','utf8');
const store=app.slice(app.indexOf('function StoreInfoScreen('));
test('guest browse does not show order notification permission card before sign-in',()=>{
 assert.match(app,/\{session && !orderAlertsDisabled && pickupAttentionCount > 0 && \(notificationPermissionStatus !== "granted" \|\| \(pushRegistrationAvailable&&!pushRegistrationConfirmed\)\) && notificationPermissionStatus !== "unsupported" && !notificationBannerDismissed && \(/);
});
test('menu is above optional account and install invitations, preserving actions',()=>{
 const menuTab=store.slice(store.indexOf('{activeTab === "menu" && ('),store.indexOf('{activeTab === "reviews" && ('));
 assert.ok(menuTab.indexOf('itemsUnderCategory')<menuTab.indexOf('Create an account'));
 assert.ok(menuTab.indexOf('Create an account')<menuTab.indexOf('{installOffer}'));
 assert.match(menuTab,/\{!session && <p[^>]+>Browsing as guest/);
 assert.doesNotMatch(menuTab,/Sign up for rewards/);
 const actions=readFileSync('src/components/StoreMenuActions.tsx','utf8');
 assert.match(store,/<StoreMenuActions/);
 for(const action of ['Directions','Menu help','Share Menu'])assert.match(actions,new RegExp(action));
 assert.match(actions,/grid grid-cols-3/);
});

test('signed-in optional alerts follow shop list; active pickups preserve recovery',()=>{
 assert.ok(app.indexOf('pickupAttentionCount > 0 && (notificationPermissionStatus')<app.indexOf('{homeSkeletonVisible ? <CatalogLoadingCard /> : renderedShopList}'));
 assert.ok(app.indexOf('pickupAttentionCount === 0 && (notificationPermissionStatus')>app.indexOf('{homeSkeletonVisible ? <CatalogLoadingCard /> : renderedShopList}'));
});
test('Discover shares neutral skeleton and location directions appear once',()=>{
 assert.match(app,/Suspense fallback=\{<ScreenSkeleton label="Loading meals…"/);
 assert.match(readFileSync('src/screens/DiscoverMealsScreen.tsx','utf8'),/<ScreenSkeleton label="Loading meals…"/);
 assert.equal((store.match(/storeDirectionsUrl\(shop\)/g)||[]).length,1);
 assert.match(readFileSync("src/services/storefrontTools.ts","utf8"),/google\.com\/maps\/dir/);
 assert.doesNotMatch(store,/Get Directions/);
});
