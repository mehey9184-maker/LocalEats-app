import {createServer} from 'vite';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const server=await createServer({server:{host:'127.0.0.1',port:0}});let browser;
try{
 await server.listen();const origin=`http://127.0.0.1:${server.httpServer.address().port}`;
 browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']}:{})});
 for(const width of [320,390]){
  const context=await browser.newContext({viewport:{width,height:844},serviceWorkers:'block',reducedMotion:'reduce'});const blocked=[];
  await context.route('**/*',r=>{if(new URL(r.request().url()).origin===origin||r.request().url().startsWith('data:'))return r.continue();blocked.push(r.request().url());return r.abort();});
  const page=await context.newPage();const errors=[];page.on('pageerror',error=>errors.push(error.message));await page.goto(`${origin}/tests/customer-reviewed-polish-fixture.html`);
  const track=page.getByRole('button',{name:'Track',exact:true});await track.waitFor();assert.equal(await track.count(),1);
  const card=page.locator('[data-home-pickup-tracker="true"]');assert.equal(await card.getByRole('button').count(),2);
  const description=await track.getAttribute('aria-describedby');assert.ok(description);assert.match(await page.locator(`[id="${description}"]`).innerText(),/Ready for pickup/);
  // Wait for the existing entrance animation to settle before measuring the target.
  await page.waitForFunction(()=>{const button=[...document.querySelectorAll('[data-home-pickup-tracker="true"] button')].find(el=>el.textContent.trim()==="Track");return button&&button.getBoundingClientRect().height>=43.99&&button.getBoundingClientRect().width>=43.99;});
  assert.ok((await track.boundingBox()).height>=43.99);assert.ok((await track.boundingBox()).width>=43.99);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  // Move via the actual keyboard tab order from Minimize to the sole Track action.
  await card.getByRole('button',{name:'Minimize live tracker'}).focus();await page.keyboard.press('Shift+Tab');assert.ok(await track.evaluate(e=>e===document.activeElement&&e.matches(':focus-visible')));
  await page.keyboard.press('Enter');await page.getByRole('heading',{name:'Track pickup',exact:true}).waitFor();assert.match(await page.locator('main').innerText(),/Unpaid · Pay at shop/);assert.match(await page.locator('main').innerText(),/R 25\.00/);
  assert.equal(blocked.length,0,'Unexpected external requests: '+blocked.join(','));assert.deepEqual(errors,[]);console.log(`PASS ${width}px native Tracker keyboard, focus, target size, and unchanged pickup/payment; external requests 0`);await context.close();
 }
}finally{await browser?.close();await server.close();}
