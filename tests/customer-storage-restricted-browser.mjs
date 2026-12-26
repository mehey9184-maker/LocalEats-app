import {chromium} from "playwright";
import {createServer} from "vite";
import assert from "node:assert/strict";
const server=await createServer({server:{host:"127.0.0.1",port:0}});
let browser;
try{
 await server.listen();
 const origin="http://127.0.0.1:"+server.httpServer.address().port;
 browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:["--no-sandbox","--disable-dev-shm-usage"]}:{})});
 for(const mode of ["getter","operations"]){
  const context=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:"block"});
  const unexpectedWrites=[];
  const shop={id:"fixture-shop",name:"Example Kitchen",location:"Example street",lat:-26.01,lng:28.18,category:"Kota",is_active:true,menu_revision:1};
  const menu=[{id:"fixture-food",shop_id:shop.id,name:"Example Kota",price:25,is_available:true,category:"Kota"}];
  await context.route("**/*",route=>{
   const request=route.request(),url=new URL(request.url());
   if(!["GET","HEAD"].includes(request.method())){unexpectedWrites.push(url.pathname);return route.abort();}
   if(url.pathname==="/api/v1/catalog/shops")return route.fulfill({json:{success:true,shops:[shop]}});
   if(url.pathname==="/api/v1/catalog/shops/fixture-shop/menu")return route.fulfill({json:{success:true,menu_items:menu}});
   return url.origin===origin?route.continue():route.abort();
  });
  await context.addInitScript(mode=>{
   const denied=()=>{throw new DOMException("Storage restricted by fixture","SecurityError")};
   if(mode==="getter")for(const name of ["localStorage","sessionStorage"])Object.defineProperty(window,name,{get:denied});
   else for(const method of ["getItem","setItem","removeItem","clear","key"])Object.defineProperty(Storage.prototype,method,{value:denied});
  },mode);
  const page=await context.newPage(),errors=[];
  page.on("pageerror",error=>errors.push(error.message));
  await page.goto(origin,{waitUntil:"domcontentloaded"});
  const browse=page.getByRole("button",{name:/^(Explore local food|Browse without signing in)$/});
  const crash=page.getByRole("heading",{name:"Something went wrong"});
  await browse.or(crash).first().waitFor({timeout:20000});
  assert.equal(await crash.isVisible(),false,mode+": application hit root error boundary: "+errors.join("; "));
  await browse.first().click();
  await page.getByRole("heading",{name:"Explore local kitchens."}).waitFor({timeout:15000});
  await page.waitForTimeout(1000);
  assert.equal(await crash.isVisible(),false);
  assert.equal(await page.getByRole("heading",{name:"Before you explore"}).isVisible(),false,"Guest must not manufacture or require new-account consent");
  assert.equal(errors.filter(error=>error.includes("Storage restricted by fixture")).length,0,errors.join("; "));
  await page.getByRole("button",{name:/Example Kitchen.*Browse menu only/i}).click({timeout:15000});
  await page.getByRole("heading",{name:"Example Kitchen",exact:true}).or(crash).first().waitFor({timeout:15000});
  assert.equal(await crash.isVisible(),false,mode+": storefront hit root error boundary");
  await page.getByText("Example Kota",{exact:true}).waitFor({timeout:10000});
  await page.getByRole("button",{name:"Profile",exact:true}).click();
  await page.getByText("Browsing as guest",{exact:true}).waitFor({timeout:10000});
  assert.deepEqual(unexpectedWrites,[], "No account or order writes");
  console.log("PASS actual customer guest menu and guest Profile with blocked storage",mode);
  await context.close();
 }
 for(const mode of ["getter","operations","normal"]){
  const context=await browser.newContext({serviceWorkers:"block"});
  await context.route("**/*",route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
  await context.addInitScript(mode=>{
   const denied=()=>{throw new DOMException("Storage restriction","SecurityError")};
   if(mode==="getter")Object.defineProperty(window,"localStorage",{get:denied});
   else if(mode==="operations")for(const method of ["getItem","setItem"])Object.defineProperty(Storage.prototype,method,{value:denied});
   else localStorage.setItem("app_language","xh");
  },mode);
  const page=await context.newPage(),errors=[];
  page.on("pageerror",error=>errors.push(error.message));
  await page.goto(origin+"/tests/language-storage-fixture.html",{waitUntil:"domcontentloaded"});
  await page.getByTestId("language").waitFor({timeout:10000});
  assert.equal(await page.getByTestId("language").innerText(),mode==="normal"?"xh":"en");
  await page.getByRole("button",{name:"Choose isiZulu"}).click();
  assert.equal(await page.getByTestId("language").innerText(),"zu");
  assert.equal(errors.length,0,errors.join("; "));
  if(mode==="normal")assert.equal(await page.evaluate(()=>localStorage.getItem("app_language")),"zu");
  console.log("PASS LanguageProvider with",mode);
  await context.close();
 }
} finally {await browser?.close();await server.close();}
