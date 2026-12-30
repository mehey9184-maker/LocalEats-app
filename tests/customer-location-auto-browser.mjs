// Real Customer app, fictional public catalog/device permissions; no hosted account or API.
import {createServer} from 'vite';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const server=await createServer({server:{host:'127.0.0.1',port:0}});
let browser;
try{
 await server.listen();
 const origin='http://127.0.0.1:'+server.httpServer.address().port;
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||'/tmp/chromium',args:['--disable-dev-shm-usage','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1']});
 const context=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block',reducedMotion:'reduce'});
 let writes=0,errors=[];
 await context.route('**/*',route=>{
  const req=route.request(),url=new URL(req.url());
  if(req.method()!=='GET'&&req.method()!=='HEAD'){writes++;return route.abort();}
  if(url.pathname==='/api/v1/catalog/shops')return route.fulfill({json:{success:true,shops:[{id:'fixture-shop',name:'Example Kitchen',location:'Example street',lat:-26.01,lng:28.18,category:'Kota',is_active:true,menu_revision:1}]}});
  if(url.pathname==='/api/v1/catalog/shops/fixture-shop/menu')return route.fulfill({json:{success:true,menu_items:[{id:'fixture-food',shop_id:'fixture-shop',name:'Example Kota',price:25,is_available:true,category:'Kota'}]}});
  if(url.origin===origin)return route.continue();
  return route.abort();
 });
 await context.addInitScript(()=>{
  let visibility='visible',failure=0;
  const status=new EventTarget();
  status.state=sessionStorage.getItem('fixture-permission')||'prompt';
  const query=navigator.permissions.query.bind(navigator.permissions);
  navigator.permissions.query=descriptor=>descriptor.name==='geolocation'?Promise.resolve(status):query(descriptor);
  window.fixture={calls:[],permission(value){status.state=value;status.dispatchEvent(new Event('change'))},visible(value){visibility=value?'visible':'hidden';document.dispatchEvent(new Event('visibilitychange'))},fail(code){failure=code}};
  Object.defineProperty(document,'visibilityState',{configurable:true,get:()=>visibility});
  navigator.geolocation.getCurrentPosition=(ok,err,opts)=>{
   window.fixture.calls.push({maximumAge:opts.maximumAge});
   if(status.state==='prompt'){status.state='granted';status.dispatchEvent(new Event('change'));}
   if(status.state==='denied'||failure)return err({code:status.state==='denied'?1:failure,message:'Fixture error'});
   ok({timestamp:Date.now(),coords:{latitude:-26.01,longitude:28.18,accuracy:50}});
  };
 });
 const page=await context.newPage();
 page.on('pageerror',e=>errors.push(e.message));
 await page.clock.install({time:new Date('2026-12-30T10:00:00Z')});
 const count=()=>page.evaluate(()=>window.fixture.calls.length);
 await page.goto(origin+'/',{waitUntil:'domcontentloaded'});
 await page.getByRole('button',{name:'Explore local food'}).click();
 await page.getByRole('button',{name:'Allow location',exact:true}).waitFor();
 assert.equal(await count(),0,'Initial permission stays optional and explains location');
 await page.getByRole('button',{name:'Allow location',exact:true}).click();
 await page.waitForFunction(()=>window.fixture.calls.length===1);
 assert.equal(await page.getByText('Check pickup location',{exact:true}).count(),0,'No duplicate app confirmation');
 await page.getByText('Example Kitchen',{exact:true}).first().waitFor();
 await page.getByRole('button',{name:'Allow location',exact:true}).waitFor({state:'hidden'});
 await page.clock.fastForward(95_000);
 await page.waitForFunction(()=>window.fixture.calls.length===2);
 assert.deepEqual(await page.evaluate(()=>window.fixture.calls.map(c=>c.maximumAge)),[15000,0]);
 await page.getByText('Example Kitchen',{exact:true}).first().waitFor();
 assert.equal(await page.getByRole('button',{name:'Check again',exact:true}).count(),0);
 // A hidden page doesn't use GPS even after expiry. Return refreshes once.
 await page.evaluate(()=>window.fixture.visible(false));
 await page.clock.fastForward(130_000);
 assert.equal(await count(),2);
 await page.evaluate(()=>window.fixture.visible(true));
 await page.waitForFunction(()=>window.fixture.calls.length===3);
 // Explicit revocation immediately prevents all auto attempts.
 await page.evaluate(()=>window.fixture.permission('denied'));
 await page.getByText('Location access blocked',{exact:true}).waitFor();
 await page.clock.fastForward(120_000);
 assert.equal(await count(),3);
 await page.evaluate(()=>window.fixture.permission('granted'));
 await page.waitForFunction(()=>window.fixture.calls.length===4);
 // Failed acquisitions are bounded; no click loop and no noisy dialog.
 await page.evaluate(()=>window.fixture.fail(2));
 await page.clock.fastForward(95_000);
 await page.waitForFunction(()=>window.fixture.calls.length===5);
 await page.clock.fastForward(35_000);
 await page.waitForFunction(()=>window.fixture.calls.length===6);
 await page.clock.fastForward(120_000);
 assert.equal(await count(),6);
 await page.getByText('Location unavailable',{exact:true}).waitFor();
 await page.evaluate(()=>{window.fixture.fail(0);window.fixture.visible(false);window.fixture.visible(true)});
 await page.waitForFunction(()=>window.fixture.calls.length===7);
 await page.getByText('Example Kitchen',{exact:true}).first().waitFor();
 assert.equal(await page.getByText('Location unavailable',{exact:true}).count(),0);
 await page.evaluate(()=>sessionStorage.setItem('fixture-permission','granted'));
 await page.reload({waitUntil:'domcontentloaded'});
 await page.getByRole('button',{name:'Explore local food'}).click();
 await page.waitForFunction(()=>window.fixture.calls.length===1);
 await page.getByText('Example Kitchen',{exact:true}).first().waitFor();
 assert.equal(await page.getByRole('button',{name:'Allow location',exact:true}).count(),0);
 assert.equal(writes,0);assert.deepEqual(errors,[]);
 console.log('PASS one-tap consent, timed renewal, hidden stop, resume, revocation, regrant, bounded recovery; zero writes/page errors');
 await context.close();
}finally{await browser?.close();await server.close();}
