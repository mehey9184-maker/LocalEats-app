import {serve} from "./server.mjs";
import {createRequire} from "node:module";
import assert from "node:assert/strict";
const {chromium}=createRequire(new URL("../client/package.json",import.meta.url))("playwright");
import {testMenu} from "./test-menu.mjs";
const menu=await testMenu();
const writes=[];
const app=await serve(":memory:",0,(role,path)=>{
  writes.push(path);
  return /checkout|preparing|claim|delivered/.test(path);
},menu.file);
app.urls.menu=menu.origin;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:["--disable-background-networking","--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"]});
const errors=[];
const open=async role=>{
  const p=await browser.newPage({viewport:{width:390,height:840},serviceWorkers:"block"});
  p.setDefaultTimeout(9500);
  p.on("pageerror",e=>{errors.push(e.message);console.log(role,"ERROR",e.stack.slice(0,210))});
  await p.route("**/*",route=>new URL(route.request().url()).origin===app.urls[role]?route.continue():route.abort());
  await p.goto(app.urls[role],{waitUntil:"domcontentloaded",timeout:20000});
  return p;
};
const pause=ms=>new Promise(r=>setTimeout(r,ms));

const click=(p,re)=>p.getByText(re).first().click();
const [c,d,r]=await Promise.all(["client","dashboard","rider"].map(open));
const m=d;
const tab=name=>d.getByRole("button",{name,exact:true}).first().click();
try{
  await tab("Dashboard");
  await d.getByRole("button",{name:"Dashboard",exact:true}).first().waitFor();
  await pause(350);
  await tab("Menu");
  const add=async(name,price)=>{
    await m.getByRole("button",{name:"Add item",exact:true}).first().click();
    await m.locator("#menu-item-name").fill(name);
    if(name==="Test Wrap"){
      await tab("Orders");await tab("Menu");
      assert.equal(await m.locator("#menu-item-name").inputValue(),name);
    }
    await m.locator("#menu-item-price").fill(price);

    await m.getByRole("button",{name:"Save item",exact:true}).click();
    await m.getByText(name,{exact:true}).first().waitFor();
    // Merchant 1.0.8 is price/availability only. Seed tracked stock through the test API.
    const item=(await menu.read()).find(i=>i.name===name);
    const res=await fetch(menu.origin+"/api/local/menu/"+item.id,{method:"PUT",
      headers:{"Content-Type":"application/json","X-Local-Menu":"1",Origin:menu.origin},
      body:JSON.stringify({expected_revision:item.revision,name,price:item.price,description:item.description,
        category:item.category,stock_quantity:4,is_available:true,dietary_tags:[]})});
    assert.equal(res.status,200);
  };
  await c.getByText("No items available").first().waitFor();
  assert.equal(await c.getByRole("button",{name:/View shopping cart/i}).count(),0);
  await add("Test Wrap","20");
  await add("Test Juice","8.50");
  await d.getByText("Stock: 4",{exact:true}).nth(1).waitFor();
  await d.getByRole("button",{name:"Available",exact:true}).first().click();
  await d.getByRole("button",{name:"Hidden",exact:true}).first().click();
  await d.getByRole("button",{name:"Available",exact:true}).nth(1).waitFor();
  await pause(4800);
  await d.screenshot({path:"evidence/integrated-menu.png"});
  await tab("Orders");
  for(const name of ["Test Wrap","Test Juice"]){
    const card=c.getByText(name,{exact:true}).first();
    await card.evaluate(el=>el.scrollIntoView({block:"center",behavior:"instant"}));
    await c.locator(".le-menu-product").filter({hasText:name}).locator("button.le-product-action").click();
    await click(c,/Add to Basket/i);
  }
  await c.reload({waitUntil:"domcontentloaded"});
  await c.getByRole("button",{name:/View shopping cart: 2 items/i}).click();
  await c.getByLabel("Increase quantity of Test Wrap").click();
  await click(c,/Proceed to Checkout/i);

  await click(c,/I confirm this practice/);
  await click(c,/Review delivery/i);
  await c.locator("#confirm-pay-btn").click();
  await c.getByText(/PIN: \d{4}/i).first().waitFor();
  const pin=(await c.locator("body").innerText()).match(/PIN: (\d{4})/i)?.[1];assert.ok(pin);
  await d.getByText(/^Accept$/i).first().waitFor();
  await d.screenshot({path:"evidence/integrated-kitchen.png"});
  await click(d,/^Accept$/i);
  await pause(500);
  await click(d,/^Mark Ready$/i);
  await click(d,/^Confirm Ready$/i);
  await pause(200);
  await click(r,/^Review offer$/i);
  await click(r,/^Accept Order$/i);
  await pause(600);
  await r.locator("#active-delivery-dock").click();
  await click(r,/^Arrived at shop$/i);
  await click(r,/^Confirm pickup$/i);
  await r.getByText(/^START DELIVERY$/i).waitFor();
  await r.context().setOffline(true);
  await click(r,/^START DELIVERY$/i);
  await pause(400);
  assert.ok(!writes.some(s=>s.endsWith("delivering")));
  await r.context().setOffline(false);
  await r.reload({waitUntil:"domcontentloaded"});
  await r.locator("#active-delivery-dock").click();
  await click(r,/^START DELIVERY$/i);
  await click(r,/^Drop off$/i);
  const input=r.getByLabel("Customer order PIN");
  await input.fill(pin==="1111"?"2222":"1111");
  await click(r,/^Confirm delivery$/i);
  await r.getByText(/Incorrect PIN/i).first().waitFor();
  await input.fill(pin);
  await click(r,/^Confirm delivery$/i);
  await c.getByText(/No Active Deliveries/i).first().waitFor();
  await r.getByText(/No offers to show/i).first().waitFor();
  await d.setViewportSize({width:1280,height:850});
  await tab("Menu");
  await d.getByText("Test Juice",{exact:true}).first().waitFor();
  await d.getByText("Stock: 2",{exact:true}).first().waitFor();
  await d.reload({waitUntil:"domcontentloaded"});
  await d.getByText("Test Wrap",{exact:true}).first().waitFor();
  await tab("Orders");
  await d.getByRole("button",{name:/B · Compact/i}).first().click();
  await d.getByRole("button",{name:/A · Original/i}).first().click();
  const state=async(role,path)=>(await (await fetch(app.urls[role]+"/api/v1/"+role+"/"+path)).json()).orders;
  const customer=await state("client","orders");
  assert.equal(customer.length,1);
  const [order]=customer;
  assert.equal(order.total_price,56);
  assert.equal(order.items.length,2);
  const stock=await menu.read();
  assert.equal(stock.find(i=>i.name==='Test Wrap').stock_quantity,2);
  assert.equal(stock.find(i=>i.name==='Test Juice').stock_quantity,3);
  assert.equal(order.revision,7);
  assert.equal(order.delivery_status,"delivered");
  for(const [role,path] of [["dashboard","orders"],["rider","orders/mine?scope=history"]]){
    const [final]=await state(role,path);
    assert.equal(final.id,order.id);
    assert.equal(final.status,"completed");
    assert.equal(final.delivery_pin,undefined);
  }
  assert.deepEqual(writes.map(path=>path.split("/").at(-1)),
    ["checkout","preparing","ready","claim","picked-up","delivering","delivered"]);
  await c.reload({waitUntil:"domcontentloaded"});
  await c.getByText("Test Wrap",{exact:true}).first().waitFor();
  assert.equal(await c.getByRole("button",{name:/View shopping cart/i}).count(),0);
  console.log("PASS merchant menu, two products, basket reload, quantity adjustment, exact stock, three screens, interrupted replies, offline reload, wrong PIN and one completed order");
  assert.deepEqual(errors,[]);
}catch(error){for(const p of [d,c,r])console.log((await p.locator("body").innerText()).replace(/\s+/g," ").slice(0,230));throw error}finally{console.log(writes);await browser.close();await app.close();await menu.close()}
