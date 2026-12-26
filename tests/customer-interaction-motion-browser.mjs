import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createServer} from 'vite';
import {mkdtemp,rm} from 'node:fs/promises';
const cacheDir=await mkdtemp('/tmp/localeats-motion-vite-');
const server=await createServer({cacheDir,server:{host:'127.0.0.1',port:0}});
let browser;
try{
 await server.listen();const base='http://127.0.0.1:'+server.httpServer.address().port;
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
 for(const [width,height,reduce] of [[320,568,false],[390,844,false],[1440,900,false],[390,844,true]]){
  const context=await browser.newContext({viewport:{width,height},reducedMotion:reduce?'reduce':'no-preference',serviceWorkers:'block'});
  await context.addInitScript(()=>{let permission=new EventTarget();Object.defineProperty(permission,'state',{get:()=> 'prompt'});const q=navigator.permissions.query.bind(navigator.permissions);navigator.permissions.query=d=>d.name==='geolocation'?Promise.resolve(permission):q(d);navigator.geolocation.getCurrentPosition=ok=>ok({coords:{latitude:-26.011,longitude:28.18,accuracy:12},timestamp:Date.now()});});
  const shop={id:'fixture-shop',name:'Example Kitchen',location:'Example street',lat:-26.01,lng:28.18,category:'Kota',is_active:true,menu_revision:1};
  const menu=[{id:'fixture-food',shop_id:shop.id,name:'Example Kota',description:'Fictional meal',price:25,is_available:true,category:'Kota'}];
  const writes=[],apiRequests=[],errors=[];
  await context.route('**/*',r=>{const u=new URL(r.request().url());if(!['GET','HEAD'].includes(r.request().method())){writes.push(u.pathname);return r.abort();}if(u.pathname==='/api/v1/catalog/shops'){apiRequests.push(u.pathname);return r.fulfill({json:{success:true,shops:[shop]}});}if(u.pathname==='/api/v1/catalog/shops/fixture-shop/menu'){apiRequests.push(u.pathname);return r.fulfill({json:{success:true,menu_items:menu}});}return u.hostname==='127.0.0.1'?r.continue():r.abort();});
  const page=await context.newPage();page.setDefaultTimeout(15000);page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+'/',{waitUntil:'domcontentloaded'});await page.getByRole('button',{name:'Explore local food'}).click();
  const card=page.getByRole('button',{name:/Example Kitchen.*Browse menu only/i});await card.waitFor();
  const indicator=page.locator('[data-nav-indicator=true]');await indicator.waitFor();
  const moving=await page.evaluate(async()=>{
   const el=document.querySelector('[data-nav-indicator=true]');const initial=el.getBoundingClientRect().x;
   const map=document.querySelector('#nav-tab-explore');const goal=map.getBoundingClientRect().x;
   map.click();const samples=[];const start=performance.now();
   while(performance.now()-start<330) {await new Promise(requestAnimationFrame);samples.push(el.getBoundingClientRect().x);}
   return {initial,goal,samples,final:el.getBoundingClientRect().x,selected:map.getAttribute('aria-current'),duration:getComputedStyle(el).transitionDuration};
  });
  assert.equal(moving.selected,'page');
  assert.ok(Math.abs(moving.final-moving.goal)<1.5,JSON.stringify(moving));
  if(reduce)assert.match(moving.duration,/^0s/);
  else assert.ok(moving.samples.some(x=>x>moving.initial+2&&x<moving.goal-2),JSON.stringify(moving));
  await page.locator('#nav-tab-home').click();await card.waitFor();const search=page.getByRole('button',{name:'Search stores'});await search.waitFor();
  const overlay=page.locator('[data-search-motion=true]');assert.equal(await overlay.getAttribute('inert'),'');
  const before=apiRequests.length;
  const searchMotion=await page.evaluate(async()=>{
   const el=document.querySelector('[data-search-motion=true]');const scale=()=>new DOMMatrix(getComputedStyle(el).transform).a;
   const initial=scale();document.querySelector('#tour-search-bar').click();const samples=[];const start=performance.now();
   while(performance.now()-start<310){await new Promise(requestAnimationFrame);samples.push(scale());}
   return{initial,samples,final:scale(),duration:getComputedStyle(el).transitionDuration,focus:document.activeElement?.id};
  });
  assert.equal(searchMotion.focus,'header-search-input');assert.ok(Math.abs(searchMotion.final-1)<.02);
  if(reduce)assert.match(searchMotion.duration,/^0s/);
  else assert.ok(searchMotion.samples.some(x=>x>.83&&x<.98),JSON.stringify(searchMotion));
  const input=page.getByRole('textbox',{name:'Search local kitchens'});await input.fill('Example');await input.press('Escape');await search.waitFor();await page.waitForFunction(()=>document.activeElement?.id==='tour-search-bar');
  assert.equal(apiRequests.length,before,'Search expansion and filtering add no network reads');
  await card.click();await page.getByRole('heading',{name:'Example Kitchen',exact:true}).waitFor();
  await page.getByRole('button',{name:'Check location for Example Kota',exact:true}).click();await page.getByText('Check pickup location',{exact:true}).waitFor();await page.locator('[class*="z-[250]"]').getByRole('button',{name:'Check location',exact:true}).click();await page.getByRole('button',{name:'Add',exact:true}).first().click();
  const dialog=page.getByRole('dialog');await dialog.waitFor();
  const plus=dialog.getByRole('button',{name:'Increase quantity',exact:true});await plus.scrollIntoViewIfNeeded();const value=dialog.locator('[data-quantity-value]');await value.waitFor();const frame=await value.evaluate(el=>el.parentElement.parentElement.getBoundingClientRect().width);
  await plus.click();await plus.click();
  assert.equal(await value.getAttribute('data-quantity-value'),'3');assert.equal(await value.textContent(),'3');assert.ok(Math.abs((await value.evaluate(el=>el.parentElement.parentElement.getBoundingClientRect().width))-frame)<1);
  const animation=await value.evaluate(el=>getComputedStyle(el).animationName);assert.equal(animation,reduce?'none':'le-quantity-enter');
  const add=dialog.getByRole('button',{name:/Add to Basket/});assert.match(await add.innerText(),/75\.00/);await add.click();
  await page.getByRole('button',{name:/View shopping cart: 3 items/}).click();const cart=page.getByRole('dialog',{name:'Your cart'});await cart.waitFor();
  await cart.getByRole('button',{name:'Increase quantity of Example Kota',exact:true}).click();assert.equal(await cart.locator('[data-quantity-value]').textContent(),'4');
  assert.deepEqual(writes,[]);assert.deepEqual(errors,[]);
  console.log('PASS',width,reduce?'reduced':'normal','smooth navigation, search focus/zero extra reads, immediate quantities and accurate total; no writes');
  await context.close();
 }
}finally{await browser?.close();await server.close();await rm(cacheDir,{recursive:true,force:true});}
