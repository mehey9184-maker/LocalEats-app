import assert from "node:assert/strict";
import {chromium} from "playwright";
import {readFile} from "node:fs/promises";
import {createServer} from "node:http";
import path from "node:path";
const root="/tmp/le-customer-privacy-preview";
const mime={".html":"text/html",".js":"text/javascript",".css":"text/css",".woff2":"font/woff2",".png":"image/png",".svg":"image/svg+xml"};
const server=createServer(async(req,res)=>{try{const pathname=new URL(req.url,"http://local").pathname;const file=path.join(root,pathname==="/"?"index.html":pathname);res.setHeader("Content-Type",mime[path.extname(file)]||"application/octet-stream");res.end(await readFile(file));}catch{res.statusCode=404;res.end();}});
await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
const origin="http://127.0.0.1:"+server.address().port;let browser;
try{
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:["--no-sandbox","--disable-dev-shm-usage"]});
 for(const width of [320,390,1440]){
  const context=await browser.newContext({viewport:{width,height:850},serviceWorkers:"block"});
  let outbound=0, unexpectedErrors=0, rawConsole=0;
  await context.route("**/*",route=>{if(new URL(route.request().url()).origin!==origin){outbound++;return route.abort()}return route.continue()});
  await context.addInitScript(()=>{localStorage.setItem("global_error_logs","synthetic-old-diagnostic");localStorage.setItem("pickup-create-pending:fixture","synthetic-pending");});
  const p=await context.newPage();
  p.on("console",message=>{if(message.text().includes("synthetic-private-error-marker"))rawConsole++});
  p.on("pageerror",()=>unexpectedErrors++);
  await p.goto(origin);
  await p.getByRole("button",{name:"Essential Only",exact:true}).click();
  assert.deepEqual(await p.evaluate(()=>({raw:localStorage.getItem("global_error_logs"),pending:localStorage.getItem("pickup-create-pending:fixture"),analytics:JSON.parse(localStorage.getItem("localeats_cookie_preferences")).analytics})),{raw:null,pending:"synthetic-pending",analytics:false});
  await p.getByRole("button",{name:/Example Kota Kitchen/}).click();
  await p.getByText("Menu failed to load",{exact:true}).waitFor();
  assert.equal((await p.locator("body").innerText()).includes("synthetic-private-error-marker"),false);
  const retry=p.getByRole("button",{name:"Try Again"});const box=await retry.boundingBox();assert.ok(box&&box.width>=44&&box.height>=44);
  await retry.click();
  await p.getByText("Cheese and polony kota",{exact:true}).waitFor();
  await p.getByText("Browse only · ordering paused",{exact:true}).waitFor();
  await p.getByRole("button",{name:/Back to shops/}).click();
  await p.getByRole("button",{name:"Privacy choices"}).click();
  await p.getByRole("button",{name:"Essential Only",exact:true}).click();
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  assert.equal(rawConsole,0);assert.equal(unexpectedErrors,0);assert.equal(outbound,0);
  console.log("PASS",width,"essential-only, legacy diagnostic retirement, pending marker preserved, safe menu retry, no outbound or raw diagnostics");
  await context.close();
 }
}finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}
