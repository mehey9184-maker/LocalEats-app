/** Real Chromium service worker, fictional static releases, loopback only. */
const {createServer}=require('node:http');
const {chromium}=require('playwright');
const {build}=require('esbuild');
const assert=require('node:assert/strict');
const path=require('node:path');
const ids=['A','B','C'];
const manifest=id=>[{url:'index.html',revision:id.toLowerCase().repeat(32)},{url:'assets/app-'+id.repeat(8)+'.js',revision:null},{url:'assets/lazy-'+id.repeat(8)+'.js',revision:null},{url:'assets/app-'+id.repeat(8)+'.css',revision:null}];
const html=id=>'<!doctype html><html><head><title>'+id+'</title><script type="module" src="/assets/app-'+id.repeat(8)+'.js"></script><link rel="stylesheet" href="/assets/app-'+id.repeat(8)+'.css"></head><body><main>shell '+id+'</main></body></html>';
const workers={};
(async()=>{
for(const id of ids){
 const {outputFiles}=await build({entryPoints:['src/sw.ts'],bundle:true,write:false,platform:'browser',format:'iife',define:{'self.__WB_MANIFEST':JSON.stringify(manifest(id)),'process.env.NODE_ENV':'"production"','import.meta.env':'{}'},plugins:[{name:'fictional-version',setup(builder){builder.onLoad({filter:/customer\.json$/},()=>({contents:JSON.stringify({releases:[{version:'1.'+ids.indexOf(id)+'.0',changes:['Fictional release '+id]}]}),loader:'json'}));}}]});
 workers[id]=outputFiles[0].text+'\n// isolated '+id;
}
let release='A',broken=false,unavailable=false,apiWrites=0,oldAssetHits=0;
const server=createServer((req,res)=>{
 const url=new URL(req.url,'http://127.0.0.1'),p=url.pathname;
 res.setHeader('Cache-Control','no-store');
 if(p==='/harness'){res.setHeader('Content-Type','text/html');return res.end('<!doctype html>Worker harness');}
 if(p==='/sw.js'){res.setHeader('Content-Type','text/javascript');return res.end(workers[release]);}
 if(p==='/api/v1/catalog/shops'){if(req.method!=='GET')apiWrites++;res.setHeader('Content-Type','application/json');return res.end(JSON.stringify({success:true,shops:[]}));}
 if(p==='/'||p==='/index.html'){
   if(unavailable){res.statusCode=503;return res.end('host unavailable');}
   res.setHeader('Content-Type','text/html');return res.end(html(release));
 }
 const match=p.match(/^\/assets\/(app|lazy)-([ABC])\2{7}\.(js|css)$/);
 if(match){const [,kind,id,ext]=match;if(id!==release){oldAssetHits++;res.statusCode=404;return res.end('older asset gone');}
   if(broken&&ext==='css'){res.setHeader('Content-Type','text/html');return res.end('<html>wrong file</html>');}
   res.setHeader('Content-Type',ext==='js'?'application/javascript':'text/css');
   return res.end(ext==='css'?'main { color: rgb(0, 0, 0) }':kind==='lazy'?'export default "'+id+'";':'import value from "/assets/lazy-'+id.repeat(8)+'.js"; document.body.dataset.release=value;');
 }
 res.statusCode=404;return res.end('not found');
});
let browser;try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const origin='http://127.0.0.1:'+server.address().port;
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||'/tmp/chromium',args:['--disable-dev-shm-usage','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1']});
 const context=await browser.newContext(),harness=await context.newPage();
 await harness.goto(origin+'/harness');
 await harness.evaluate(async()=>{await navigator.serviceWorker.register('/sw.js');await navigator.serviceWorker.ready;});await harness.waitForFunction(()=>!!navigator.serviceWorker.controller);
 const update=()=>harness.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration();await r.update();const w=r.installing||r.waiting;if(!w)return 'none';return new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('install timed out')),25000);const on=()=>{if(['redundant','activated'].includes(w.state)){clearTimeout(timer);resolve(w.state);}};w.addEventListener('statechange',on);on();});});
 const page=await context.newPage();
 const open=async id=>{await page.goto(origin+'/');await page.waitForFunction(id=>document.body.dataset.release===id,id,{timeout:4000});assert.equal(await page.locator('main').textContent(),'shell '+id);};
 const eraseShell=id=>harness.evaluate(async id=>{let removed=0;for(const n of await caches.keys()){const c=await caches.open(n);for(const k of await c.keys()){if(new URL(k.url).pathname!=='/index.html')continue;const value=await c.match(k);if(value&&(await value.text()).includes('shell '+id)){await c.delete(k);removed++;}}}return removed;},id);
 await open('A');
 const workerMessage=(message)=>harness.evaluate(message=>new Promise((resolve,reject)=>{const channel=new MessageChannel();const timer=setTimeout(()=>reject(Error('message timeout')),10000);channel.port1.onmessage=e=>{if(['release','progress'].includes(e.data.status))return;clearTimeout(timer);resolve(e.data);};navigator.serviceWorker.controller.postMessage(message,[channel.port2]);}),message);
 assert.equal(await eraseShell('A'),1);unavailable=true;
 const firstMissing=await page.goto(origin+'/');assert.equal(firstMissing.status(),503);assert.equal(await page.getByRole('link',{name:'Open previous version'}).count(),0);
 unavailable=false;await page.getByRole('link',{name:'Reconnect and try again'}).click();await page.waitForFunction(()=>document.body.dataset.release==='A');
 release='B';broken=true;assert.equal(await update(),'redundant');await open('A');
 broken=false;workers.B+='\n// retry';assert.equal(await update(),'activated');await open('B');
 assert.equal(await eraseShell('B'),1);
 unavailable=true;
 const outcome=await workerMessage({type:'LOCALEATS_VERIFY_UPDATE'});assert.equal(outcome.status,'rollback_available');assert.equal(outcome.release.version,'1.0.0');
 const recovery=await page.goto(origin+'/');assert.equal(recovery.status(),503);
 await page.getByRole('link',{name:'Open previous version'}).click();
 await page.waitForFunction(()=>document.body.dataset.release==='A');
 assert.equal(await page.locator('main').textContent(),'shell A');
 await open('A');
 console.log('PASS actual earlier release loaded consistently after new shell loss');
 assert.equal(oldAssetHits,0,'prior assets must come from retained cache, not host');
 const recovered=await workerMessage({type:'LOCALEATS_RECOVERY_STATUS',assets:['/assets/app-AAAAAAAA.js','/assets/app-AAAAAAAA.css']});
 assert.equal(recovered.previous,true);assert.equal(recovered.matches,true);assert.equal(recovered.version,'1.0.0');
 unavailable=false;await page.goto(origin+'/?localeats-recovery=retry');await page.waitForFunction(()=>document.body.dataset.release==='B');
 release='C';assert.equal(await update(),'activated');await open('C');
 const snapshotCount=await page.evaluate(async()=> (await caches.keys()).filter(n=>n.startsWith('localeats-static-release-v1-')).length);
 assert.equal(snapshotCount,2,'exactly two release snapshots retained');
 const hasA=await page.evaluate(async()=>{for(const n of await caches.keys())for(const r of await (await caches.open(n)).keys())if(new URL(r.url).pathname==='/assets/app-AAAAAAAA.js')return true;return false;});
 assert.equal(hasA,false);
 assert.equal(await eraseShell('C'),1);unavailable=true;
 await page.goto(origin+'/');await page.getByRole('link',{name:'Open previous version'}).click();await page.waitForFunction(()=>document.body.dataset.release==='B');
 console.log('PASS exact current-shell recovery, first install no false rollback, and two-snapshot retention');
 const response=await page.evaluate(async()=>{const r=await fetch('/api/v1/catalog/shops');return r.json();});assert.equal(response.success,true);
 const leaked=await page.evaluate(async()=>{for(const n of await caches.keys()){for(const r of await (await caches.open(n)).keys())if(new URL(r.url).pathname.startsWith('/api/'))return true;}return false;});
 assert.equal(leaked,false);assert.equal(apiWrites,0);
 assert.equal(await eraseShell('B'),1);
 const failed=await page.goto(origin+'/');assert.equal(failed.status(),503);assert.match(await page.locator('body').textContent(),/could not open|unavailable|reconnect/i);
 console.log('PASS both shells missing fails closed and no API data cached or written');
 await context.close();
}finally{await browser?.close();server.close();}
})().catch(error=>{console.error(error);process.exitCode=1});
