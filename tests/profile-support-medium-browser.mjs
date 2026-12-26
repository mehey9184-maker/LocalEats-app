import {createServer} from "vite";
import {chromium} from "playwright";
import assert from "node:assert/strict";
const server=await createServer({server:{host:"127.0.0.1",port:0}});
let browser;
try{
 await server.listen();
 const origin="http://127.0.0.1:"+server.httpServer.address().port;
 browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:["--no-sandbox","--disable-dev-shm-usage"]}:{})});
 const context=await browser.newContext({viewport:{width:320,height:700},reducedMotion:"reduce",serviceWorkers:"block"});
 let addressRequests=0,supportRequests=0,storedKey=null;const receipt="22222222-2222-4222-8222-222222222222";
 await context.route("**/*",async route=>{
 const url=new URL(route.request().url());
 if(url.pathname==="/api/v1/support-tickets"){
  supportRequests++;const data=route.request().postDataJSON();storedKey=data.request_key;
  // The provider commits before its response is lost; a new view must recover
  // by checking the original reference rather than creating a second write.
  return route.abort();
 }
 if(url.pathname==="/api/v1/support-tickets/receipt"){
  assert.equal(route.request().postDataJSON().request_key,storedKey);
  return route.fulfill({json:{success:true,status:"received",receipt,received_at:"2026-12-25T12:00:00Z"}});
 }
 if(url.hostname==="nominatim.openstreetmap.org"&&url.pathname==="/search"){
  addressRequests++;
  const query=url.searchParams.get("q")||"";
  if(query.includes("Old")){await new Promise(r=>setTimeout(r,700));return route.fulfill({headers:{"Access-Control-Allow-Origin":origin},json:[{lat:"-26.01",lon:"28.18",display_name:"Old address, Example"}]}).catch(()=>{});}
  if(query.includes("Fail"))return route.fulfill({status:503,headers:{"Access-Control-Allow-Origin":origin},json:{}});
  return route.fulfill({headers:{"Access-Control-Allow-Origin":origin},json:[{lat:"-26.02",lon:"28.19",display_name:"New address, Example"}]});
 }
 return url.origin===origin?route.continue():route.abort();
 });
 const page=await context.newPage(),errors=[];page.setDefaultTimeout(10000);page.on("pageerror",error=>errors.push(error.message));
 await page.goto(origin+"/tests/profile-support-medium-fixture.html");
 await page.getByRole("button",{name:"Submit Inquiry"}).click();
 assert.equal(await page.getByLabel("Email Address").evaluate(el=>el===document.activeElement),true);
 await page.getByRole("alert").filter({hasText:"Enter a valid email address"}).waitFor();
 await page.getByLabel("Email Address").fill("guest@example.test");
 await page.getByRole("button",{name:"Submit Inquiry"}).click();
 assert.equal(await page.getByLabel("Message Details").evaluate(el=>el===document.activeElement),true);
 await page.getByLabel("Message Details").fill("Synthetic support request");
 await page.getByRole("button",{name:"Submit Inquiry"}).click();
 await page.getByText(/Submission not confirmed/).first().waitFor();
 await page.reload();
 await page.getByRole("button",{name:"Check receipt",exact:true}).click();
 await page.getByText("Reference: "+receipt).waitFor();
 assert.equal(supportRequests,1);
 console.log("PASS support required reply address, field focus, lost acknowledgement and valid isolated receipt after reload");
 await page.getByRole("button",{name:"Guide fixture"}).click();
 const trigger=page.getByRole("button",{name:"App Guide"});
 await trigger.click();
 const dialog=page.getByRole("dialog",{name:"How it Works"});
 await dialog.waitFor();
 const close=page.getByRole("button",{name:"Close guide"});
 assert.equal(await close.evaluate(el=>el===document.activeElement),true);
 await page.keyboard.press("Shift+Tab");
 assert.equal(await page.evaluate(()=>!!document.activeElement?.closest('[role=dialog]')),true);
 await page.keyboard.press("Escape");
 await dialog.waitFor({state:"hidden"});
 assert.equal(await trigger.evaluate(el=>el===document.activeElement),true);
 console.log("PASS help guide keyboard modal focus, containment and return");
 await page.getByRole("button",{name:"Address fixture"}).click();
 const address=page.getByRole("textbox",{name:"Address search"});
 await address.fill("Old address");assert.equal(addressRequests,0);
 await address.press("Enter");
 await address.fill("New address");await address.press("Enter");
 await page.getByRole("button",{name:/New address/}).click();
 await page.waitForTimeout(800);
 assert.equal(await page.getByTestId("selection").innerText(),"New address, Example");
 assert.equal(await page.getByText(/Old address, Example/).count(),0);
 await page.getByText("Selected location · accuracy unknown").waitFor();
 await address.fill("Fail address");await address.press("Enter");
 await page.getByRole("status").filter({hasText:"Could not find this address"}).waitFor();
 assert.deepEqual(errors,[]);
 console.log("PASS explicit address lookup, cancelled older result, honest pin and network error");
 await context.close();
}finally{await browser?.close();await server.close();}
