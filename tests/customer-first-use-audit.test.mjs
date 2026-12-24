import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(p,'utf8');
const app=read('src/App.tsx');
test('location denial is isolated from live catalog loading and explicit catalog retry does not prompt GPS',()=>{
 const block=app.slice(app.indexOf('const requestLocation ='),app.indexOf('  useEffect(() => {',app.indexOf('const requestLocation =')));
 assert.match(block,/setLocationIssue\(/);
 assert.doesNotMatch(block,/setFetchError\(|setLoadingShops\(/);
 const retry=app.slice(app.indexOf('const reloadPickupShops ='),app.indexOf('  useEffect(() => {',app.indexOf('const reloadPickupShops =')));
 assert.doesNotMatch(retry,/requestLocation\(/);
 assert.match(app,/permissions\.query\(\{name:"geolocation"\}\)/);
 assert.match(app,/permission\.state==="granted"/);
});
test('no OneSignal auto-subscribe SDK on first visit; Firebase explicit order alert path retained',()=>{
 assert.doesNotMatch(read('index.html'),/OneSignal\.init|OneSignalSDK\.page\.js/);
 assert.match(app,/subscribeToPushNotifications/);
 assert.match(app,/CustomerPostOrderPushPrompt/);
});
test('signup draft does not become guest profile; settings and support use identity-scoped profile',()=>{
 const entry=app.slice(app.indexOf('<SignUpScreen'),app.indexOf('<LoginScreen'));
 assert.doesNotMatch(entry,/setUserProfile/);
 assert.match(app,/signupData=\{signupDraft\.current/);
 assert.match(app,/userProfile=\{visibleCustomerProfile\}/);
 assert.match(read('src/screens/SettingsScreen.tsx'),/Browsing as guest/);
});
test('login provides one create-account route and supported authentication only',()=>{
 const login=read('src/screens/auth/LoginScreen.tsx');
 assert.match(login,/onBack\?/);
 assert.doesNotMatch(login,/id="apple-oauth-btn"|Fingerprint \/ Face ID sign-in is coming soon/);
 assert.match(login,/supabase\.auth\.signInWithPassword/);
 assert.match(login,/id="google-oauth-btn"/);
});
test('small screen map guide no longer overlays list actions and icon controls are named',()=>{
 assert.match(read('src/components/AppHelp.tsx'),/bottom-\[92px\].*hidden md:flex/);
 assert.match(app,/aria-label="Map filters"/);
 assert.match(app,/aria-label="Check location"/);
});
test('unavailable reviews hide filters and writing controls; privacy tabs wrap',()=>{
 assert.match(app,/!tableMissing && !loadingReviews && reviews\.length > 0/);
 assert.match(app,/!tableMissing && !loadingReviews && session\?\.user\?\.id/);
 const privacy=read('src/components/PopiaLegalDrawer.tsx');
 assert.match(privacy,/flex flex-wrap border-b/);
 assert.match(privacy,/bg-white dark:bg-slate-900/);
});

test('a guest Settings render never presents abandoned profile details or logout',async()=>{
 const [{build},{createRequire},React,{renderToStaticMarkup}]=await Promise.all([import('esbuild'),import('node:module'),import('react'),import('react-dom/server')]);
 const built=await build({entryPoints:['src/screens/SettingsScreen.tsx'],bundle:true,write:false,format:'cjs',platform:'node',packages:'external'});
 const mod={exports:{}};new Function('require','module','exports',built.outputFiles[0].text)(createRequire(import.meta.url),mod,mod.exports);
 const {SettingsScreen}=mod.exports;
 const base={userProfile:{fullName:'Abandoned signup',email:'draft@example.invalid',role:'user'},onBack:()=>{},onLogout:()=>{},onProfile:()=>{},onOrderHistory:()=>{}};
 const guest=renderToStaticMarkup(React.createElement(SettingsScreen,{...base,signedIn:false}));
 assert.match(guest,/Browsing as guest/);
 assert.doesNotMatch(guest,/Abandoned signup|draft@example.invalid|Log Out/);
 const member=renderToStaticMarkup(React.createElement(SettingsScreen,{...base,signedIn:true,userProfile:{fullName:'Verified Customer',email:'account@example.invalid',role:'user'}}));
 assert.match(member,/Verified Customer/);assert.match(member,/Log Out/);
});


test('guest Settings and reconnect never run a hidden legacy database heartbeat',()=>{
 assert.match(app,/useNetworkHeartbeat\(15000, false\)/);
 const online=app.slice(app.indexOf('const handleOnline ='),app.indexOf('const handleOffline ='));
 assert.doesNotMatch(online,/runHeartbeatPing\(/);
 assert.match(online,/fetchShopsData\(/);
});


test('Home reports the catalog result instead of polling legacy Firestore health',()=>{
 assert.doesNotMatch(app,/<SystemStatusIndicator/);
 assert.match(app,/<CatalogRecoveryActionCard/);
 assert.match(app,/setFetchError\(/);
});
