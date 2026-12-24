import {chromium} from 'playwright';
import {createServer} from 'vite';
import {mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
const server=await createServer({server:{host:'127.0.0.1',port:0}});
let browser;
const shots=process.env.FIRST_USE_SHOTS||'/tmp/localeats-first-use';
await mkdir(shots,{recursive:true});
try {
 await server.listen();
 const base='http://127.0.0.1:'+server.httpServer.address().port;
 browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 for(const [width,height] of [[320,568],[390,844],[1440,900]]){
  const context=await browser.newContext({viewport:{width,height},reducedMotion:'reduce',colorScheme:'dark',serviceWorkers:'block'});
  const catalog=[],mutations=[],errors=[],catalogResponses=[];
  let releaseCatalog;const catalogGate=new Promise(resolve=>{releaseCatalog=resolve;});
  await context.addInitScript(()=>{
   window.__fixtureLocationChecks=0;
   let saveData=true;
   const connection=new EventTarget();
   Object.defineProperty(connection,"saveData",{get:()=>saveData});
   Object.defineProperty(navigator,"connection",{configurable:true,value:connection});
   window.__setFixtureSaveData=value=>{saveData=value;connection.dispatchEvent(new Event("change"));};
   const query=navigator.permissions.query.bind(navigator.permissions);
   navigator.permissions.query=(descriptor)=>descriptor.name==='geolocation'?Promise.resolve({state:'denied',addEventListener(){},removeEventListener(){}}):query(descriptor);
   navigator.geolocation.getCurrentPosition=(_ok,fail)=>{window.__fixtureLocationChecks++;fail({code:1,PERMISSION_DENIED:1,TIMEOUT:3,message:'Denied in fictional fixture'});};
  });
  await context.route('**/*',async route=>{
   const req=route.request(),u=new URL(req.url());
   if(req.method()!=='GET'&&req.method()!=='HEAD'){mutations.push(u.pathname);return route.abort();}
   if(u.pathname==='/api/v1/catalog/shops'){catalog.push(u.pathname);await catalogGate;return route.fulfill({json:{success:true,shops:[{id:'fixture-shop',name:'Example Kitchen',location:'Example street',lat:-26.01,lng:28.18,category:'Kota',is_active:false,menu_revision:1}]}});}
   if(u.pathname==='/api/v1/catalog/shops/fixture-shop/menu'){catalog.push(u.pathname);return route.fulfill({json:{success:true,menu_items:[{id:'fixture-food',shop_id:'fixture-shop',name:'Example Kota',price:25,is_available:true,category:'Kota'}]}});}
   if(u.hostname==='127.0.0.1')return route.continue();
   return route.abort();
  });
  const page=await context.newPage();page.on('pageerror',error=>errors.push(String(error)));page.on('response',response=>{if(new URL(response.url()).pathname.startsWith('/api/v1/catalog/'))catalogResponses.push([new URL(response.url()).pathname,response.status()]);});
  const browseCard=page.getByRole('button',{name:/Example Kitchen.*Browse menu only/i});
  const waitForCard=async()=>{try{await browseCard.waitFor({timeout:12000});}catch(error){console.error('FIRST_USE_DIAGNOSTIC',width,JSON.stringify({catalog,catalogResponses,errors,body:(await page.locator('body').innerText()).slice(0,2000)}));await page.screenshot({path:shots+'/catalog-failure-'+width+'.png',fullPage:true});throw error;}};
  await page.goto(base+'/',{waitUntil:'domcontentloaded'});
  await page.getByRole('button',{name:'Create an account',exact:true}).click();
  await page.locator('#signup-full-name').fill('Abandoned Example');
  await page.locator('#signup-email').fill('draft@example.invalid');
  await page.locator('#signup-phone').fill('0711234567');
  await page.getByRole('button',{name:'Continue to password'}).click();
  await page.getByText('Step 2 of 4',{exact:true}).waitFor();
  assert.equal(await page.evaluate(()=>JSON.stringify(localStorage.getItem('userProfile')).includes('Abandoned Example')),false);
  await page.getByRole('button',{name:'Go back'}).click();
  await page.getByRole('button',{name:'Go back'}).click();
  await page.getByRole('button',{name:'Explore local food'}).click();
  await page.getByText('Loading shops…',{exact:true}).waitFor();
  assert.equal(await page.locator('#nav-tab-home').count(),1);
  assert.equal(await browseCard.count(),0);
  await page.screenshot({path:shots+'/loading-'+width+'.png',fullPage:false});
  releaseCatalog();
  await waitForCard();
  assert.equal(await page.evaluate(()=>window.__fixtureLocationChecks),0,'Do not invoke GPS for denied first-time browsing');
  await page.getByRole('button',{name:'Check again',exact:true}).click();
  assert.equal(await page.evaluate(()=>window.__fixtureLocationChecks),1);
  await waitForCard();
  assert.equal(await page.getByText('Shops unavailable',{exact:true}).count(),0);
  assert.equal(catalog.filter(x=>x.endsWith('/menu')).length,1,'Location denial must not refetch the public menu');
  // Device dark does not override the business default. Top theme action fits
  // at 320px and shares exactly the same persisted preference as Settings.
  assert.equal(await page.evaluate(()=>document.documentElement.classList.contains('dark')),false);
  assert.equal(await page.evaluate(()=>localStorage.getItem('dark_mode')),null);
  const headerBounds=await page.locator('#home-sticky-header').evaluate(el=>{
   const ids=['#tour-search-bar','button[aria-label="Notifications"]','#customer-theme-toggle','#settings-menu-toggle-btn'];
   const boxes=ids.map(id=>el.querySelector(id).getBoundingClientRect());
   const logo=el.querySelector('svg').getBoundingClientRect();
   return {valid:boxes.every((box,i)=>box.width>=44&&box.height>=44&&box.right<=innerWidth&&box.left>=0&&(i===0?box.left>=logo.right:box.left>=boxes[i-1].right)),scroll:document.documentElement.scrollWidth,viewport:innerWidth};
  });
  assert.ok(headerBounds.valid&&headerBounds.scroll<=headerBounds.viewport+1,JSON.stringify(headerBounds));
  await page.getByRole('button',{name:'Switch to dark mode'}).click();
  await page.waitForFunction(()=>document.documentElement.classList.contains('dark'));
  assert.equal(await page.evaluate(()=>localStorage.getItem('dark_mode')),'true');
  await page.screenshot({path:shots+'/home-'+width+'.png',fullPage:true});
  await page.locator('#settings-menu-toggle-btn').click();
  await page.getByText('Browsing as guest',{exact:true}).waitFor();
  assert.equal(await page.getByText('Abandoned Example',{exact:true}).count(),0);
  assert.equal(await page.getByText('Log Out',{exact:true}).count(),0);
  const dark=page.getByRole('switch',{name:'Dark Mode'});
  const data=page.getByRole('switch',{name:'Data Saver Mode'});
  const repeat=page.getByRole('switch',{name:'Order again'});
  const feedback=page.getByRole('switch',{name:'Touch feedback'});
  assert.equal(await dark.getAttribute('aria-checked'),'true');
  assert.equal(await data.getAttribute('aria-checked'),'true');
  assert.equal(await repeat.getAttribute('aria-checked'),'true');
  assert.equal(await feedback.getAttribute('aria-checked'),'true');
  assert.equal(await page.evaluate(()=>localStorage.getItem('data_saver_enabled')),null);
  await page.emulateMedia({colorScheme:'light'});
  assert.equal(await page.evaluate(()=>document.documentElement.classList.contains('dark')),true);
  await page.evaluate(()=>window.__setFixtureSaveData(false));
  await page.waitForFunction(()=>document.querySelector('[aria-label="Data Saver Mode"]').getAttribute('aria-checked')==='false');
  await data.click();await repeat.click();await feedback.click();
  await page.evaluate(()=>window.__setFixtureSaveData(false));
  assert.equal(await dark.getAttribute('aria-checked'),'true');
  assert.equal(await data.getAttribute('aria-checked'),'true');
  assert.equal(await repeat.getAttribute('aria-checked'),'false');
  assert.equal(await feedback.getAttribute('aria-checked'),'false');
  assert.equal(await page.evaluate(()=>localStorage.getItem('order_again_enabled')),'false');
  assert.equal(await page.evaluate(()=>localStorage.getItem('haptic_enabled')),'false');
  const settingsBounds=await page.evaluate(()=>[...document.querySelectorAll('[role=switch]')].map(el=>({width:el.clientWidth,scroll:el.scrollWidth,height:el.clientHeight})));
  assert.ok(settingsBounds.every(el=>el.width>=44&&el.height>=44&&el.scroll<=el.width+1),JSON.stringify(settingsBounds));
  await page.screenshot({path:shots+'/preferences-'+width+'.png',fullPage:false});
  await dark.click();
  await page.getByRole('button',{name:'Use device data preference'}).click();
  await page.waitForFunction(()=>!document.documentElement.classList.contains('dark')&&document.querySelector('[aria-label="Data Saver Mode"]').getAttribute('aria-checked')==='false');
  assert.equal(await page.evaluate(()=>localStorage.getItem('dark_mode')),'false');
  assert.equal(await page.evaluate(()=>localStorage.getItem('data_saver_enabled')),null);
  await page.getByRole('button',{name:'Review privacy information'}).click();
  await page.locator('#popia-modal-container').waitFor();
  const dimensions=await page.locator('#popia-modal-container').evaluate(el=>({width:el.clientWidth,scroll:el.scrollWidth}));
  assert.ok(dimensions.scroll<=dimensions.width+1,JSON.stringify(dimensions));
  await page.getByRole('button',{name:'Your choices',exact:true}).click();
  await page.screenshot({path:shots+'/privacy-'+width+'.png',fullPage:false});
  await page.locator('#popia-close-btn').click();
  await page.locator('#nav-tab-orders').click();
  await page.getByText('Sign in to track your pickup',{exact:true}).waitFor();
  await page.getByRole('button',{name:'Sign in',exact:true}).click();
  await page.getByRole('heading',{name:/Welcome back/i}).waitFor();
  assert.equal(await page.locator('#apple-oauth-btn').count(),0);
  await page.screenshot({path:shots+'/signin-'+width+'.png',fullPage:true});
  assert.deepEqual(mutations,[],'No non-GET request is permitted in this rehearsal');
  assert.deepEqual(errors,[]);
  await context.close();
  console.log('PASS first-use browser',width,'browse-only menu, GPS denial, guest state, privacy, tracking, sign-in');
 }
} finally {await browser?.close();await server.close();}
