// UX06A measured journey baseline. No real accounts, orders, GPS or payment.
import {chromium} from "playwright";
import {createServer} from "vite";
import {mkdirSync,writeFileSync} from "node:fs";
import {resolve,join} from "node:path";
import assert from "node:assert/strict";
import {scan,summarize} from "./ux01-measure.mjs";
const root=process.cwd(),out=resolve(process.argv[2]);mkdirSync(out,{recursive:true});
const server=await createServer({root,configFile:join(root,"vite.config.ts"),server:{host:"127.0.0.1",port:0}});
let browser;
try{
 await server.listen();const base="http://127.0.0.1:"+server.httpServer.address().port;browser=await chromium.launch({headless:true});let cases=0,captures=0;
 for(const [width,height] of [[320,568],[390,844],[768,1024],[1366,900]])for(const dark of [false,true]){
  const motion=width===320||dark?"reduce":"no-preference";
  const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:width<500,hasTouch:width<500,reducedMotion:motion,serviceWorkers:"block",permissions:[]});
  const errors=[],writes=[],external=new Set();
  await ctx.route("**/*",r=>{const q=r.request(),u=new URL(q.url());if(!["GET","HEAD"].includes(q.method())){writes.push({method:q.method(),host:u.hostname});return r.abort();}if(u.origin===base)return r.continue();external.add(u.hostname);return r.abort();});
  const p=await ctx.newPage();p.on("pageerror",e=>errors.push(String(e)));p.setDefaultTimeout(15000);
  const state=async()=>JSON.parse(await p.getByTestId("journey-state").textContent());
  const label=width+"-"+(dark?"dark":"light"),reports=[];
  async function capture(name){
    await p.waitForTimeout(450);const data=await p.evaluate(scan);const summary=summarize(data);
    // Measurements are observations, not a blanket UX pass. Preserve defects.
    writeFileSync(join(out,label+"-"+name+".json"),JSON.stringify({name,state:await state(),data,summary},null,2));
    await p.screenshot({path:join(out,label+"-"+name+".png"),fullPage:false});console.log("UX06A_MEASURE "+JSON.stringify({label,name,...summary}));captures++;reports.push({name,...summary});
  }
  try{
   await p.goto(base+"/tests/ux06a-customer-journey-fixture.html?theme="+(dark?"dark":"light"),{waitUntil:"domcontentloaded"});
   await p.getByRole("heading",{name:/Find your next legendary kota/i}).waitFor();await capture("welcome");
   await p.getByRole("button",{name:/Explore local food/}).click();await p.getByRole("heading",{name:"Explore local kitchens."}).waitFor();await capture("home");
   await p.getByRole("button",{name:"Discover",exact:true}).click();assert.equal((await state()).screen,"discover");const moves=(await state()).moves;await p.getByRole("button",{name:"Discover",exact:true}).click();assert.equal((await state()).moves,moves);await capture("discover");
   await p.getByRole("button",{name:/Fictional Browse Kitchen/}).click();await p.getByRole("heading",{name:"Fictional Browse Kitchen"}).waitFor();
   await p.getByRole("button",{name:"Location needed",exact:true}).click();assert.equal((await state()).quantity,0);assert.match((await state()).lastAlert,/Location needed/);await capture("muted-menu");
   await p.getByRole("button",{name:"Dismiss notification"}).click();await p.getByRole("button",{name:"Home",exact:true}).click();
   await p.getByRole("button",{name:/Fictional Kota Kitchen/}).click();await p.getByRole("heading",{name:"Fictional Kota Kitchen"}).waitFor();await capture("menu");
   await p.getByRole("button",{name:"Add",exact:true}).click();assert.equal((await state()).events,1);assert.equal((await state()).quantity,1);
   const cart=p.getByRole("button",{name:/View shopping cart: 1 item/});await cart.waitFor();await capture("cart-entry");
   const cb=await cart.boundingBox(),nb=await p.locator("#persistent-bottom-navigation").boundingBox();const gap=nb.y-cb.y-cb.height;
   await cart.focus();await cart.click();const drawer=p.getByRole("dialog",{name:"Your Food Cart"});await drawer.waitFor();await capture("cart");
   const focusInside=await p.evaluate(()=>!!document.activeElement?.closest('[role=dialog]'));assert.equal(focusInside,true);
   await drawer.getByRole("button",{name:"Increase quantity of Classic Demo Kota"}).click();assert.equal((await state()).quantity,2);
   await drawer.getByRole("button",{name:"Decrease quantity of Classic Demo Kota"}).click();assert.equal((await state()).quantity,1);
   await p.keyboard.press("Escape");await drawer.waitFor({state:"hidden"});const focusReturned=await cart.evaluate(e=>document.activeElement===e);assert.ok(focusReturned);
   await cart.click();await drawer.waitFor();await drawer.getByRole("button",{name:/Proceed to Checkout/i}).click();
   await p.getByText("Secure Checkout",{exact:true}).waitFor();assert.match(await p.locator("main").innerText(),/Ordering is temporarily disabled/);assert.equal((await state()).quantity,1);await capture("checkout-top");
   await p.locator("#cart-summary-toggle-btn").click();await capture("checkout-cart-summary");
   await p.getByRole("button",{name:/Continue to Payment Method/i}).scrollIntoViewIfNeeded();await capture("checkout-contact");
   await p.getByRole("button",{name:/Continue to Payment Method/i}).click();await p.getByRole("button",{name:/Continue to Final Review/i}).waitFor();await capture("checkout-payment");
   await p.getByRole("button",{name:/Continue to Final Review/i}).click();const quote=p.locator("#confirm-pay-btn");await quote.waitFor();await quote.scrollIntoViewIfNeeded();await capture("checkout-review");
   assert.match(await quote.innerText(),/Review pickup quote/i);await quote.click();await p.getByText(/Please sign in with your existing account to review a quote/).waitFor();await capture("guest-quote-blocked");assert.equal((await state()).quantity,1);
   assert.equal(await p.getByRole("button",{name:/Place pickup order/i}).count(),0);assert.deepEqual(writes,[]);assert.deepEqual(errors,[]);
   const report={label,motion,cartNavGap:gap,focusInside,focusReturned,selectionEvents:1,cartPreserved:true,guestQuoteBlocked:true,writes:0,errors,blockedExternalHosts:[...external],observations:reports.map(x=>({name:x.name,overflow:x.overflow,under44:x.under44.length,occluded:x.occludedCenters.length,lowContrast:x.lowContrastCandidates.length}))};
   writeFileSync(join(out,label+"-journey.json"),JSON.stringify(report,null,2));console.log("UX06A_JOURNEY "+JSON.stringify(report));cases++;
  }finally{await ctx.close();}
 }
 console.log("UX06A_PASS "+JSON.stringify({cases,captures,scope:"actual mounted components; fixture-local routing, cart and catalog, guest-only no-write checkout; not full App or authenticated acceptance"}));
}finally{await browser?.close();await server.close();}
