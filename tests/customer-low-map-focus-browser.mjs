import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createServer} from 'vite';
import {mkdtemp,rm} from 'node:fs/promises';
const cacheDir=await mkdtemp('/tmp/low-focus-vite-');
const server=await createServer({cacheDir,server:{host:'127.0.0.1',port:0}});
let browser;
try{
 await server.listen();
 const base='http://127.0.0.1:'+server.httpServer.address().port;
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
 const shop={id:'fixture',name:'Fixture Kitchen',location:'Fixture Street',lat:-26.01,lng:28.18,is_active:true,category:'Kota',menu_revision:1};
 const context=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce',serviceWorkers:'block'}),writes=[],errors=[];
 await context.addInitScript(()=>{const q=navigator.permissions.query.bind(navigator.permissions);navigator.permissions.query=d=>d.name==='geolocation'?Promise.resolve({state:'denied',addEventListener(){},removeEventListener(){}}):q(d);});
 await context.route('**/*',r=>{
  const u=new URL(r.request().url());
  if(!['GET','HEAD'].includes(r.request().method())){writes.push(u.pathname);return r.abort();}
  if(u.pathname==='/api/v1/catalog/shops')return r.fulfill({json:{success:true,shops:[shop]}});
  if(u.pathname==='/api/v1/catalog/shops/fixture/menu')return r.fulfill({json:{success:true,menu_items:[{id:'meal',shop_id:'fixture',name:'Fixture meal',price:25,is_available:true}]}});
  return u.hostname==='127.0.0.1'?r.continue():r.abort();
 });
 const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(16000);
 await page.goto(base+'/',{waitUntil:'domcontentloaded'});
 await page.getByRole('button',{name:'Explore local food'}).click();
 await page.getByRole('button',{name:/Fixture Kitchen.*Browse menu only/}).waitFor();
 await page.locator('#nav-tab-explore').click();
 await page.getByTitle('Switch to List View').click();
 await page.getByRole('button',{name:'On Map',exact:true}).click();
 const close=page.getByRole('button',{name:'Close selected shop'});
 const favorite=page.getByRole('button',{name:/Add Fixture Kitchen to favourites/});
 await close.waitFor();await favorite.waitFor();
 assert.equal(await close.evaluate(el=>document.activeElement===el),true);
 for(const target of [close,favorite]){
  const b=await target.boundingBox();assert.ok(b&&b.width>=44&&b.height>=44,'Map sheet target >=44px');
 }
 await close.press('Escape');await close.waitFor({state:'hidden'});
 await page.waitForFunction(()=>document.activeElement?.getAttribute('title')==='Switch to List View');
 assert.deepEqual(writes,[]);assert.deepEqual(errors,[]);
 console.log('PASS 390 map sheet labelled controls >=44px, opening focus and Escape focus restoration, no writes/errors');
 await context.close();
}finally{await browser?.close();await server.close();await rm(cacheDir,{recursive:true,force:true});}
