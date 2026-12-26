import {chromium} from "playwright";
import {createServer} from "vite";
import assert from "node:assert/strict";
import {fileURLToPath} from "node:url";
import {mkdir} from "node:fs/promises";
import path from "node:path";
import {tmpdir} from "node:os";

/**
 * Simulates the real React screens from Welcome to Home.
 * Never presses the actual account-creation button or authenticates.
 * A fixture-local transition stands in for server-side signup success.
 */
const root=fileURLToPath(new URL("..",import.meta.url));
async function checkNoHorizontalClip(page,width,step){
 const metrics=await page.evaluate(()=>({scroll:document.documentElement.scrollWidth,viewport:window.innerWidth}));
 assert.ok(metrics.scroll<=metrics.viewport+1,`${step} overflow at ${width}px: ${JSON.stringify(metrics)}`);
}
const dir=process.env.SIGNUP_UX_ARTIFACT_DIR||path.join(tmpdir(),"localeats-signup-ux");
await mkdir(dir,{recursive:true});
const server=await createServer({root,configFile:path.join(root,"vite.config.ts"),server:{host:"127.0.0.1",port:0}});
let browser;
try {
 await server.listen();
 const base=`http://127.0.0.1:${server.httpServer.address().port}`;
 browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:["--no-sandbox","--disable-dev-shm-usage"]}:{})});
 for(const [width,height] of [[390,844],[320,568],[1440,900]]){
  const context=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true,
    serviceWorkers:"block",permissions:[],reducedMotion:"reduce"});
  const outbound=[];
  await context.route("**/*",route=>{
   const url=new URL(route.request().url());
   if(url.hostname==="127.0.0.1"){
    if(width===320&&url.pathname==="/welcome-kota-v1.webp")return route.abort();
    return route.continue();
   }
   outbound.push(url.origin+url.pathname);
   return route.abort();
  });
  const page=await context.newPage();
  page.setDefaultTimeout(13000);
  const errors=[];
  page.on("pageerror",err=>errors.push(String(err)));
  await page.goto(base+`/tests/signup-home-ux-fixture.html?mail=${width===390?"sent":"failed"}`,{waitUntil:"domcontentloaded"});
  await page.getByRole("heading",{name:/Find your next legendary kota/i}).waitFor();
  await page.getByRole("button",{name:/Explore local food/}).waitFor();
  await page.locator('[data-testid="welcome-food-photo"]').waitFor();
  // The photo is now an on-device asset. Verify real decode with external
  // requests blocked on two widths and a deliberate local-image failure on 320px.
  if(width===320)await page.getByRole("img",{name:/Local food image temporarily unavailable/}).waitFor();
  else{
   await page.getByRole("img",{name:/A real South African kota sandwich/}).waitFor();
   await page.waitForFunction(()=>{const image=document.querySelector('[data-testid="welcome-food-photo"] img');return image instanceof HTMLImageElement&&image.complete&&image.naturalWidth===612;});
  }
  await checkNoHorizontalClip(page,width,"Welcome");
  if(width===1440){
   const c=await page.getByRole("button",{name:"Create an account"}).boundingBox();
   assert.ok(c && c.y+c.height<=height+2,"Desktop signup CTA must remain visible without scrolling");
  }
  await page.screenshot({path:path.join(dir,`01-welcome-${width}.png`),fullPage:true});
  await page.getByRole("button",{name:"Create an account"}).click();
  await page.getByRole("heading",{name:"Let's get you started."}).waitFor();
  await page.getByLabel("Step 1 of 4").waitFor();
  await page.getByRole("button",{name:"Continue to password"}).click();
  await page.getByText("Enter your full name").waitFor();
  await page.getByLabel("Full name").fill("Thando Mokoena");
  await page.getByLabel("Email address").fill("not-an-email");
  await page.getByLabel("Phone number").click();
  await page.getByText("Enter a valid email address").waitFor();
  await page.getByLabel("Email address").fill("thando@example.com");
  await page.getByLabel("Phone number").fill("0712345678");
  await checkNoHorizontalClip(page,width,"Signup details");
  await page.screenshot({path:path.join(dir,`02-signup-${width}.png`),fullPage:true});
  await page.getByRole("button",{name:"Continue to password"}).click();
  await page.getByRole("heading",{name:/Make it yours/i}).waitFor();
  await page.getByLabel("Step 2 of 4").waitFor();
  // Invalid attempts must remain local and focus the first failing field.
  await page.getByRole("button",{name:"Create account"}).click();
  await page.getByText("Enter a password.",{exact:true}).waitFor();
  assert.equal(await page.evaluate(()=>document.activeElement?.id),"signup-password");
  await page.getByLabel("Password",{exact:true}).fill("short");
  await page.getByRole("button",{name:"Create account"}).click();
  await page.getByText("Use at least 8 characters.",{exact:true}).waitFor();
  assert.equal(await page.evaluate(()=>document.activeElement?.id),"signup-password");
  await page.getByLabel("Password",{exact:true}).fill("my-long-pass123");
  await page.getByRole("button",{name:"Create account"}).click();
  await page.getByText("Confirm your password.",{exact:true}).waitFor();
  assert.equal(await page.evaluate(()=>document.activeElement?.id),"signup-confirm-password");
  assert.equal(await page.evaluate(()=>window.__localeatsSyntheticRegistrations?.()),0);
  await page.getByLabel("Confirm password").fill("my-long-pass123");
  await page.getByRole("button",{name:"Show password"}).click();
  assert.equal(await page.getByLabel("Password",{exact:true}).getAttribute("type"),"text");
  await checkNoHorizontalClip(page,width,"Password");
  await page.screenshot({path:path.join(dir,`03-password-${width}.png`),fullPage:true});
  // Press the real UI submit button. Its Firebase signUp adapter is replaced
  // by a fixture-only mock before any network request can occur.
  await page.getByRole("button",{name:"Create account"}).click();
  await page.getByRole("heading",{name:"Before you explore"}).waitFor();
  await checkNoHorizontalClip(page,width,"Entry privacy");
  await page.getByRole("button",{name:"Next privacy card"}).click();
  await page.getByRole("heading",{name:"Order ahead, collect locally"}).waitFor();
  await page.getByRole("button",{name:"Acknowledge & essential only"}).click();
  await page.getByRole("heading",{name:"Before you explore"}).waitFor({state:"hidden"});
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem("localeats_cookie_preferences")).analytics),false);
  assert.equal(await page.evaluate(()=>localStorage.getItem("localeats_popia_consent:synthetic-firebase-customer")),"acknowledged:v1");
  await page.getByRole("heading",{name:width===390?"Check your inbox.":"Your account is ready."}).waitFor();
  assert.equal(await page.evaluate(()=>window.__localeatsSyntheticRegistrations?.()),1);
  if(width===320)await page.getByText(/could not confirm that a verification email was sent/i).waitFor();
  await page.getByText("thando@example.com").waitFor();
  await checkNoHorizontalClip(page,width,"Verification");
  await page.screenshot({path:path.join(dir,`04-verify-${width}.png`),fullPage:true});
  await page.getByRole("button",{name:/Browse menus for now/}).click();
  await page.getByRole("heading",{name:"Welcome to LocalEats!"}).waitFor();
  await page.getByRole("button",{name:"Continue to LocalEats"}).click();
  await page.getByRole("heading",{name:"Explore local kitchens."}).waitFor();
  assert.equal(await page.getByRole("heading",{name:"Before you explore"}).count(),0);
  await page.getByText("Location needed to order",{exact:true}).waitFor();
  assert.equal(await page.getByRole("button",{name:"Home",exact:true}).count(),1);
  assert.equal(await page.getByRole("button",{name:"Discover",exact:true}).count(),1);
  assert.equal(await page.getByRole("button",{name:"Map",exact:true}).count(),1);
  assert.equal(await page.getByRole("button",{name:"Orders",exact:true}).count(),1);
  assert.equal(await page.getByRole("button",{name:"Profile",exact:true}).count(),1);
  assert.equal(await page.getByRole("button",{name:"Home",exact:true}).getAttribute("aria-current"),"page");
  assert.equal(await page.getByRole("navigation",{name:"Main navigation"}).count(),1);
  await page.screenshot({path:path.join(dir,`05-home-${width}.png`),fullPage:true});
  await checkNoHorizontalClip(page,width,"Home");
  assert.deepEqual(errors,[],`Browser runtime error: ${width}px`);
  assert.equal(outbound.some(u=>/supabase.*auth|firebase.*identity|api\/v1\/orders|\/signup/i.test(u)),false,
    "No authentication, orders, or account requests were made");
  console.log(`SIGNUP_TO_HOME_UX_PASS width=${width} no_account_created=true`);
  // Test the QR-style guest route independently. The account-only community
  // intro is not shown to a guest: the fixture resets its registration state
  // on reload, and the approved guest path must browse immediately.
  await page.reload({waitUntil:"domcontentloaded"});
  await page.getByRole("button",{name:/Explore local food/}).click();
  await page.getByRole("heading",{name:"Explore local kitchens."}).waitFor();
  assert.equal(await page.getByRole("heading",{name:"Welcome to LocalEats!"}).count(),0);
  assert.equal(await page.getByRole("heading",{name:"Before you explore"}).count(),0);
  assert.equal(await page.evaluate(()=>window.__localeatsSyntheticRegistrations?.()),0);
  assert.equal(await page.getByRole("navigation",{name:"Main navigation"}).count(),1);
  await context.close();
 }
 console.log("SIGNUP_TO_HOME_UX_ISOLATED_BROWSER_PASS");
} finally {
 await browser?.close();
 await server.close();
}
