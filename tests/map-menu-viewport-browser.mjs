import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createServer} from 'vite';
const server=await createServer({server:{host:'127.0.0.1',port:0}});
let browser;
try {
 await server.listen();const base='http://127.0.0.1:'+server.httpServer.address().port;
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
 for(const [width,height] of [[320,568],[390,844],[1440,900]]){
  const context=await browser.newContext({viewport:{width,height},isMobile:width<600,hasTouch:width<600,reducedMotion:'reduce',serviceWorkers:'block'});
  await context.addInitScript(()=>{const permission=new EventTarget();Object.defineProperty(permission,'state',{get:()=> 'prompt'});const q=navigator.permissions.query.bind(navigator.permissions);navigator.permissions.query=d=>d.name==='geolocation'?Promise.resolve(permission):q(d);navigator.geolocation.getCurrentPosition=ok=>ok({coords:{latitude:-26.011,longitude:28.18,accuracy:12},timestamp:Date.now()});});
  const shop={id:'fixture-shop',name:'Example Kitchen',location:'Example street',lat:-26.01,lng:28.18,category:'Kota',is_active:true,menu_revision:1};
  const menu=Array.from({length:7},(_,i)=>({id:'fixture-food-'+i,shop_id:shop.id,name:i===0?'Example Kota':'Example meal '+i,description:'Fictional menu item for a layout and scrolling check.',price:25+i,is_available:true,category:i%2?'Braai':'Kota'}));const writes=[];
  await context.route('**/*',r=>{const u=new URL(r.request().url());if(!['GET','HEAD'].includes(r.request().method())){writes.push(u.pathname);return r.abort();}if(u.pathname==='/api/v1/catalog/shops')return r.fulfill({json:{success:true,shops:[shop]}});if(u.pathname==='/api/v1/catalog/shops/fixture-shop/menu')return r.fulfill({json:{success:true,menu_items:menu}});return u.hostname==='127.0.0.1'?r.continue():r.abort();});
  const page=await context.newPage();page.setDefaultTimeout(15000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const fit=async(label)=>{const m=await page.evaluate(()=>({h:document.documentElement.scrollHeight,v:window.innerHeight,y:window.scrollY}));assert.ok(m.h<=m.v+1 && m.y===0,`${label}: document must remain fixed ${JSON.stringify(m)}`);};
  await page.goto(base+'/',{waitUntil:'domcontentloaded'});await page.getByRole('button',{name:'Explore local food'}).click();await page.getByRole('button',{name:/Example Kitchen.*Browse menu only/i}).waitFor();await page.locator('#nav-tab-explore').click();await page.getByTitle('Switch to List View').click();await page.getByRole('button',{name:'On Map',exact:true}).click();await page.getByRole('button',{name:'View menu at Example Kitchen',exact:true}).waitFor();await fit('map');await page.getByRole('button',{name:'View menu at Example Kitchen',exact:true}).click();await page.getByRole('heading',{name:'Example Kitchen',exact:true}).waitFor();await fit('store');
  const recovery=page.getByRole('button',{name:'Check location for Example Kota',exact:true});await recovery.click();await page.getByText('Check pickup location',{exact:true}).waitFor();await page.locator('[class*="z-[250]"]').getByRole('button',{name:'Check location',exact:true}).click();await page.getByRole('button',{name:'Add',exact:true}).first().waitFor();await page.getByRole('button',{name:'Add',exact:true}).first().click();
  const dialog=page.getByRole('dialog');await dialog.waitFor();const title=dialog.getByRole('heading').first(),add=dialog.getByRole('button',{name:/Add to Basket/});await title.waitFor();await add.waitFor();
  const contained=async()=>{for(const locator of [title,add]){const b=await locator.boundingBox();assert.ok(b && b.y>=-1 && b.y+b.height<=height+1,'Product name and Add action stay inside viewport');}await fit('quantity sheet');};await contained();
  await dialog.locator('[data-quantity-scroll]').evaluate(el=>el.scrollTop=el.scrollHeight);await contained();
  await add.click();await page.getByRole('button',{name:/View shopping cart: 1 item/}).click();const cart=page.getByRole('dialog',{name:'Your cart'});await cart.waitFor();await fit('cart');await cart.getByRole('button',{name:'Close sheet'}).last().click();await page.locator('#nav-tab-explore').click();await fit('return map');assert.deepEqual(writes,[]);assert.deepEqual(errors,[]);console.log('PASS',width,'map viewport, internal storefront scrolling, fixed quantity name/action, cart, no writes');await context.close();
 }
}finally{await browser?.close();await server.close();}
