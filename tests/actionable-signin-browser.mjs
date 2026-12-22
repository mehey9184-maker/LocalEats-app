import{createServer}from'vite';import{chromium}from'playwright';import assert from'node:assert/strict';
const server=await createServer({server:{host:'127.0.0.1',port:0}});let b;
try{await server.listen();b=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage']}:{})});
for(const width of [320,390,1440]){const c=await b.newContext({viewport:{width,height:width===320?568:844},serviceWorkers:'block',reducedMotion:width===320?'reduce':'no-preference'});let auth=0;
await c.route('**/*',r=>{if(new URL(r.request().url()).hostname==='127.0.0.1')return r.continue();if(/identitytoolkit|securetoken/.test(r.request().url()))auth++;return r.abort();});
const p=await c.newPage();await p.goto('http://127.0.0.1:'+server.httpServer.address().port+'/tests/login-feedback-fixture.html');
const email=p.locator('#login-email-input'),password=p.locator('#login-password-input');await email.fill('person-at-example');await p.locator('#login-submit-btn').click();
assert.equal(await email.getAttribute('aria-invalid'),'true');assert.equal(await password.getAttribute('aria-invalid'),'true');
assert.match(await p.locator('#login-email-error').innerText(),/name@example.com/);assert.equal(await email.evaluate(e=>document.activeElement===e),true);
assert.equal(await email.evaluate(e=>getComputedStyle(e).animationName),width===320?'none':'localeats-field-nudge');
await email.fill('name@example.com');assert.equal(await email.getAttribute('aria-invalid'),'false');assert.equal(auth,0);console.log('PASS sign-in warning',width);await c.close();}
}finally{await b?.close();await server.close();}
