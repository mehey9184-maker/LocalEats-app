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
 const {CHECK_PAGE_BUILD}=await import('../src/services/appUpdate.ts');
 const root=()=>({scriptURL:'https://customer.example/sw.js',postMessage(message,[port]){port.postMessage({type:CHECK_PAGE_BUILD,current:false});}});
 const c=Object.assign(new EventTarget(),{controller:null});let notified=0,markNotified;
 const observed=new Promise(resolve=>{markNotified=resolve;});
 const stop=observeRootUpdate(c,'https://customer.example',['/assets/index-test.js'],available=>{if(available){notified++;markNotified();}});
 c.controller=root();c.dispatchEvent(new Event('controllerchange'));assert.equal(notified,0);
 c.controller=root();c.dispatchEvent(new Event('controllerchange'));
 let timer;try{await Promise.race([observed,new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('Root replacement did not notify')),1500);})]);}finally{clearTimeout(timer);}
 assert.equal(notified,1);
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
test("same document build never offers another update after root worker replacement",async()=>{
 const {observeRootUpdate,CHECK_PAGE_BUILD}=await import('../src/services/appUpdate.ts');
 const origin='https://customer.example';
 const worker=(current)=>({scriptURL:origin+'/sw.js',postMessage(message,[port]){assert.equal(message.type,CHECK_PAGE_BUILD);assert.deepEqual(message.assets,['/assets/index-A.js','/assets/index-A.css']);port.postMessage({type:CHECK_PAGE_BUILD,current});}});
 const c=Object.assign(new EventTarget(),{controller:worker(false)}), results=[];
 const stop=observeRootUpdate(c,origin,['/assets/index-A.js','/assets/index-A.css'],available=>results.push(available));
 c.controller=worker(true);c.dispatchEvent(new Event('controllerchange'));
 await new Promise(r=>setTimeout(r,20));
 assert.equal(results.includes(true),false);
 c.controller=worker(false);c.dispatchEvent(new Event('controllerchange'));
 await new Promise(r=>setTimeout(r,20));
 assert.equal(results.at(-1),true);
 c.controller=worker(true);c.dispatchEvent(new Event('controllerchange'));
 await new Promise(r=>setTimeout(r,20));
 assert.equal(results.at(-1),false);
 stop();
});
test("worker checks every real entry asset, not just its script URL",async()=>{
 const {isPageBuildCurrent}=await import('../src/services/appUpdate.ts');
 const origin='https://customer.example';
 const manifest=[{url:'index.html'}, {url:'assets/index-A.js'}, 'assets/index-A.css','assets/lazy-A.js'];
 assert.equal(isPageBuildCurrent(['/assets/index-A.js','/assets/index-A.css'],manifest,origin),true);
 assert.equal(isPageBuildCurrent(['/assets/index-B.js','/assets/index-A.css'],manifest,origin),false);
 assert.equal(isPageBuildCurrent(['/assets/index-A.js','/assets/index-B.css'],manifest,origin),false);
 assert.equal(isPageBuildCurrent([],manifest,origin),null);
 assert.equal(isPageBuildCurrent(['/assets/index-A.css'],manifest,origin),null);
 assert.equal(isPageBuildCurrent(['https://evil.invalid/assets/index-A.js'],manifest,origin),null);
});
test("late, unknown and unrelated worker responses never resurrect stale update prompts",async()=>{
 const {observeRootUpdate,CHECK_PAGE_BUILD}=await import('../src/services/appUpdate.ts');
 const origin='https://customer.example';let held;
 const root=(postMessage)=>({scriptURL:origin+'/sw.js',postMessage});
 const c=Object.assign(new EventTarget(),{controller:root(()=>{})}),results=[];
 const stop=observeRootUpdate(c,origin,['/assets/index-A.js'],v=>results.push(v),50);
 c.controller=root((_m,[port])=>{held=port;});c.dispatchEvent(new Event('controllerchange'));
 c.controller=root((_m,[port])=>port.postMessage({type:CHECK_PAGE_BUILD,current:true}));c.dispatchEvent(new Event('controllerchange'));
 held.postMessage({type:CHECK_PAGE_BUILD,current:false});
 await new Promise(r=>setTimeout(r,20));assert.equal(results.includes(true),false);
 c.controller=root((_m,[port])=>port.postMessage({type:CHECK_PAGE_BUILD,current:null}));c.dispatchEvent(new Event('controllerchange'));
 await new Promise(r=>setTimeout(r,20));assert.equal(results.includes(true),false);
 stop();
});
test("document fingerprint excludes third-party, non-entry and unrelated assets",async()=>{
 const {rootPageEntryAssets}=await import('../src/services/appUpdate.ts');
 const attrs=[{src:'/assets/index-A.js'},{href:'/assets/index-A.css'},{href:'https://fonts.example/font.css'},{src:'/firebase-messaging-sw.js'}];
 const doc={querySelectorAll(){return attrs.map(a=>({getAttribute:k=>a[k]??null}));}};
 assert.deepEqual(rootPageEntryAssets(doc,'https://customer.example'),['/assets/index-A.js','/assets/index-A.css']);
});
