// Real built PWA and real CacheStorage in loopback Chromium; never a hosted account or API.
const {createServer}=require('node:http');
const {readFileSync,statSync}=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const root=path.resolve(process.env.CUSTOMER_TEST_DIST||'dist');
const baseline=process.env.STARTUP_BASELINE==='1';
const types={'.html':'text/html','.js':'application/javascript','.css':'text/css','.woff2':'font/woff2','.png':'image/png','.webp':'image/webp','.json':'application/json','.webmanifest':'application/manifest+json','.txt':'text/plain'};
const hits=[];let writes=0;
const server=createServer((req,res)=>{
 const p=new URL(req.url,'http://127.0.0.1').pathname;
 hits.push({p,method:req.method});
 if(req.method!=='GET'){writes++;res.writeHead(405);return res.end();}
 const f=path.resolve(root,p==='/'?'index.html':'.'+p);
 try{
  if(!f.startsWith(root+path.sep)||!statSync(f).isFile())throw Error('not found');
  res.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'});
  res.end(readFileSync(f));
 }catch{res.writeHead(404);res.end('Missing fixture file');}
});
(async()=>{
 let browser;
 try{
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const origin='http://127.0.0.1:'+server.address().port;
  browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||'/tmp/chromium',args:['--disable-dev-shm-usage','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1']});
  const c=await browser.newContext({viewport:{width:390,height:844}});
  let errors=[];
  await c.route(/^https?:\/\/(?!127\.0\.0\.1:)/,r=>r.abort());
  const open=async()=>{
   const page=await c.newPage(); page.on('pageerror',e=>errors.push(e.message));
   const started=Date.now();const response=await page.goto(origin+'/',{waitUntil:'domcontentloaded',timeout:25000});
   assert.equal(response.status(),200);
   await page.locator('[data-app-shell]').waitFor({timeout:20000});
   const timing=await page.evaluate(()=>{const n=performance.getEntriesByType('navigation')[0];return {responseStart:Math.round(n.responseStart),controlled:!!navigator.serviceWorker.controller}});
   return {page,ms:Date.now()-started,fromWorker:response.fromServiceWorker(),...timing};
  };
  const cold=await open();
  await cold.page.waitForLoadState("load",{timeout:25000});
  try{await cold.page.waitForFunction(()=>!!navigator.serviceWorker.controller,undefined,{timeout:25000});}catch(error){console.error("Worker not ready",JSON.stringify({hits,registrations:await cold.page.evaluate(async()=> (await navigator.serviceWorker.getRegistrations()).map(r=>({scope:r.scope,active:r.active?.state,installing:r.installing?.state,waiting:r.waiting?.state}))),errors}));throw error;}

  const cache=await cold.page.evaluate(async()=>{
   const keys=[];
   for(const n of await caches.keys())if(n.startsWith('localeats-static-release-v1-'))for(const r of await (await caches.open(n)).keys())keys.push(new URL(r.url).pathname);
   return keys;
  });
  const icon=baseline?'/pwa-icon-192.png':'/app-cover-v1-192.png';
  const staticFiles=cache.filter(p=>p.startsWith('/assets/'));
  assert.ok(staticFiles.length>10,'production release files cached');
  if(!baseline){
   for(const p of ['/app-cover-v1-192.png','/app-cover-v1-512.png','/app-cover-v1-180.png','/welcome-kota-v1.webp'])assert.ok(cache.includes(p),p+' should be available offline');
   const manifest=await cold.page.evaluate(async()=>await (await fetch(document.querySelector('link[rel=manifest]').href)).json());
   assert.deepEqual(manifest.icons.map(i=>i.src),['/app-cover-v1-192.png','/app-cover-v1-512.png']);
   assert.equal(manifest.id,'/');
   assert.equal(await cold.page.locator('link[rel=apple-touch-icon]').getAttribute('href'),'/app-cover-v1-180.png');
  }
  await cold.page.close(); const warm=[];
  for(let i=0;i<5;i++){
   hits.length=0;
   const result=await open();if(!baseline){assert.equal(result.controlled,true);assert.equal(result.fromWorker,true);}
   const served=hits.map(x=>x.p);
   if(!baseline)assert.ok(!served.some(p=>p==='/'||p==='/index.html'||staticFiles.includes(p)||p==='/welcome-kota-v1.webp'||p.startsWith('/app-cover-v1-')),'warm navigation must use verified cached release: '+served.join(', '));
   if(baseline)console.log('warm network', result.fromWorker, served.join(', '));
   const art=await result.page.evaluate(async p=>{try{const r=await fetch(p);return {ok:r.ok,type:r.headers.get('content-type')};}catch{return {ok:false}}},icon);
   if(!baseline){assert.equal(art.ok,true);assert.equal(art.type,'image/png');assert.ok(!hits.some(x=>x.p===icon),'cover must be cache-served');}
   warm.push({ms:result.ms,responseStart:result.responseStart,controlled:result.controlled,fromWorker:result.fromWorker,serverRequests:hits.length});
   await result.page.close();
  }
  await c.setOffline(true);
  let offline,art=false;
  try{offline=await open();art=await offline.page.evaluate(async p=>{try{return (await fetch(p)).ok}catch{return false}},icon);}catch(error){if(!baseline)throw error;console.log("Baseline offline open failed:",String(error));}
  if(!baseline){assert.equal(art,true,'offline cover art is missing');assert.equal(await offline.page.evaluate(async()=> (await fetch('/welcome-kota-v1.webp')).ok),true,'offline welcome art is missing');}
  assert.ok(!errors.length,errors.join('; '));assert.equal(writes,0);
  const median=a=>[...a].sort((x,y)=>x-y)[Math.floor(a.length/2)];
  console.log(JSON.stringify({baseline,coldMs:cold.ms,staticFiles:staticFiles.length,coverCached:cache.includes(icon),warm,medianResponseStartMs:median(warm.map(x=>x.responseStart)),medianWarmOpenMs:median(warm.map(x=>x.ms)),offlineOpenMs:offline?.ms??null,offlineCoverAvailable:art,pageErrors:errors.length,nonGet:writes},null,2));
  await c.close();
 }finally{await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
