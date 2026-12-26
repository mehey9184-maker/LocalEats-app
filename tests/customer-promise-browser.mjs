import { chromium } from 'playwright';
import { createServer } from 'vite';
import assert from 'node:assert/strict';
const server=await createServer({server:{host:'127.0.0.1',port:0}});
let browser;
try{
 await server.listen();
 const origin='http://127.0.0.1:'+server.httpServer.address().port;
 browser=await chromium.launch({headless:true});
 for(const [width,height] of [[320,568],[390,844],[1440,900]]){
  const context=await browser.newContext({viewport:{width,height},reducedMotion:'reduce',serviceWorkers:'block'});
  const external=[],mutations=[],errors=[];
  await context.route('**/*',route=>{
   const req=route.request(),url=new URL(req.url());
   if(!['GET','HEAD'].includes(req.method())){mutations.push(req.method());return route.abort();}
   if(url.origin!==origin&&!req.url().startsWith('data:')){external.push(req.url());return route.abort();}
   return route.continue();
  });
  const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
  await page.goto(origin+'/tests/customer-promise-fixture.html');
  await page.getByRole('button',{name:'Open About'}).click();
  const about=page.locator('#localeats-about');
  assert.equal(await about.evaluate(e=>e.open),true);
  assert.equal(await about.getByRole('listitem').count(),4);
  await about.getByRole('heading',{name:'Good food. Closer to home.'}).waitFor();
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  const metrics=await about.locator('li').evaluateAll(rows=>rows.map(row=>{const r=row.getBoundingClientRect(),label=row.querySelector('h3').getBoundingClientRect();return {left:label.left>=r.left,right:label.right<=r.right,bottom:label.bottom<=r.bottom}}));
  assert.ok(metrics.every(m=>m.left&&m.right&&m.bottom));
  await page.getByRole('button',{name:'Dark mode',exact:true}).click();
  assert.ok(await page.evaluate(()=>document.documentElement.classList.contains('dark')));
  await page.getByRole('button',{name:'New account welcome'}).click();
  const dialog=page.getByRole('dialog');await dialog.getByRole('heading',{name:'Welcome to LocalEats!'}).waitFor();
  assert.match(await dialog.innerText(),/Good food\. Closer to home\./);
  await dialog.getByRole('button',{name:/Continue to LocalEats/}).click();
  await dialog.waitFor({state:'detached'});
  assert.ok(await page.getByRole('button',{name:'Review privacy information'}).isVisible());
  assert.ok(await page.getByRole('button',{name:'Cookie preferences'}).isVisible());
  assert.deepEqual(external,[]);assert.deepEqual(mutations,[]);assert.deepEqual(errors,[]);
  console.log(width+'px PASS: About, dark theme, optional welcome skip, privacy controls, no external requests or mutations');
  await context.close();
 }
}finally{await browser?.close();await server.close();}
