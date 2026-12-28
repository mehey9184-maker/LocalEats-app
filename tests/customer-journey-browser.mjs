import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createServer} from 'vite';
import {mkdir,mkdtemp,rm} from 'node:fs/promises';
const cacheDir=await mkdtemp('/tmp/localeats-journey-vite-');
// Both modes use the same synthetic catalog. All non-GET/HEAD and non-local requests are blocked.
async function runJourney(enabled){
const server=await createServer({cacheDir,define:{'import.meta.env.VITE_PICKUP_ORDERING_ENABLED':JSON.stringify(String(enabled))},server:{host:'127.0.0.1',port:0}});
const shots=process.env.JOURNEY_SHOTS||'/tmp/localeats-customer-journey';
await mkdir(shots,{recursive:true});
let browser;
try{
 await server.listen();
 const base='http://127.0.0.1:'+server.httpServer.address().port;
 browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage']}:{})});
 for(const [width,height] of [[320,568],[390,844],[1440,900]]){
  const context=await browser.newContext({viewport:{width,height},reducedMotion:'reduce',serviceWorkers:'block'});
  const writes=[],errors=[];
  await context.addInitScript(()=>{
   let mode='denied';
   window.__gpsCalls=0;
   const permission=new EventTarget();
   Object.defineProperty(permission,'state',{get:()=>mode==='denied'?'denied':'granted'});
   const query=navigator.permissions.query.bind(navigator.permissions);
   navigator.permissions.query=d=>d.name==='geolocation'?Promise.resolve(permission):query(d);
   window.__gpsMode=(next,notify=false)=>{mode=next;if(notify)permission.dispatchEvent(new Event('change'));};
   navigator.geolocation.getCurrentPosition=(ok,fail)=>{
    window.__gpsCalls++;
    if(mode==='denied')return fail({code:1,PERMISSION_DENIED:1,TIMEOUT:3,message:'Denied in isolated fixture'});
    ok({coords:{latitude:mode==='far'?-26.10:-26.011,longitude:28.18,accuracy:mode==='imprecise'?501:mode==='moderate'?292:20},timestamp:mode==='stale'?Date.now()-180000:Date.now()});
   };
   // Never call a real location provider in the isolated browser. The
   // bounded helper's timing, refinement and cleanup are tested separately.
   navigator.geolocation.watchPosition=(ok,fail)=>{
    window.__lateGPS=()=>ok({coords:{latitude:-26.011,longitude:28.18,accuracy:50},timestamp:Date.now()});
    if(mode==="moderate")window.__finishModerate=()=>fail({code:2,message:"No refined fixture fix"});
    else fail({code:2,message:"No refined fixture fix"});
    return 42;
   };
   navigator.geolocation.clearWatch=()=>{};
  });
  const shop={id:'fixture-shop',name:'Example Kitchen',location:'Example street',lat:-26.01,lng:28.18,category:'Kota',is_active:true,menu_revision:1};
  const menu=[{id:'fixture-food',shop_id:shop.id,name:'Example Kota',price:25,is_available:true,category:'Kota'},{id:'fixture-food-2',shop_id:shop.id,name:'Example sold out',price:30,is_available:false,category:'Kota'}];
  await context.route('**/*',async route=>{
   const req=route.request(),u=new URL(req.url());
   if(!['GET','HEAD'].includes(req.method())){writes.push(u.pathname);return route.abort();}
   if(u.pathname==='/api/v1/catalog/shops')return route.fulfill({json:{success:true,shops:[shop]}});
   if(u.pathname==='/api/v1/catalog/shops/fixture-shop/menu')return route.fulfill({json:{success:true,menu_items:menu}});
   if(u.hostname==='127.0.0.1')return route.continue();
   return route.abort();
  });
  const page=await context.newPage();page.setDefaultTimeout(30000);page.on('pageerror',e=>errors.push(e.message));
  try {
  await page.goto(base+'/',{waitUntil:'domcontentloaded'});
  await page.getByRole('button',{name:'Explore local food'}).click();
  const card=page.getByRole('button',{name:/Example Kitchen.*Browse menu only/i});
  await card.waitFor();
  assert.match(await card.getAttribute('aria-label'),enabled?/Location needed to order/:/Ordering paused/);
  await page.locator('#nav-tab-discover').click();
  await page.getByRole('heading',{name:'Discover',exact:true}).waitFor();
  await page.getByRole('button',{name:/View menu at Example Kitchen for Example Kota/}).waitFor();
  assert.match(await page.locator('article').filter({hasText:'Example Kota'}).first().innerText(),enabled?/Location needed · Browse only/:/Ordering paused · Browse only/);
  await page.locator('#nav-tab-explore').click();
  await page.getByTitle('Switch to List View').click();
  await page.getByRole('button',{name:'On Map',exact:true}).click();
  await page.getByRole('button',{name:'View menu at Example Kitchen',exact:true}).waitFor();
  assert.equal(await page.getByText('120+ reviews',{exact:true}).count(),0);
  await page.getByText('No rating available',{exact:true}).last().waitFor();
  await page.getByRole('button',{name:'View menu at Example Kitchen',exact:true}).click();
  await page.getByRole('heading',{name:'Example Kitchen',exact:true}).waitFor();
  await page.locator('#nav-tab-explore').click();
  await page.getByTitle('Switch to List View').click();
  await page.getByRole('button',{name:'Browse Menu Only',exact:true}).waitFor();
  await page.locator('#nav-tab-home').click();
  await card.click();
  await page.getByRole('heading',{name:'Example Kitchen',exact:true}).waitFor();
  const recovery=page.getByRole('button',{name:'Check location for Example Kota',exact:true});
  await recovery.waitFor();
  await page.getByText(enabled?'Location needed to order':'Location is optional',{exact:true}).waitFor();
  if(!enabled){
    assert.equal(await page.getByText('Location needed to order',{exact:true}).count(),0);
    await page.getByText(/Ordering paused.*No order will be sent/).waitFor();
  }
  assert.equal(await page.evaluate(()=>window.__gpsCalls),0);
  await recovery.click();await page.getByText('Check pickup location',{exact:true}).waitFor();
  assert.equal(await page.evaluate(()=>window.__gpsCalls),0,'Explanation before device prompt');
  await page.getByRole('button',{name:'Not now',exact:true}).click();
  assert.equal(await page.evaluate(()=>window.__gpsCalls),0);
  await recovery.focus();await recovery.press('Enter');
  await page.getByText('Check pickup location',{exact:true}).waitFor();
  await page.getByRole('button',{name:'Check location',exact:true}).last().click();
  await page.getByText(/Location access denied\. Allow location in settings/).waitFor();
  assert.equal(await page.evaluate(()=>window.__gpsCalls),1);
  await page.getByText('Check pickup location',{exact:true}).waitFor({state:'hidden'});
  await page.evaluate(()=>window.scrollTo(0,0));
  await page.screenshot({path:shots+'/denied-'+width+'.png',fullPage:false});
  for(const mode of ['stale','imprecise']){
   await page.evaluate(mode=>window.__gpsMode(mode),mode);
   await recovery.click();await page.getByText('Check pickup location',{exact:true}).waitFor();
   await page.getByRole('button',{name:'Check location',exact:true}).last().click();
   await page.getByText(/Location is not accurate or recent enough/).waitFor();
   await recovery.waitFor();
   await page.getByText('Check pickup location',{exact:true}).waitFor({state:'hidden'});
  }
  // A 292 m fix is useful well inside the boundary. The progress popup
  // can be cancelled, and a late provider callback cannot unlock the item.
  await page.evaluate(()=>window.__gpsMode('moderate'));
  await recovery.click();await page.getByText('Check pickup location',{exact:true}).waitFor();
  await page.getByRole('button',{name:'Check location',exact:true}).last().click();
  const locationProgress=page.getByRole('dialog',{name:'Finding your pickup location'});
  await locationProgress.waitFor();await page.getByText(/292 m accuracy/).waitFor();
  await page.screenshot({path:shots+'/locating-'+width+'.png',fullPage:false});
  await locationProgress.getByRole('button',{name:'Cancel and keep browsing'}).click();
  await page.evaluate(()=>window.__lateGPS());await recovery.waitFor();
  assert.equal(await page.getByRole('button',{name:'Add',exact:true}).count(),0);
  await recovery.click();await page.getByText('Check pickup location',{exact:true}).waitFor();
  await page.getByRole('button',{name:'Check location',exact:true}).last().click();
  await locationProgress.waitFor();await page.getByText(/292 m accuracy/).waitFor();
  await page.evaluate(()=>window.__finishModerate());
  await page.getByRole('button',{name:'Add',exact:true}).waitFor();
  await page.evaluate(()=>window.__gpsMode('denied',true));await recovery.waitFor();
  await page.evaluate(()=>window.__gpsMode('far'));
  await recovery.click();await page.getByText('Check pickup location',{exact:true}).waitFor();
  await page.getByRole('button',{name:'Check location',exact:true}).last().click();
  await page.getByText('Outside your pickup area',{exact:true}).waitFor();
  await page.getByRole('button',{name:'Outside area',exact:true}).first().waitFor();
  await page.getByText('Check pickup location',{exact:true}).waitFor({state:'hidden'});
  await page.evaluate(()=>window.scrollTo(0,0));
  await page.screenshot({path:shots+'/outside-'+width+'.png',fullPage:false});
  await page.evaluate(()=>window.__gpsMode('denied',true));await recovery.waitFor();
  await page.evaluate(()=>window.__gpsMode('near'));
  await recovery.click();await page.getByText('Check pickup location',{exact:true}).waitFor();
  await page.getByRole('button',{name:'Check location',exact:true}).last().click();
  await page.getByRole('button',{name:'Add',exact:true}).waitFor();
  assert.equal(await page.getByText(/Location access denied\. Allow your real location to discover/).count(),0,'Successful location clears obsolete denial toast');
  assert.equal(await page.getByText('Example sold out',{exact:true}).count(),0,'Unavailable items excluded from public menu');
  await page.getByRole('button',{name:'Add',exact:true}).click();
  await page.getByRole('button',{name:/Add to Basket/}).click();
  await page.getByRole('button',{name:/View shopping cart: 1 item/}).click();
  const cart=page.getByRole('dialog',{name:'Your cart'});
  await cart.waitFor();
  assert.match(await cart.innerText(),/Example Kota/);
  assert.match(await cart.innerText(),/Promotion · R0\.00/);
  assert.match(await cart.innerText(),/Estimated pay at shop\s+R 25\.00/);
  const proceed=cart.getByRole('button',{name:/Proceed to Checkout/});
  if(enabled){
    await proceed.waitFor();
    await page.screenshot({path:shots+'/cart-'+width+'.png',fullPage:false});
    await proceed.click();
    await page.getByRole('heading',{name:/Welcome back/i}).waitFor();
    await page.screenshot({path:shots+'/guest-signin-'+width+'.png',fullPage:false});
  }else{
    assert.equal(await proceed.count(),0);
    const estimate=cart.getByText(/Ordering paused · Estimate R25\.00/);
    await estimate.waitFor();
    const bounds=await estimate.boundingBox();
    assert.ok(bounds.y>=0 && bounds.y+bounds.height<=height,'Estimate must be visible without scrolling');
    const browse=cart.getByRole('button',{name:'Keep browsing'});
    assert.ok((await browse.boundingBox()).height>=44);
    await page.screenshot({path:shots+'/cart-paused-'+width+'.png'});
    await browse.click();
    await cart.waitFor({state:'hidden'});
    await page.getByRole('button',{name:/View shopping cart: 1 item/}).click();
    await browse.waitFor();
    assert.equal(await page.getByRole('heading',{name:/Welcome back/i}).count(),0);
  }
  assert.deepEqual(writes,[],'No external order or account writes');
  assert.deepEqual(errors,[]);
  console.log('PASS',width,'guest menu, consent before GPS, keyboard, denial, outside 4km, revoke/retry, eligible, unavailable, cart',enabled?'and auth gate':'and paused return with basket intact');
  } catch (error) { console.error('JOURNEY FAILURE',width,error, (await page.locator('body').innerText()).slice(0,2500)); await page.screenshot({path:shots+'/failure-'+width+'.png',fullPage:false}); throw error; }
  await context.close();
 }
}finally{await browser?.close();await server.close();await rm(cacheDir,{recursive:true,force:true});}
}
await runJourney(false);
await runJourney(true);
