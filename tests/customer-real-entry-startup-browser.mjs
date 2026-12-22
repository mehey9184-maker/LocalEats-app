import {chromium} from 'playwright';
import {createServer} from 'vite';
import assert from 'node:assert/strict';
const server=await createServer({server:{host:'127.0.0.1',port:0}});
let browser;
try{
 await server.listen();
 browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage']}:{})});
 for(const viewport of [{width:390,height:844},{width:1440,height:900}]){
  const context=await browser.newContext({viewport,serviceWorkers:'block'});
  await context.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
  const page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>document.getElementById('root')?.childElementCount>0);
  await page.waitForTimeout(4000);
  const visible=await page.locator('body').innerText();
  assert.doesNotMatch(visible,/Something went wrong\s+We encountered a rare startup/);
  assert.equal(errors.some(e=>e.includes("reading 'candidate'")),false,errors.join('; '));
  assert.ok((await page.locator('#root').innerHTML()).length>1000);
  console.log('PASS actual Customer startup',viewport.width,visible.slice(0,120).replace(/\n/g,' '));
  await context.close();
 }
}finally{await browser?.close();await server.close();}
