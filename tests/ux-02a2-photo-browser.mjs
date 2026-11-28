import {chromium} from "playwright";
import {createServer} from "vite";
import assert from "node:assert/strict";
import {fileURLToPath} from "node:url";
import {mkdir} from "node:fs/promises";
import path from "node:path";
import {tmpdir} from "node:os";

const root=fileURLToPath(new URL("..",import.meta.url));
const dir=process.env.L3_P2_ARTIFACT_DIR||path.join(tmpdir(),"localeats-l3-p2-data");
await mkdir(dir,{recursive:true});
const server=await createServer({root,configFile:path.join(root,"vite.config.ts"),
 server:{host:"127.0.0.1",port:0}});
const pixel=Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/B7sAAAAASUVORK5CYII=","base64");
let browser;
try{
 await server.listen();
 const base=`http://127.0.0.1:${server.httpServer.address().port}`;
 // Vite may need a first transformation/dependency optimization before
 // Chromium can execute this isolated test module.
 const warm=await fetch(base+"/tests/l3-p2-photo-fixture.tsx");
 const warmBody=await warm.text();
 console.log("L3_P2_VITE_FIXTURE_WARM",JSON.stringify({status:warm.status,contentType:warm.headers.get("content-type"),length:warmBody.length,containsRoot:warmBody.includes("createRoot"),hasFixtureText:warmBody.includes("LocalEats Data Saver review"),imports:warmBody.match(/(?:from |import )[^\n]{0,180}/g)?.slice(0,12),prefix:warmBody.slice(0,2000)}));
 assert.equal(warm.status,200,"Fixture TSX must compile through Vite.");
 browser=await chromium.launch({headless:true});
 for(const [width,height] of [[320,568],[390,844]])for(const failPhoto of [false,true]){
  const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:2,
   isMobile:true,hasTouch:true,reducedMotion:"reduce",serviceWorkers:"block",permissions:[]});
  let proxyRequests=0,directRequests=0;
  const blocked=[],nonGets=[];
  await ctx.route("**/*",route=>{
   const request=route.request(),url=new URL(request.url());
   if(!["GET","HEAD"].includes(request.method()))nonGets.push(request.url());
   if(url.hostname==="127.0.0.1")return route.continue();
   // App CSS imports Google Fonts. Serve an empty, deterministic stylesheet
   // rather than aborting a render-blocking @import in Chromium.
   if(url.hostname==="fonts.googleapis.com")
     return route.fulfill({status:200,contentType:"text/css",body:""});
   if(url.hostname==="images.weserv.nl"){
    proxyRequests++;
    assert.equal(url.searchParams.get("w"),"600");
    return failPhoto?route.abort():route.fulfill({status:200,contentType:"image/png",body:pixel});
   }
   if(url.hostname==="uploads.example.invalid"){
    directRequests++;
    return route.abort();
   }
   blocked.push(url.origin);
   return route.abort();
  });
  const page=await ctx.newPage(),errors=[],badResponses=[];
  page.on("pageerror",err=>errors.push(String(err)));
  page.on("console",msg=>{if(msg.type()==="error")errors.push("console: "+msg.text());});
  page.on("response",response=>{if(response.status()>=400)badResponses.push(response.status()+" "+response.url());});
  const unfinished=new Set();
  page.on("request",request=>unfinished.add(request.url()));
  page.on("requestfinished",request=>unfinished.delete(request.url()));
  page.on("requestfailed",request=>{unfinished.delete(request.url());errors.push("requestfailed: "+request.url()+" "+request.failure()?.errorText);});
  page.setDefaultTimeout(7000);
  await page.goto(base+"/tests/l3-p2-photo-fixture.html",{waitUntil:"domcontentloaded"});
  try {
   await page.getByRole("button",{name:/Load photo: Demo Kota photo/i}).waitFor();
  } catch(error) {
   const report=await page.evaluate(()=>({root:document.getElementById("root")?.innerHTML?.slice(0,3800),
    bodyText:document.body?.innerText?.slice(0,900),
    scripts:[...document.scripts].map(el=>el.src||"inline").slice(-5),
    preference:localStorage.getItem("data_saver_enabled"),
   }));
   console.error("L3_P2_FIXTURE_DIAGNOSTIC",JSON.stringify({url:page.url(),errors,badResponses,unfinished:[...unfinished].slice(0,25),report}));
   throw error;
  }
  await page.getByText("Previously seen shops").waitFor();
  assert.equal(await page.locator("img").count(),0,"Saved Data Saver must not mount the remote photo.");
  assert.equal(proxyRequests+directRequests,0,"No photo transfer allowed before opt-in.");
  const directory=page.getByRole("region",{name:"Last seen shops, offline reference only"});
  assert.match(await directory.innerText(),/Saved names only, not a live menu/);
  assert.match(await directory.innerText(),/Offline ordering is unavailable/);
  assert.doesNotMatch(await directory.innerText(),/R25|4\.8|0710000000|26\.0|Pickup at shop/);
  assert.equal(await directory.locator("button, a[href]").count(),0);
  await page.screenshot({path:path.join(dir,`01-data-saver-${width}-${failPhoto}.png`),fullPage:true});
  await page.getByRole("button",{name:/Load photo: Demo Kota photo/i}).click();
  if(failPhoto){await page.getByRole("img",{name:"Menu item photo not available: Demo Kota photo"}).waitFor();assert.equal(await page.locator("img").count(),0);}else{await page.getByRole("img",{name:"Demo Kota photo"}).waitFor();await page.waitForFunction(()=>document.querySelector("img")?.complete===true);}
  assert.equal(proxyRequests,1,"Explicit reveal must fetch one optimized photo.");
  assert.equal(directRequests,failPhoto?1:0,"Direct fallback only after proxy error.");
  await page.screenshot({path:path.join(dir,`02-photo-outcome-${width}-${failPhoto}.png`),fullPage:true});
  const box=await page.evaluate(()=>({viewport:innerWidth,scroll:document.documentElement.scrollWidth}));
  assert.ok(box.scroll<=box.viewport+1,`Horizontal overflow at ${width}px: ${JSON.stringify(box)}`);
  assert.deepEqual(nonGets,[],"No POST or order writes are allowed in the isolated fixture.");
  assert.equal(blocked.some(host=>/firebase|supabase/.test(host)),false);
  const unexpected=failPhoto?errors.filter(e=>!e.includes("net::ERR_FAILED")&&!e.includes("net::ERR_BLOCKED_BY_CLIENT")):errors;assert.deepEqual(unexpected,[],`Unexpected UI errors at ${width}px`);
  console.log(`L3_P2_BROWSER_PASS width=${width} initial_image_requests=0 opt_in_proxy_requests=${proxyRequests} direct=${directRequests} offline_names_only=true no_writes=true`);
  await ctx.close();
 }
 console.log("L3_P2_BROWSER_ALL_PASS");
}finally{
 await browser?.close();
 await server.close();
}
