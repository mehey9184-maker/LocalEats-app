import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createServer} from 'vite';
import {mkdtemp,rm} from 'node:fs/promises';
const cacheDir=await mkdtemp('/tmp/localeats-low-recovery-vite-');
const server=await createServer({cacheDir,server:{host:'127.0.0.1',port:0}});
let browser;
try{await server.listen();const origin='http://127.0.0.1:'+server.httpServer.address().port;
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
 for(const width of [320,390]){const c=await browser.newContext({viewport:{width,height:740},serviceWorkers:'block'});await c.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());const p=await c.newPage();await p.goto(origin+'/tests/pilot-low-recovery-fixture.html');const b=p.getByRole('button',{name:'Try Again'});await b.waitFor();const box=await b.boundingBox();assert.ok(box.width>=44&&box.height>=44,JSON.stringify(box));assert.equal(await b.getAttribute('type'),'button');await p.evaluate(()=>window.__recoverWidget());await b.focus();await b.press('Enter');await p.getByText('Widget recovered',{exact:true}).waitFor();console.log('PASS',width,'44px retry and keyboard recovery');await c.close();}
}finally{await browser?.close();await server.close();await rm(cacheDir,{recursive:true,force:true});}
