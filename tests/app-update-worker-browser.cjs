/** Isolated real browser worker test, no real accounts, external API or payment. */
const {createServer}=require('node:http');const {readFile, readdir}=require('node:fs/promises');const {join,extname}=require('node:path');const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
const dir=join(process.cwd(),'dist');const candidate=await readFile(join(dir,'sw.js'),'utf8');const css=(await readdir(join(dir,'assets'))).find(x=>x.endsWith('.css'));assert(css);
let mode='baseline';let badHits=0;const legacy="self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));self.addEventListener('message',e=>e.ports[0]?.postMessage({status:'legacy'}));";
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.woff2':'font/woff2','.json':'application/json','.png':'image/png','.ico':'image/x-icon'};
const server=createServer(async(req,res)=>{try{const path=new URL(req.url,'http://127.0.0.1').pathname;res.setHeader('Cache-Control','no-store');if(path==='/verify.html'){res.setHeader('Content-Type','text/html');return res.end('<!doctype html><title>isolated worker test</title>');}if(path==='/sw.js'){res.setHeader('Content-Type','text/javascript');return res.end(mode==='baseline'?legacy: candidate+'\n// '+mode);}if(mode==='broken'&&path==='/assets/'+css){badHits++;res.setHeader('Content-Type','text/html');return res.end('<html>Misrouted asset</html>');}res.setHeader('Content-Type',types[extname(path)]||'application/octet-stream');return res.end(await readFile(join(dir,path)));}catch(e){res.statusCode=404;res.end('missing');}});
let browser;try{await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;browser=await chromium.launch({headless:true,args:['--disable-dev-shm-usage','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1']});const context=await browser.newContext();const page=await context.newPage();await page.goto(origin+'/verify.html');
await page.evaluate(async()=>{await navigator.serviceWorker.register('/sw.js');await navigator.serviceWorker.ready;});await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
const check=()=>page.evaluate(()=>new Promise((resolve,reject)=>{const port=new MessageChannel();const events=[];const timer=setTimeout(()=>reject(Error('worker response timeout')),10000);port.port1.onmessage=e=>{events.push(e.data);if(e.data.status!=='progress'){clearTimeout(timer);resolve(events);}};navigator.serviceWorker.controller.postMessage({type:'LOCALEATS_VERIFY_UPDATE'},[port.port2]);}));
assert.equal((await check()).at(-1).status,'legacy');
const update=()=>page.evaluate(async()=>{const reg=await navigator.serviceWorker.getRegistration();await reg.update();const pending=reg.installing||reg.waiting;if(!pending)return {state:'none'};return new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('worker state timeout '+pending.state)),25000);const report=()=>{if(['redundant','activated'].includes(pending.state)){clearTimeout(timer);resolve({state:pending.state});}};pending.addEventListener('statechange',report);report();});});
mode='broken';const failure=await update();assert.equal(failure.state,'redundant');assert(badHits>0);assert.equal((await check()).at(-1).status,'legacy');console.log('PASS: wrong-format candidate rejected; previous controller retained.');
mode='repaired';const repaired=await update();assert.equal(repaired.state,'activated');await page.waitForFunction(()=>navigator.serviceWorker.controller?.state==='activated');const result=await check();assert.equal(result.at(-1).status,'ready');const counts=result.filter(x=>x.status==='progress');assert(counts.length>=2);assert.equal(counts[0].checked,0);assert.equal(counts.at(-1).checked,counts.at(-1).total);console.log('PASS: repaired candidate activated, actual worker verified '+counts.at(-1).total+' cached assets.');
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
 await tab.waitForFunction(()=>document.querySelector('[role=progressbar]')?.getAttribute('aria-valuenow')==='6');
 assert.equal(await tab.getByRole('heading',{name:'Getting LocalEats ready'}).count(),1,'Success is not shown before the fill arrives.');
 await tab.getByRole('heading',{name:'Ready to reopen'}).waitFor();
 assert.equal(await bar.locator('span').evaluate(el=>Math.abs(new DOMMatrix(getComputedStyle(el).transform).a-1)<0.01),true,'Success is shown only with completed bar.');
 await tab.getByText('Demo reopened. All six sample files verified.').waitFor();
 await tab.getByRole('button',{name:'Missing file'}).click();await tab.getByRole('button',{name:'Update app'}).click();
 await tab.getByRole('heading',{name:'Update not verified'}).waitFor();assert.equal(await tab.getByRole('button',{name:'Not now'}).isVisible(),true);await tab.getByRole('button',{name:'Not now'}).click();
 assert.equal(await tab.getByRole('button',{name:'Update app'}).isVisible(),true);console.log('PASS: progress reaches end before success; failure leaves running preview available.');
 await ui.close();
} finally { await vite.close(); }

}finally{await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
