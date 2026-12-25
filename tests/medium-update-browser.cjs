const {createServer}=require("node:http");
const {build}=require("esbuild");
const {chromium}=require("playwright");
const assert=require("node:assert/strict");
(async()=>{
 const fakePickup={
  name:"simulated-review-authority",setup(b){
   b.onResolve({filter:/^\.\.\/services\/customerPickup$/},args=>args.importer.endsWith("usePickupMealReview.ts")?{path:"mock-review-api",namespace:"fixture"}:null);
   b.onLoad({filter:/.*/,namespace:"fixture"},()=>({loader:"js",contents:`
    const state=window;
    state.reviewReads=0;state.reviewActions=[];
    export const capturePickupSession=()=>({uid:"fixture-customer",current:()=>true});
    export const customerPickupApi={
      mealReviewPrompt:async()=>{const i=++state.reviewReads;const id=i===1?null:i===2?"one":"two";return {prompt:id?{order_id:id,restaurant_name:"Fictional kitchen",collected_at:new Date(Date.now()-30*60_000).toISOString(),available_at:new Date(Date.now()-15*60_000).toISOString()}:null}},
      mealReviewAction:async(id,action)=>{state.reviewActions.push({id,action:action.action});return action.action==="later"?{status:"later",available_at:new Date(Date.now()+3600000).toISOString()}:{status:"skipped",available_at:null};}
    };
   `}));
  }
 };
 const {outputFiles}=await build({entryPoints:["tests/medium-update-browser-fixture.tsx"],bundle:true,write:false,platform:"browser",format:"iife",jsx:"automatic",define:{"import.meta.env":JSON.stringify({VITE_PICKUP_MEAL_REVIEWS_ENABLED:"true"})},plugins:[fakePickup]});
 const server=createServer((req,res)=>{if(req.url==="/fixture.js"){res.setHeader("Content-Type","application/javascript");res.end(outputFiles[0].text)}else if(req.url==="/"){res.setHeader("Content-Type","text/html");res.end('<main id="root"></main><script src="/fixture.js"></script>')}else{res.statusCode=404;res.end()}});
 let browser;
 try{
  await new Promise(r=>server.listen(0,"127.0.0.1",r));const origin="http://127.0.0.1:"+server.address().port;
  browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:["--disable-dev-shm-usage","--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"]});
  const ctx=await browser.newContext(),page=await ctx.newPage();let outbound=0;
  await ctx.route("**/*",r=>{if(new URL(r.request().url()).origin!==origin){outbound++;return r.abort()}return r.continue()});
  await page.goto(origin);
  const viewport=page.getByTestId("viewport");
  const setScroll=async(n)=>{await viewport.evaluate((el,n)=>{el.scrollTop=n},n);await page.waitForFunction(n=>document.querySelector('[data-testid="viewport"]').scrollTop===n,n);await page.waitForTimeout(40)};
  const restore=async(n)=>page.waitForFunction(n=>document.querySelector('[data-testid="viewport"]')?.scrollTop===n,n,{timeout:2500});
  await setScroll(300);await page.getByRole("button",{name:"Leave viewport"}).click();await page.getByRole("button",{name:"Profile"}).click();await restore(300);
  await page.getByRole("button",{name:"Map list"}).click();await page.waitForFunction(()=>document.querySelector('[data-testid="viewport"]').scrollHeight>500);await setScroll(420);
  await page.getByRole("button",{name:"Profile"}).click();await restore(300);await page.getByRole("button",{name:"Map list"}).click();await restore(420);
  console.log("PASS real scroll viewport positions restore separately after delayed rows and remount");
  await page.getByRole("button",{name:"Show offline reference"}).click();await page.getByText("Fictional kitchen").waitFor();await page.waitForTimeout(500);
  // Forward the isolated clock: the scheduled expiry uses real timeout but Date.now
  // is injected, so visibility/focus revalidation exercises the same expiry boundary.
  await page.evaluate(()=>{window.advanceReviewClock(500);document.dispatchEvent(new Event("visibilitychange"))});
  await page.getByText("Fictional kitchen").waitFor({state:"detached"});
  console.log("PASS mounted offline reference expires and disappears without actionable menu");
  assert.equal(await page.evaluate(()=>window.reviewReads),1);
  await page.getByRole("button",{name:"Toggle history refresh"}).click();await page.getByRole("button",{name:"Toggle history refresh"}).click();assert.equal(await page.evaluate(()=>window.reviewReads),1);
  await page.evaluate(()=>window.advanceReviewClock(300001));await page.getByRole("region",{name:"review prompt"}).waitFor();assert.match(await page.getByRole("region",{name:"review prompt"}).textContent(),/one/);
  await page.getByRole("button",{name:"Skip"}).click();await page.getByText("No review prompt").waitFor();
  await page.evaluate(()=>window.advanceReviewClock(300001));await page.getByRole("region",{name:"review prompt"}).waitFor();assert.match(await page.getByRole("region",{name:"review prompt"}).textContent(),/two/);
  await page.getByRole("button",{name:"Later"}).click();await page.getByText("No review prompt").waitFor();
  const count=await page.evaluate(()=>window.reviewReads);await page.evaluate(()=>window.advanceReviewClock(3600001));await page.getByRole("region",{name:"review prompt"}).waitFor();assert.equal(await page.evaluate(()=>window.reviewReads),count);
  assert.equal(outbound,0);console.log("PASS mock authority null → reentry prompt, two eligible orders after skip, Later due without extra read; no external requests");
  await ctx.close();
 }finally{await browser?.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
