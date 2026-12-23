import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const sw=readFileSync('src/sw.ts','utf8');
const app=readFileSync('src/App.tsx','utf8');
test('Customer navigation revalidates HTML ahead of Workbox cache; API requests stay outside shell',async()=>{
 assert.match(sw,/registerRoute\(/);
 assert.ok(sw.indexOf('registerRoute(')<sw.indexOf('registerRoute(new PrecacheRoute(precache))'));
 assert.equal((sw.match(/self\.__WB_MANIFEST/g)||[]).length,1,'Workbox injection point is unique');
 assert.match(sw,/request\.mode === 'navigate'/);
 assert.match(sw,/url\.pathname === '\/' \|\| url\.pathname === '\/index\.html'/);
 const {freshAppShell}=await import('../src/services/appUpdate.ts');
 const request=new Request('https://customer.example/');
 const latest=new Response('fresh'),offline=new Response('cached'),forbidden=new Response('forbidden',{status:403});
 let reads=0;
 assert.equal(await freshAppShell(request,async(req,init)=>{assert.equal(req,request);assert.equal(init.cache,'no-cache');return latest},async()=>{reads++;return offline}),latest);
 assert.equal(reads,0);
 assert.equal(await freshAppShell(request,async()=>{throw Error('offline')},async()=>offline),offline);
 assert.equal(await freshAppShell(request,async()=>forbidden,async()=>offline),forbidden);
});
test('one native install manifest uses real square icons and stable root identity',()=>{
 const doc=readFileSync('index.html','utf8');
 assert.doesNotMatch(doc,/rel="manifest"/,'VitePWA injects the one canonical manifest');
 const manifest=JSON.parse(readFileSync('public/manifest.json','utf8'));
 assert.equal(manifest.id,'/');assert.equal(manifest.scope,'/');
 for(const size of [192,512])assert.ok(manifest.icons.some(x=>x.src===`/pwa-icon-${size}.png`&&x.sizes===`${size}x${size}`));
});
test('only a root worker replacement offers update; never reload automatically',async()=>{
 assert.match(app,/observeRootUpdate\(/);
 assert.doesNotMatch(app,/fetch\("\/version\.json\?t="/);
 const {observeRootUpdate,isChunkLoadError}=await import('../src/services/appUpdate.ts');
 const root=()=>({scriptURL:'https://customer.example/sw.js'});
 const c=Object.assign(new EventTarget(),{controller:null});let notified=0;
 const stop=observeRootUpdate(c,'https://customer.example',()=>notified++);
 c.controller=root();c.dispatchEvent(new Event('controllerchange'));assert.equal(notified,0);
 c.controller=root();c.dispatchEvent(new Event('controllerchange'));assert.equal(notified,1);
 c.controller={scriptURL:'https://customer.example/firebase-messaging-sw.js'};c.dispatchEvent(new Event('controllerchange'));assert.equal(notified,1);
 stop();
 assert.equal(isChunkLoadError(new Error('Failed to fetch dynamically imported module: /assets/old.js')),true);
 assert.equal(isChunkLoadError(new Error('ordinary validation failure')),false);
 assert.match(readFileSync('src/components/WidgetErrorBoundary.tsx','utf8'),/isChunkLoadError/);
});

test('root worker gates skipWaiting on successful precache and local verification',()=>{
 assert.match(sw,/installVerifiedApp\([\s\S]*?precache\.install\(event\)[\s\S]*?verifyPrecachedAssets[\s\S]*?self\.skipWaiting\(\)/);
 assert.match(sw,/precache\.activate\(event\)\.then\(\(\)=>self\.clients\.claim\(\)\)/);
});
