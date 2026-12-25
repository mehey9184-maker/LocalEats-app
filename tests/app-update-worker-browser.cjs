/** Isolated real browser worker test, no real accounts, external API or payment. */
const {createServer}=require('node:http');const {readFile, readdir}=require('node:fs/promises');const {join,extname}=require('node:path');const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
const dir=join(process.cwd(),'dist');const candidate=await readFile(join(dir,'sw.js'),'utf8');const css=(await readdir(join(dir,'assets'))).find(x=>x.endsWith('.css'));assert(css);
let mode='baseline';let badHits=0;const legacy="self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));self.addEventListener('message',e=>e.ports[0]?.postMessage({status:'legacy'}));";
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.woff2':'font/woff2','.json':'application/json','.webp':'image/webp','.png':'image/png','.ico':'image/x-icon'};
const server=createServer(async(req,res)=>{try{const path=new URL(req.url,'http://127.0.0.1').pathname;res.setHeader('Cache-Control','no-store');if(path==='/verify.html'){res.setHeader('Content-Type','text/html');return res.end('<!doctype html><title>isolated worker test</title>');}if(path==='/sw.js'){res.setHeader('Content-Type','text/javascript');return res.end(mode==='baseline'?legacy: candidate+'\n// '+mode);}if(mode==='broken'&&path==='/assets/'+css){badHits++;res.setHeader('Content-Type','text/html');return res.end('<html>Misrouted asset</html>');}res.setHeader('Content-Type',types[extname(path)]||'application/octet-stream');return res.end(await readFile(join(dir,path)));}catch(e){res.statusCode=404;res.end('missing');}});
let browser;try{await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--disable-dev-shm-usage','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1']});const context=await browser.newContext();const page=await context.newPage();await page.goto(origin+'/verify.html');
await page.evaluate(async()=>{await navigator.serviceWorker.register('/sw.js');await navigator.serviceWorker.ready;});await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
const check=()=>page.evaluate(()=>new Promise((resolve,reject)=>{const port=new MessageChannel();const events=[];const timer=setTimeout(()=>reject(Error('worker response timeout')),10000);port.port1.onmessage=e=>{events.push(e.data);if(['ready','failed','legacy'].includes(e.data.status)){clearTimeout(timer);resolve(events);}};navigator.serviceWorker.controller.postMessage({type:'LOCALEATS_VERIFY_UPDATE'},[port.port2]);}));
assert.equal((await check()).at(-1).status,'legacy');
const update=()=>page.evaluate(async()=>{const reg=await navigator.serviceWorker.getRegistration();await reg.update();const pending=reg.installing||reg.waiting;if(!pending)return {state:'none'};return new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('worker state timeout '+pending.state)),25000);const report=()=>{if(['redundant','activated'].includes(pending.state)){clearTimeout(timer);resolve({state:pending.state});}};pending.addEventListener('statechange',report);report();});});
mode='broken';const failure=await update();assert.equal(failure.state,'redundant');assert(badHits>0);assert.equal((await check()).at(-1).status,'legacy');console.log('PASS: wrong-format candidate rejected; previous controller retained.');
mode='repaired';const repaired=await update();assert.equal(repaired.state,'activated');await page.waitForFunction(()=>navigator.serviceWorker.controller?.state==='activated');const result=await check();assert.equal(result.at(-1).status,'ready');assert.equal(result.find(e=>e.status==='release')?.release?.version,JSON.parse(await readFile(join(process.cwd(),'src/releases/customer.json'),'utf8')).releases[0].version);const counts=result.filter(x=>x.status==='progress');assert(counts.length>=2);assert.equal(counts[0].checked,0);assert.equal(counts.at(-1).checked,counts.at(-1).total);console.log('PASS: repaired candidate activated, actual worker verified '+counts.at(-1).total+' cached assets.');
// Actual build: read the entry module and CSS from the built HTML, then ask
// the installed worker without fetching a version endpoint or business data.
const html=await readFile(join(dir,'index.html'),'utf8');
const entryAssets=await page.evaluate(({html,origin})=>{
 const doc=new DOMParser().parseFromString(html,'text/html');
 return [...doc.querySelectorAll('head script[type="module"][src],head link[rel="stylesheet"][href]')].map(el=>new URL(el.getAttribute('src')||el.getAttribute('href'),origin).pathname).filter(p=>p.startsWith('/assets/'));
},{html,origin});
assert(entryAssets.some(p=>p.endsWith('.js')));
assert(entryAssets.some(p=>p.endsWith('.css')));
const pageBuild=assets=>page.evaluate(assets=>new Promise((resolve,reject)=>{
 const channel=new MessageChannel();const timer=setTimeout(()=>reject(Error('build identity timeout')),5000);
 channel.port1.onmessage=event=>{clearTimeout(timer);channel.port1.close();resolve(event.data);};
 navigator.serviceWorker.controller.postMessage({type:'LOCALEATS_CHECK_PAGE_BUILD',assets},[channel.port2]);
}),assets);
assert.deepEqual(await pageBuild(entryAssets),{type:'LOCALEATS_CHECK_PAGE_BUILD',current:true});
assert.deepEqual(await pageBuild(['/assets/index-obsolete.js',...entryAssets.filter(p=>p.endsWith('.css'))]),{type:'LOCALEATS_CHECK_PAGE_BUILD',current:false});
assert.deepEqual(await pageBuild([]),{type:'LOCALEATS_CHECK_PAGE_BUILD',current:null});
console.log('PASS: actual worker distinguishes the running current HTML build from an obsolete page.');
await context.close();
const {createServer: viteServer}=await import('vite');
const vite=await viteServer({root:process.cwd(),server:{host:'127.0.0.1',port:0}});await vite.listen();
try {
 const url='http://127.0.0.1:'+vite.httpServer.address().port;
 const ui=await browser.newContext({viewport:{width:320,height:740}});const tab=await ui.newPage();
 await ui.route('**/*',r=>new URL(r.request().url()).origin===url?r.continue():r.abort());
 await tab.goto(url+'/tests/app-update-preview-fixture.html');
 await tab.getByRole('button',{name:'Update app'}).click();
 const bar=tab.getByRole('progressbar',{name:'App file verification'});
 const notes=tab.getByRole('region',{name:'Release notes'});
 await notes.waitFor();
 const geometry=await notes.evaluate(el=>({width:el.clientWidth,scroll:el.scrollWidth,border:getComputedStyle(el).borderTopWidth,bg:getComputedStyle(el).backgroundColor}));
 assert.ok(geometry.scroll<=geometry.width+1,JSON.stringify(geometry));
 assert.equal(geometry.border,'0px');
 assert.equal(geometry.bg,'rgba(0, 0, 0, 0)');

 await tab.waitForFunction(()=>document.querySelector('[role=progressbar]')?.getAttribute('aria-valuenow')==='6');
 assert.equal(await tab.getByRole('heading',{name:'Getting LocalEats ready'}).count(),1,'Success is not shown before the fill arrives.');
 await tab.getByRole('heading',{name:'Ready to reopen'}).waitFor();
 assert.equal(await bar.locator('span').evaluate(el=>Math.abs(new DOMMatrix(getComputedStyle(el).transform).a-1)<0.01),true,'Success is shown only with completed bar.');
 await tab.getByText('Demo reopened. All six sample files verified.').waitFor();
 assert.equal(await tab.getByRole('button',{name:'Update app'}).count(),0);
 await tab.getByRole('button',{name:'Already updated'}).click();await tab.getByText('Already up to date. No update button is needed.').waitFor();assert.equal(await tab.getByRole('button',{name:'Update app'}).count(),0);
 await tab.getByRole('button',{name:'Missing file'}).click();await tab.getByRole('button',{name:'Update app'}).click();
 await tab.getByRole('heading',{name:'Update not verified'}).waitFor();assert.equal(await tab.getByRole('button',{name:'Not now'}).isVisible(),true);await tab.getByRole('button',{name:'Not now'}).click();
 assert.equal(await tab.getByRole('button',{name:'Update app'}).isVisible(),true);console.log('PASS: progress reaches end before success; failure leaves running preview available.');
 await ui.close();
} finally { await vite.close(); }

}finally{await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
