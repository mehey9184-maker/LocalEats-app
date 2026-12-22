import {chromium} from 'playwright';
import {createServer} from 'vite';
import assert from 'node:assert/strict';
const s=await createServer({server:{host:'127.0.0.1',port:0}});
let browser;
try{
 await s.listen();
 browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage']}:{})});
 for(const [width,height] of [[320,568],[390,844],[768,900],[1440,900]]){
  const c=await browser.newContext({viewport:{width,height},reducedMotion:'reduce',serviceWorkers:'block'});
  await c.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
  const p=await c.newPage();
  await p.goto('http://127.0.0.1:'+s.httpServer.address().port+'/tests/multi-cart-fixture.html');
  const b=p.getByRole('button',{name:/Proceed to Checkout/i});
  await b.waitFor();
  const result=await b.evaluate(el=>{const r=el.getBoundingClientRect();const list=document.querySelector('.overscroll-contain');return {top:r.top,bottom:r.bottom,viewport:innerHeight,visible:el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)),scroll:list.scrollHeight,list:list.clientHeight,horizontal:document.documentElement.scrollWidth>innerWidth};});
  assert.ok(result.visible && result.bottom<=height && result.top>=0 && !result.horizontal,JSON.stringify({width,result}));
  const l=p.locator('.overscroll-contain');await l.evaluate(el=>{el.scrollTop=el.scrollHeight;});
  const last=p.getByText('Demo Kota 5',{exact:true});assert.ok(await last.isVisible());
  await b.click();assert.equal(await p.getByTestId('checkout-count').innerText(),'1');
  console.log('PASS',width,height,result);await c.close();
 }
}finally{await browser?.close();await s.close();}
