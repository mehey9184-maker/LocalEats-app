import{chromium}from'playwright';import{createServer}from'vite';import assert from'node:assert/strict';import{mkdir}from'node:fs/promises';
const server=await createServer({server:{host:'127.0.0.1',port:0}});let browser;
const dir=process.env.NOTIF_SHOTS||'/tmp/localeats-notification-rehearsal';await mkdir(dir,{recursive:true});
try{await server.listen();browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage']}:{})});
for(const width of [320,390,1440]){
 const context=await browser.newContext({viewport:{width,height:width===320?568:844},serviceWorkers:'block',reducedMotion:'reduce'});let external=0;
 await context.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():(external++,r.abort()));
 const p=await context.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto('http://127.0.0.1:'+server.httpServer.address().port+'/tests/customer-notification-preview-fixture.html');
 const badge=p.getByRole('button',{name:'Notifications, 1 unread'});
 await badge.waitFor();await p.screenshot({path:dir+'/alert-'+width+'.png'});
 await p.getByRole('button',{name:'View pickup',exact:true}).click();await p.getByRole('heading',{name:'Example Kota Kitchen',exact:true}).waitFor();
 await p.getByRole('button',{name:'Alert example'}).click();await p.getByRole('button',{name:'Notifications',exact:true}).waitFor();
 assert.equal(await badge.count(),0);
 await p.getByRole('button',{name:'Inbox',exact:true}).click();
 await p.getByRole('link',{name:'Directions',exact:true}).waitFor();
 assert.match(await p.getByRole('link',{name:'Directions',exact:true}).getAttribute('href'),/^https:\/\/www.google.com\/maps\/dir\//);
 await p.screenshot({path:dir+'/inbox-'+width+'.png'});
 await p.getByRole('button',{name:'Settings',exact:true}).first().click();
 const opt=p.getByRole('checkbox',{name:/Shop updates/});await opt.waitFor();assert.equal(await opt.isChecked(),false);await opt.check();await opt.uncheck();
 await opt.scrollIntoViewIfNeeded();await p.screenshot({path:dir+'/settings-'+width+'.png'});
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
 assert.deepEqual(errors,[]);assert.equal(external,0);
 console.log('PASS',width,'preview badge, pickup action, verified directions and explicit shop update toggle');await context.close();
}
}finally{await browser?.close();await server.close();}
