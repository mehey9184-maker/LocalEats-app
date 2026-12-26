import{createServer}from'vite';import{chromium}from'playwright';import assert from'node:assert/strict';import{plugins}from'./short-checkout-consent-preview-build.mjs';
const server=await createServer({root:process.cwd(),configFile:false,plugins,server:{host:'127.0.0.1',port:0}});let b;
try{await server.listen();b=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage']}:{})});for(const width of [320,390,1440]){const c=await b.newContext({viewport:{width,height:width===320?568:844},serviceWorkers:'block',reducedMotion:'reduce'});
 let external=0;await c.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():(external++,r.abort()));const p=await c.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto('http://127.0.0.1:'+server.httpServer.address().port+'/tests/short-checkout-consent-fixture.html');
 await p.getByRole('button',{name:/View cart/}).click();await p.getByRole('dialog',{name:'Your cart'}).waitFor();await p.getByRole('button',{name:/Proceed to Checkout/}).click();
 const review=p.getByRole('button',{name:'Review order',exact:true});await review.waitFor();assert.equal(await p.getByRole("progressbar",{name:"Order progress"}).getAttribute("aria-valuenow"),"2");
 assert.equal(await p.getByLabel('Cash',{exact:true}).count(),0);assert.equal(await p.getByText('Enter Credit / Debit Card Payment Details').count(),0);
 await review.click();
 await p.getByLabel('Cash',{exact:true}).waitFor();assert.ok(await p.getByLabel('Cash',{exact:true}).isChecked());
 await p.getByLabel('Physical card machine',{exact:true}).check();await p.getByRole('button',{name:'Check pickup price',exact:true}).click();
 await p.getByText('Checking pickup price…',{exact:true}).first().waitFor();
 const place=p.getByRole('button',{name:/Place order · R 25\.00/i});await place.waitFor();await p.getByText("Service fee",{exact:true}).waitFor();await p.getByText("Promotion",{exact:true}).waitFor();await p.getByText("Total to pay at shop",{exact:true}).waitFor();assert.equal(await p.getByRole("progressbar",{name:"Order progress"}).getAttribute("aria-valuenow"),"3");assert.ok(await place.isEnabled());assert.equal(await p.getByText('I agree to the quoted total.').count(),0);
 await place.click();await p.getByText('Placing pickup order…',{exact:true}).first().waitFor();
 await p.getByRole('heading',{name:'Order sent',exact:true}).waitFor();assert.equal(await p.locator('dialog:modal').count(),1);assert.equal(await p.getByRole('progressbar',{name:'Order progress'}).getAttribute('aria-valuenow'),'4');assert.match(await p.locator('dialog:modal').innerText(),/Order #demo-ord/);
 await p.getByRole('button',{name:'Back to Home',exact:true}).click();await p.getByRole('heading',{name:/Example order sent/}).waitFor();assert.match(await p.getByRole('status').innerText(),/Order sent to My-Kota/);
 await p.getByRole('button',{name:'Privacy & cookies',exact:true}).click();
 await p.locator('#popia-legal-bar').getByRole('button',{name:'Accept',exact:true}).click();
 await p.locator('#cookie-consent-banner').getByRole('button',{name:'Accept All',exact:true}).click();
 await p.reload();await p.getByRole('button',{name:'Privacy & cookies',exact:true}).click();
 await p.waitForFunction(()=>!document.querySelector('#popia-legal-bar')&&!document.querySelector('#cookie-consent-banner'));
 assert.equal(await p.evaluate(()=>localStorage.getItem('localeats_popia_consent')),'acknowledged:v1');
 assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('localeats_cookie_preferences')).analytics),true);
 await p.getByRole('button',{name:'Change cookie preferences'}).click();
 await p.getByText('App improvements',{exact:true}).waitFor();await p.getByRole('button',{name:'Essential Only',exact:true}).click();assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('localeats_cookie_preferences')).analytics),false);
 await p.reload();await p.getByRole('button',{name:'New customer guide'}).click();
 const intro=p.getByRole('dialog',{name:'Welcome to LocalEats!'});await intro.waitFor();
 assert.match(await intro.getByRole('link',{name:'Watch video',exact:true}).getAttribute('href'),/4097580040373737/);
 assert.match(await intro.getByRole('link',{name:'Follow on Facebook',exact:true}).getAttribute('href'),/61597127125744/);
 await intro.getByRole('button',{name:/Continue to LocalEats/}).click();await p.reload();await p.getByRole('button',{name:'New customer guide'}).click();await p.getByText('The optional welcome is shown once.',{exact:false}).waitFor();assert.equal(await intro.count(),0);
 await p.getByRole('button',{name:'Support',exact:true}).click();await p.getByRole('link',{name:/How LocalEats works/}).waitFor();assert.match(await p.getByRole('link',{name:/How LocalEats works/}).getAttribute('href'),/4097580040373737/);
 for(const scenario of ['paused','ineligible']){
  await p.goto('http://127.0.0.1:'+server.httpServer.address().port+'/tests/short-checkout-consent-fixture.html?scenario='+scenario);
  await p.getByRole('button',{name:/View cart/}).click();await p.getByRole('button',{name:/Proceed to Checkout/}).click();
  await p.getByRole('button',{name:scenario==='paused'?'Check pickup price':'Review order',exact:true}).click();
  const unavailable=p.getByRole('button',{name:scenario==='paused'?'Price checked · ordering paused':'Ordering unavailable',exact:true});
  await unavailable.waitFor();assert.equal(await unavailable.isEnabled(),false);
  assert.equal(await p.getByRole('button',{name:/Place order/}).count(),0);
  assert.equal(await p.getByRole('heading',{name:'Order sent',exact:true}).count(),0);
 }
 for(const scenario of ['cash-only','card-only','unconfigured']){
  await p.goto('http://127.0.0.1:'+server.httpServer.address().port+'/tests/short-checkout-consent-fixture.html?scenario='+scenario);
  await p.getByRole('button',{name:/View cart/}).click();await p.getByRole('button',{name:/Proceed to Checkout/}).click();await p.getByRole('button',{name:'Review order',exact:true}).click();
  if(scenario==='cash-only'){
   await p.getByLabel('Cash',{exact:true}).waitFor();assert.equal(await p.getByLabel('Physical card machine',{exact:true}).count(),0);assert.ok(await p.getByRole('button',{name:/Place order/}).isEnabled());
  }else if(scenario==='card-only'){
   const card=p.getByLabel('Physical card machine',{exact:true});await card.waitFor();assert.equal(await p.getByLabel('Cash',{exact:true}).count(),0);assert.equal(await card.isChecked(),false);assert.ok(await p.getByText('Choose an available payment method', {exact:false}).isVisible());
   await card.check();await p.getByRole('button',{name:'Check pickup price',exact:true}).click();await p.getByRole('button',{name:/Place order/}).waitFor();assert.ok(await p.getByRole('button',{name:/Place order/}).isEnabled());
  }else{
   await p.getByText('This shop has not confirmed its payment methods.',{exact:false}).waitFor();assert.equal(await p.getByRole('button',{name:/Place order/}).count(),0);
  }
 }
 assert.deepEqual(errors,[]);assert.equal(external,0);console.log('PASS',width,'cart and two floating sheets, quote and success, retained consent, optional community links and Support');await c.close();
}}finally{await b?.close();await server.close();}
