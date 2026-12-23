import{createServer}from'vite';import{chromium}from'playwright';import assert from'node:assert/strict';
const s=await createServer({server:{host:'127.0.0.1',port:0}});let b;
try{
 await s.listen();b=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage']}:{})});
 for(const[width,height]of [[320,568],[390,844],[1440,900],[390,400]]){
  const c=await b.newContext({viewport:{width,height},serviceWorkers:'block',reducedMotion:'reduce'});let outbound=0;
  await c.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():(outbound++,r.abort()));
  const p=await c.newPage();await p.goto('http://127.0.0.1:'+s.httpServer.address().port+'/tests/pickup-meal-review-fixture.html');
  const btn=name=>p.getByRole('button',{name,exact:true}),dialog=p.getByRole('dialog');
  const collect=async()=>{await btn('Simulate paid & collected').click();assert.equal(await dialog.count(),0);await btn('Advance 5 min').click();assert.equal(await dialog.count(),0);await btn('Advance 5 min').click();assert.equal(await dialog.count(),0);await btn('Advance 5 min').click();await dialog.waitFor();};
  await collect();
  assert.ok(await p.getByText('Rate My-Kota (example shop).',{exact:true}).isVisible());
  assert.equal(await btn('Rate meal').count(),0);assert.equal(await btn('Rate 4 stars').getAttribute('aria-pressed'),'false');
  assert.ok(await p.getByLabel('Optional comment').isVisible());assert.equal(await btn('Submit review').isEnabled(),false);
  const rect=await dialog.boundingBox();assert.ok(rect.x>=15&&rect.y>=15&&rect.x+rect.width<=width-15&&rect.y+rect.height<=height-15,JSON.stringify(rect));
  for(const n of ['Rate 1 star','Rate 5 stars','Remind me later','Skip','Submit review'])assert.ok((await btn(n).boundingBox()).height>=44,n);
  assert.equal(await p.evaluate(()=>document.querySelector('dialog')?.matches(':modal')),true);
  // Native dialog contains focus and prevents accidental changes behind it.
  await p.keyboard.press('Tab');assert.ok(await p.evaluate(()=>!!document.activeElement?.closest('dialog')));
  await btn('Remind me later').click();assert.equal(await dialog.count(),0);
  await btn('Close app').click();await btn('Advance 1 hour').click();assert.equal(await dialog.count(),0);
  await btn('Open app').click();await dialog.waitFor();await btn('Rate 4 stars').click();
  // No comment required, no separate screen.
  await btn('Submit review').click();assert.match(await p.getByTestId('sim-receipt').innerText(),/4\/5/);
  await btn('Advance 1 hour').click();assert.equal(await dialog.count(),0);
  await btn('Reset demo').click();await collect();await btn('Rate 5 stars').click();
  await p.getByLabel('Optional comment').fill('Very good');await btn('Submit review').click();
  assert.match(await p.getByTestId('sim-receipt').innerText(),/5\/5/);
  await btn('Reset demo').click();await collect();await btn('Skip').click();await btn('Advance 1 hour').click();assert.equal(await dialog.count(),0);
  await btn('Reset demo').click();await collect();await p.keyboard.press('Escape');assert.equal(await dialog.count(),0);
  assert.match(await p.getByTestId('sim-receipt').innerText(),/Reminder set/);
  assert.equal(outbound,0);console.log('PASS',width,height,'one-step modal, safe margins, optional comment, Skip, Later, keyboard, no external calls');await c.close();
 }
}finally{await b?.close();await s.close();}
