// Local production builds only. No real login, GPS, catalog or order calls.
import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {readFileSync,readdirSync,statSync} from 'node:fs';
import {resolve,extname,sep} from 'node:path';
import {gzipSync} from 'node:zlib';
import assert from 'node:assert/strict';

const roots=process.argv.slice(2).map(p=>resolve(p));
if(!roots.length)roots.push(resolve('dist'));
const types={'.js':'application/javascript','.css':'text/css','.html':'text/html','.png':'image/png',
  '.woff2':'font/woff2','.webp':'image/webp','.svg':'image/svg+xml','.webmanifest':'application/manifest+json'};
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH,
  args:['--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1']});
async function measure(root,mode) {
  const enforce=root===resolve('dist');
  if(enforce){
    for(const file of readdirSync(resolve(root,'assets')).filter(f=>f.endsWith('.js')))
      assert.ok(statSync(resolve(root,'assets',file)).size<500000,'Oversized chunk: '+file);
  }
  const requests=[];
  const server=createServer((req,res)=>{
    const pathname=new URL(req.url,'http://127.0.0.1').pathname;
    const path=resolve(root,'.'+(pathname==='/'?'/index.html':pathname));
    if(req.method!=='GET'||!path.startsWith(root+sep)||!types[extname(path)])return res.writeHead(404).end();
    try {
      const file=readFileSync(path);
      const gzip=/\.(js|html|css|svg)$/.test(path);
      const body=gzip?gzipSync(file):file;
      requests.push({pathname,bytes:body.length,raw:file.length});
      res.writeHead(200,{'Content-Type':types[extname(path)],'Content-Length':body.length,
        'Content-Security-Policy':"connect-src 'self'; frame-src 'self'; img-src 'self' data: blob:;",
        ...(gzip?{'Content-Encoding':'gzip'}:{})}).end(body);
    } catch {res.writeHead(404).end();}
  });
  server.listen(0,'127.0.0.1');await once(server,'listening');
  const origin='http://127.0.0.1:'+server.address().port;
  const ctx=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce',
    serviceWorkers:mode==='install'?'allow':'block'});
  try{
    await ctx.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
    const page=await ctx.newPage();
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message.slice(0,160)));
    if(mode==='slow'){
      const cdp=await ctx.newCDPSession(page);
      await cdp.send('Network.enable');
      await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:300,
        downloadThroughput:75000,uploadThroughput:25000,connectionType:'cellular3g'});
    }
    await page.goto(origin,{waitUntil:'domcontentloaded',timeout:60000});
    try {
      await page.getByRole('button',{name:'Explore local food'}).waitFor({timeout:15000});
    } catch(e){
      console.error(errors,(await page.locator('body').innerText()).slice(0,280));throw e;
    }
    const ms=await page.evaluate(()=>Math.round(performance.now()));
    const js=requests.filter(r=>r.pathname.endsWith('.js')&&r.pathname!=='/sw.js');
    const sum=(rows,field)=>rows.reduce((total,row)=>total+row[field],0);
    const report={root,mode,ms};
    if(mode!=='install'){
      Object.assign(report,{jsGzip:sum(js,'bytes'),jsRaw:sum(js,'raw'),scripts:js.map(r=>r.pathname)});
      if(enforce)assert.ok(report.jsGzip<310000,'Cold-start JS exceeds 310 kB gzip');
    }
    if(mode==='install'){
      await page.waitForFunction(()=>navigator.serviceWorker.controller!==null,null,{timeout:18000});
      const urls=await page.evaluate(async()=> (await Promise.all((await caches.keys()).map(async k=>
        (await (await caches.open(k)).keys()).map(r=>new URL(r.url).pathname)))).flat());
      assert.ok(urls.includes('/index.html'));
      const assets=[...new Set(urls)].map(path=>{
        const asset=requests.find(r=>r.pathname===path);
        assert.ok(asset,'Unmeasured cache entry: '+path);
        return asset;
      });
      report.precache={count:urls.length,raw:sum(assets,'raw'),gzip:sum(assets,'bytes')};
      if(enforce){
        assert.ok(report.precache.gzip<800000,'Precache exceeds 800 kB gzip');
        assert.ok(urls.some(u=>u.includes('CheckoutScreen-')));
        assert.ok(!urls.some(u=>/\/(qr-reader|document-store|document-transport|firestoreData|MapComponents|OptionalMapCanvases)-.*\.js$/.test(u)));
      }
      await ctx.setOffline(true);
      // Chromium is offline. Leave fetch events to the installed worker so
      // Playwright interception cannot stall a second navigation.
      await ctx.unrouteAll();
      const beforeOffline=requests.length;
      assert.ok((await page.reload({waitUntil:'domcontentloaded'}))?.fromServiceWorker());
      await page.getByRole('button',{name:'Explore local food'}).waitFor({timeout:10000});
      report.offlineReload=true;
      await page.getByRole('button',{name:'Sign in',exact:true}).click();
      await page.locator('input').first().waitFor({state:'attached',timeout:10000});
      report.offlineLoginScreen=true;
      if(enforce){
        await page.waitForLoadState('load',{timeout:10000});
        assert.ok((await page.reload({waitUntil:'domcontentloaded',timeout:12000}))?.fromServiceWorker());
        await page.getByRole('button',{name:'Explore local food'}).waitFor({timeout:10000});
        report.secondOfflineReload=true;
        await page.close();
        const reopened=await ctx.newPage();
        reopened.on('pageerror',e=>errors.push(e.message.slice(0,160)));
        assert.ok((await reopened.goto(origin,{waitUntil:'domcontentloaded',timeout:12000}))?.fromServiceWorker());
        await reopened.getByRole('button',{name:'Explore local food'}).waitFor({timeout:10000});
        report.offlineReopen=true;
      }
      assert.equal(requests.length,beforeOffline,'Unexpected network transfer while offline');
    }else if(mode==='guest'){
      await page.getByRole('button',{name:'Explore local food'}).click();
      await page.locator('#home-sticky-header').waitFor({timeout:12000});
      report.guest=true;
      if(enforce) assert.ok(!requests.some(r=>/\/(document-store|document-transport|firestoreData|qr-reader|MapComponents)-/.test(r.pathname)));
    }else if(mode==='smoke'){
      await page.getByRole('button',{name:'Sign in',exact:true}).click();
      await page.locator('input').first().waitFor({state:'attached',timeout:10000});
      report.login=true;
    }
    assert.deepEqual(errors,[]);
    console.log(JSON.stringify(report));
  }finally{await ctx.close();server.close();}
}
try{
  for(const mode of (process.env.MODES??'smoke,guest,install,slow').split(','))
    for(const root of roots)await measure(root,mode);
}finally{await browser.close();}
