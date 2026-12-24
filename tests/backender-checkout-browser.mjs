import {createServer} from "vite";
import {chromium} from "playwright";
import assert from "node:assert/strict";
import {mkdirSync} from "node:fs";
import {plugins} from "./short-checkout-consent-preview-build.mjs";
const server=await createServer({root:process.cwd(),configFile:false,plugins,server:{host:"127.0.0.1",port:0}});
let browser;
try{
 await server.listen();
 browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:["--no-sandbox","--disable-dev-shm-usage"]}:{})});
 mkdirSync("/tmp/backender-customer-browser",{recursive:true});
 for(const width of [320,390,1440]){
  const context=await browser.newContext({viewport:{width,height:844},serviceWorkers:"block",reducedMotion:"reduce"});
  let external=0;
  await context.route("**/*",route=>new URL(route.request().url()).hostname==="127.0.0.1"?route.continue():(external++,route.abort()));
  const page=await context.newPage();const errors=[];
  page.on("pageerror",error=>errors.push(error.message));
  await page.goto("http://127.0.0.1:"+server.httpServer.address().port+"/tests/backender-checkout-fixture.html");
  for(const [button,text] of [["Different shop","1 × Braai"],["Changed quantity","2 × Kota"],["Changed notes","No spice"],["Unchanged cart","Cart cleared after matching confirmation"]]){
   await page.getByRole("button",{name:button,exact:true}).click();
   const retry=page.getByRole("button",{name:"Retry previous order"});
   await retry.waitFor();
   await retry.click();
   await page.getByRole("heading",{name:"Order sent",exact:true}).waitFor();
   const dialog=page.getByRole("dialog");
   assert.match(await dialog.innerText(),/Example Kota Kitchen/);
   assert.doesNotMatch(await dialog.innerText(),/Example Braai Kitchen/);
   if(button==="Different shop") await page.screenshot({path:`/tmp/backender-customer-browser/recovery-${width}.png`});
   await page.getByRole("button",{name:"Back to Home"}).click();
   await page.getByRole("status").waitFor();
   assert.match(await page.getByRole("status").innerText(),/Order sent to Example Kota Kitchen/);
   assert.ok((await page.locator("section").first().innerText()).includes(text));
  }
  await page.getByRole("button",{name:"Different shop",exact:true}).click();
  await page.getByRole("button",{name:"Retry previous order"}).click();
  await page.evaluate(()=>window.dispatchEvent(new Event("backender-example-account-change")));
  await page.waitForTimeout(1000);
  assert.equal(await page.getByRole("heading",{name:"Order sent",exact:true}).count(),0);
  assert.equal(await page.getByRole("status").count(),0);
  assert.match(await page.locator("section").first().innerText(),/1 × Braai/);
  assert.equal(external,0);assert.deepEqual(errors,[]);
  console.log("PASS",width,"4 recovery scenarios + delayed account switch; zero external requests");
  await context.close();
 }
}finally{await browser?.close();await server.close();}
