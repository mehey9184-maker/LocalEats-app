import {chromium} from 'playwright';
import {createServer} from 'vite';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import assert from 'node:assert/strict';
import {scan,summarize} from './ux01-measure.mjs';
const root=process.cwd(),out=resolve(process.argv[2]);mkdirSync(out,{recursive:true});
const server=await createServer({root,configFile:join(root,'vite.config.ts'),server:{host:'127.0.0.1',port:0}});
let browser;
try{
 await server.listen();const origin='http://127.0.0.1:'+server.httpServer.address().port;
 browser=await chromium.launch({headless:true});let cases=0;
 for(const [width,height] of [[320,568],[390,844],[768,1024],[1366,900]])for(const mode of ['no-preference','reduce']){
  const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:width<500,hasTouch:width<500,reducedMotion:mode,serviceWorkers:'block',permissions:[]});
  const writes=[],errors=[],outbound=new Set();
  await ctx.route('**/*',r=>{const req=r.request(),u=new URL(req.url());if(!['GET','HEAD'].includes(req.method())){writes.push(req.method());return r.abort();}if(u.origin===origin)return r.continue();outbound.add(u.hostname);return r.abort();});
  const p=await ctx.newPage();p.on('pageerror',e=>errors.push(String(e)));p.setDefaultTimeout(15000);
  const key=width+'-'+mode,shell=p.getByTestId('ux06-shell');
  const record=[];
  async function capture(name){await p.waitForTimeout(650);const data=await p.evaluate(scan);const summary=summarize(data);record.push({name,data,summary});await p.screenshot({path:join(out,key+'-'+name+'.png'),fullPage:false});console.log('UX06_STAGE '+JSON.stringify({key,name,...summary}));}
  const qty=async n=>assert.equal(await shell.getAttribute('data-cart-qty'),String(n));
  try{
   await p.goto(origin+'/tests/ux06-customer-journey-fixture.html',{waitUntil:'domcontentloaded'});await p.getByRole('button',{name:'Explore local food'}).waitFor();
   await capture('01-welcome');
   await p.getByRole('button',{name:'Explore local food'}).click();
   await p.getByRole('button',{name:/Browse Only Kitchen.*Location needed/}).waitFor();await capture('02-home');
   await p.getByRole('button',{name:/Browse Only Kitchen.*Location needed/}).click();await p.getByRole('button',{name:'Location needed',exact:true}).click();await qty(0);
   await p.getByText(/Location needed: You can browse real menus/).waitFor();await capture('03-muted-explanation');
   await p.getByRole('button',{name:'Dismiss notification'}).click();await p.getByRole('button',{name:'Back to kitchens (fixture)'}).click();
   await p.getByRole('button',{name:/Demo Kitchen.*View menu/}).click();await p.getByRole('button',{name:'Add',exact:true}).waitFor();await capture('04-menu');
   await p.getByRole('button',{name:'Add',exact:true}).click();await qty(1);
   await p.getByRole('button',{name:/View shopping cart: 1 item/}).click();const dialog=p.getByRole('dialog',{name:'Your Food Cart'});await dialog.waitFor();await capture('05-cart');
   await dialog.getByRole('button',{name:'Increase quantity of Classic Demo Kota'}).click();await qty(2);
   await dialog.getByRole('button',{name:'Decrease quantity of Classic Demo Kota'}).click();await qty(1);
   await dialog.getByRole('button',{name:/Proceed to Checkout/}).click();
   await p.getByText('Secure Checkout',{exact:true}).waitFor();await p.getByText(/Ordering is temporarily disabled/).waitFor();await qty(1);await capture('06-checkout-details');
   await p.getByRole('button',{name:/Continue to Payment Method/}).first().click();await p.getByRole('button',{name:/Continue to Final Review/}).first().waitFor();await capture('07-checkout-payment');
   await p.getByRole('button',{name:/Continue to Final Review/}).first().click();
   await p.getByText(/Pay cash at the shop/).first().waitFor();await capture('08-checkout-review');
   await qty(1);assert.equal(await p.getByRole('button',{name:/Place pickup order/i}).count(),0);
   assert.deepEqual(errors,[]);assert.deepEqual(writes,[]);
   writeFileSync(join(out,key+'.json'),JSON.stringify({key,record,errors,writes,blockedHosts:[...outbound],scope:'mounted components with synthetic route and cart state, no actual App router, no quote or order submission'},null,2));cases++;
  }finally{await ctx.close();}
 }
 console.log('UX06_JOURNEY_PASS '+JSON.stringify({cases,stages:cases*8,scope:'actual Welcome, ShopCard, MenuItemCard, navigation, CartDrawer, CheckoutScreen; synthetic composition and zero writes; no live GPS/auth/order'}));
}finally{await browser?.close();await server.close();}
