import {chromium} from 'playwright';
import {createServer} from 'vite';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import assert from 'node:assert/strict';
const customer=true;
const root=process.cwd(), out=resolve('ux-02b2-menu-evidence');
await mkdir(out,{recursive:true});
const origin='http://127.0.0.1:41719';
const uid=customer?'ux-fixture-customer':'ux-fixture-merchant', token='UX-FIXTURE-NOT-A-REAL-TOKEN';
const shopId='6f46296d-4815-43c4-a89d-11b0dcdabec5';
const adapterSource="const uxFixtureAuth=(()=>{if(location.origin!=="+JSON.stringify(origin)+"||!(window as any).__UX_SHELL_IDENTITY)throw Error('Synthetic identity is restricted to the isolated shell test');const user=(window as any).__UX_SHELL_IDENTITY;const currentUser={...user,getIdToken:async()=>"+JSON.stringify(token)+",getIdTokenResult:async()=>({token:"+JSON.stringify(token)+",claims:{}})};return {currentUser,authStateReady:async()=>{},onAuthStateChanged:(next:any)=>{let active=true;queueMicrotask(()=>{if(active){if(typeof next==='function')next(currentUser);else next.next(currentUser);}});return ()=>{active=false;}},onIdTokenChanged:(next:any)=>{let active=true;queueMicrotask(()=>{if(active){if(typeof next==='function')next(currentUser);else next.next(currentUser);}});return ()=>{active=false;}}};})();\n";
let adapted=0;
const plugin={name:'ux-test-only-identity-adapter',enforce:'pre',transform(code,id){
 if(id.split('?')[0]!==resolve(root,'src/lib/firebase.ts'))return null;
 const from=customer?'authInstance = getAuth(app);':'export const auth = getAuth(app);';
 const to=customer?'authInstance = uxFixtureAuth as unknown as Auth;':'export const auth = uxFixtureAuth as unknown as ReturnType<typeof getAuth>;';
 if(!code.includes(from))throw Error('Fixture boundary changed; do not bypass app ownership checks');
 code=code.replace(from,to);
 if(!customer){
  const fromRead='const snap = await getDoc(userDocRef);';
  if(!code.includes(fromRead))throw Error('Fixture profile boundary changed');
  // Keep the real session metadata projection; replace only the profile document read in the dev-server copy.
  code=code.replace(fromRead,"const snap = { exists:()=>true, data:()=>({full_name:'UX Fixture Merchant',phone:''}) };");
 }
 adapted++;
 return {code:adapterSource+code,map:null};
}};
const server=await createServer({root,server:{host:'127.0.0.1',port:41719,strictPort:true,hmr:false},plugins:[plugin],define:{'import.meta.env.VITE_LOCALEATS_API_URL':JSON.stringify(origin),'import.meta.env.VITE_PICKUP_ORDERING_ENABLED':'"false"','import.meta.env.VITE_PROFILE_WRITES_ENABLED':'"false"'}});
let browser;const results=[];
try{
 await server.listen();browser=await chromium.launch({headless:true});
 const sizes=[[320,568],[390,844],[768,1024],[1440,900]];
 for(const [width,height] of sizes)for(const theme of ['light','dark'])for(const variant of ['no-location','located']){
  const c=await browser.newContext({viewport:{width,height},colorScheme:theme,reducedMotion:'reduce',serviceWorkers:'block',permissions:[],timezoneId:'Africa/Johannesburg'});
  const reads=[],blocked=[],blockedReadTransports=[],mutations=[],errors=[];
  await c.routeWebSocket('**/*',ws=>ws.close());
  await c.addInitScript(({uid,theme,variant,customer,shopId})=>{
   window.__UX_SHELL_IDENTITY={uid,email:'ux-fixture@example.invalid',displayName:customer?'UX Fixture Customer':'UX Fixture Merchant',emailVerified:true,isAnonymous:false,phoneNumber:null,metadata:{creationTime:'2026-01-01T00:00:00.000Z'}};
   localStorage.setItem('dark_mode',String(theme==='dark'));
   if(variant==='kitchen')localStorage.setItem('localeats_kitchen_mode','true');

   // Synthetic coordinates exist only in this browser context, never persisted or transmitted.
   const located=variant!=='no-location';
   const position={coords:{latitude:-26,longitude:28,accuracy:10,altitude:null,altitudeAccuracy:null,heading:null,speed:null},timestamp:Date.now()};
   const get=(ok,fail)=>located?ok(position):fail?.({code:1,PERMISSION_DENIED:1,TIMEOUT:3,message:'Fixture denied'});
   Object.defineProperty(navigator,'geolocation',{value:{getCurrentPosition:get,watchPosition:(ok,fail)=>{get(ok,fail);return 1;},clearWatch:()=>{}}});
  },{uid,theme,variant,customer,shopId});
  const shop={id:shopId,owner_id:variant==='wrong-owner'?'ux-foreign-owner':'ux-fixture-merchant',name:'UX Fixture Kitchen',approval_status:'approved',is_active:variant!=='closed',availability_revision:1,category:'Kota',description:'Synthetic fixture only',location:'Fixture area',opening_time:'08:00',closing_time:'22:00',lat:-26,lng:28,latitude:-26,longitude:28};
  const shops=[
    {...shop,id:'fixture-far',name:'Fixture Far Kitchen',lat:-26.055,latitude:-26.055,is_active:true},
    {...shop,id:'fixture-near-2',name:'Fixture Second Kitchen',lat:-26.018,latitude:-26.018,is_active:true},
    {...shop,id:shopId,name:'Fixture Nearest Kitchen',lat:-26.005,latitude:-26.005,is_active:true},
    {...shop,id:'fixture-closed',name:'Fixture Closed Kitchen',lat:-26.010,latitude:-26.010,is_active:false},
  ].map(x=>({...x,opening_time:'00:00',closing_time:'23:59',logo_url:'',rating:0}));
  const menu={id:'ux-fixture-menu',shop_id:shopId,name:'Fixture Kota',price:25,is_available:true,image_url:''};
  await c.route('**/*',async r=>{
    const req=r.request(),u=new URL(req.url()),method=req.method(),p=u.pathname;
    if(method==='POST'&&u.origin==='https://firestore.googleapis.com'&&p==='/google.firestore.v1.Firestore/Listen/channel'){blockedReadTransports.push(p);return r.abort();}
    if(!['GET','HEAD'].includes(method)){mutations.push(method+' '+u.origin+p);return r.abort();}
    if(u.origin===origin&&p.startsWith('/api/')){
      const pub=p==='/api/v1/catalog/shops'||p==='/api/v1/catalog/pickup-shops'||shops.some(shop=>p==='/api/v1/catalog/shops/'+shop.id+'/menu');
      const allowed=pub|| (customer?['/api/v1/profiles/me','/api/v1/orders','/api/v1/orders/history','/api/v1/notifications']:['/api/v1/merchant/shop','/api/v1/merchant/orders']).includes(p);
      if(!allowed){blocked.push(method+' '+p);return r.abort();}
      if(!pub&&req.headers().authorization!=='Bearer fb-'+token)return r.fulfill({status:401,json:{success:false,code:'UNAUTHORIZED'}});
      reads.push({path:p,authorized:req.headers().authorization==='Bearer fb-'+token});
      let payload={success:true};
      if(variant==='unavailable'&&(p.endsWith('/shops')||p.endsWith('/pickup-shops')))return r.fulfill({status:503,json:{success:false,code:'CATALOG_UNAVAILABLE',error:'Synthetic catalog unavailable'}});
      if(variant==='partial'&&p==='/api/v1/catalog/shops/fixture-near-2/menu')return r.fulfill({status:503,json:{success:false,code:'MENU_UNAVAILABLE'}});
      if(p.endsWith('/merchant/shop'))payload.shop=shop;
      else if(p.endsWith('/profiles/me'))payload.profile={user_id:uid,fullName:'UX Fixture Customer',email:'ux-fixture@example.invalid',phone:'',city:'Johannesburg',country:'South Africa',role:'customer',favorites:[]};
      else if(p.endsWith('/menu')){const id=p.split('/')[5];await new Promise(resolve=>setTimeout(resolve,id==='fixture-far'?350:60));payload.menu_items=[{...menu,id:id+'-kota',shop_id:id,category:'Kota',description:'Synthetic menu description for readability.'},{...menu,id:id+'-large',shop_id:id,name:'Fixture Extra Large Kota with Egg and Cheese',category:'Kota',price:39,description:'Long synthetic name and description to test the original food card.'},{...menu,id:id+'-drink',shop_id:id,name:'Fixture Juice',category:'Drinks',price:12},{...menu,id:id+'-hidden',name:'Fixture Unavailable Item',is_available:false}];}
      else if(p.endsWith('/shops')||p.endsWith('/pickup-shops'))payload.shops=variant==='empty'?[]:shops;
      else if(p.endsWith('/notifications'))payload.notifications=[];
      else {payload.orders=[];payload.has_more=false;}
      return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(payload)});
    }
    if(u.origin===origin&&!/^\/(?:auth|rest|functions|rpc)(?:\/|$)/.test(p))return r.continue();
    if(u.protocol==='data:'||u.protocol==='blob:')return r.continue();
    blocked.push(method+' '+u.origin+p);return r.abort();
  });
  const page=await c.newPage();page.on('pageerror',e=>errors.push(String(e)));
  const capture=async state=>{
    await page.evaluate(async()=>{await document.fonts.ready;await new Promise(requestAnimationFrame);});
    await page.waitForFunction(expected=>document.documentElement.classList.contains('dark')===expected&&document.body.classList.contains('dark')===expected,theme==='dark');
    const metrics=await page.evaluate(()=>{
      const box=e=>{const b=e.getBoundingClientRect();return{x:b.x,y:b.y,w:b.width,h:b.height,bottom:b.bottom}};
      const visible=e=>{const b=box(e),s=getComputedStyle(e);return b.w>0&&b.h>0&&s.visibility!=='hidden'&&s.display!=='none'};
      const label=e=>(e.getAttribute('aria-label')||e.innerText||e.id||e.tagName).trim().slice(0,120);
      const fixed=[...document.querySelectorAll('body *')].filter(e=>visible(e)&&['fixed','sticky'].includes(getComputedStyle(e).position)).map(e=>({label:label(e),...box(e)}));
      const controls=[...document.querySelectorAll('button:not([disabled]),a[href],input:not([type=hidden]),[role=button]')].filter(visible).map(e=>{const b=box(e),x=b.x+b.w/2,y=b.y+b.h/2,hit=x>=0&&x<innerWidth&&y>=0&&y<innerHeight?document.elementFromPoint(x,y):null;return {label:label(e),...b,covered:!!hit&&hit!==e&&!e.contains(hit),cover:hit?label(hit):null}});
      const main=document.querySelector('main'), first=main?.firstElementChild;
      const banner=fixed.find(b=>b.label.includes('Store Offline - Not Receiving Orders'));
      return {viewport:{width:innerWidth,height:innerHeight},documentWidth:document.documentElement.scrollWidth,theme:document.documentElement.classList.contains('dark'),fixed,controls,main:main?box(main):null,mainFirst:first?box(first):null,offlineBanner:banner||null,offlineBannerOverlap:banner&&first?Math.max(0,banner.bottom-box(first).y):null,bodyText:document.body.innerText.slice(0,1500)};
    });
    const visualTheme=await page.evaluate(()=>{const root=document.querySelector('[class*="dark:bg-slate-950"]');const input=document.querySelector('#store-menu-search input');return {rootClass:document.documentElement.className,bodyClass:document.body.className,saved:localStorage.getItem('dark_mode'),menuSurface:root?getComputedStyle(root).backgroundColor:null,searchBackground:input?getComputedStyle(input).backgroundColor:null,searchFont:input?getComputedStyle(input).fontSize:null,menuLabels:[...document.querySelectorAll('h4')].map(e=>({text:e.textContent,client:e.clientWidth,scroll:e.scrollWidth,font:getComputedStyle(e).fontSize})),sortButtons:[...document.querySelectorAll('#store-menu-search button')].map(e=>({label:e.textContent,w:e.getBoundingClientRect().width,h:e.getBoundingClientRect().height,font:getComputedStyle(e).fontSize,pressed:e.getAttribute('aria-pressed')}))};});
    assert.equal(visualTheme.saved,String(theme==='dark'),'Actual persisted app theme must match requested theme');
    if(state!=='blocked'&&state!=='home'){
      assert.ok(visualTheme.searchBackground,'Menu search style missing');
      const rgb=await page.evaluate(color=>{const canvas=document.createElement('canvas');canvas.width=1;canvas.height=1;const ctx=canvas.getContext('2d',{colorSpace:'srgb'});if(!ctx||!CSS.supports('color',color))throw Error('Cannot measure computed CSS colour');ctx.fillStyle=color;ctx.fillRect(0,0,1,1);const pixel=ctx.getImageData(0,0,1,1).data;if(pixel[3]!==255)throw Error('Menu background not opaque');return Array.from(pixel.slice(0,3));},visualTheme.searchBackground);
      visualTheme.searchBackgroundRGB=rgb;
      assert.ok(rgb?.length===3,'Computed menu background unavailable');
      assert.equal(rgb.reduce((a,b)=>a+b,0)<384,theme==='dark','Actual computed menu search background must match theme');
    }
    if(['menu','filtered','sorted','no-results'].includes(state)){
      assert.ok(parseFloat(visualTheme.searchFont)>=12,'Menu search minimum 12px');
      assert.ok(visualTheme.sortButtons.filter(b=>b.label.trim()).every(b=>b.h>=44&&b.w>=44&&parseFloat(b.font)>=12&&['true','false'].includes(b.pressed)),'Sort controls must have 44px targets, 12px text and pressed state');
      assert.ok(visualTheme.menuLabels.filter(b=>b.text?.startsWith('Fixture')).every(b=>b.scroll<=b.client+1),'Menu names must not be horizontally clipped');
    }
    if(['menu','sorted','category-collapsed','category-expanded'].includes(state)){
      const evidence=await page.evaluate(()=>{
        const pixel=color=>{const c=document.createElement('canvas');c.width=c.height=1;const ctx=c.getContext('2d',{colorSpace:'srgb'});ctx.fillStyle=color;ctx.fillRect(0,0,1,1);return Array.from(ctx.getImageData(0,0,1,1).data);};
        const lum=rgb=>rgb.slice(0,3).map(v=>{const x=v/255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4;}).reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);
        const measures=[...document.querySelectorAll('[id^="category-sec-"] button')].filter(e=>/^(Location needed|Outside area)$/i.test(e.innerText.trim())).map(e=>{const s=getComputedStyle(e),fg=pixel(s.color),bg=pixel(s.backgroundColor),a=lum(fg),b=lum(bg);return {text:e.innerText,w:e.getBoundingClientRect().width,h:e.getBoundingClientRect().height,fg,bg,ratio:(Math.max(a,b)+.05)/(Math.min(a,b)+.05)};});
        const tabs=[...document.querySelectorAll('[id^="cat-btn-"]')].map(e=>({text:e.innerText,w:e.getBoundingClientRect().width,h:e.getBoundingClientRect().height,pressed:e.getAttribute('aria-pressed')}));
        const header=document.querySelector('[role="img"][aria-label="Shop photo not available: Fixture Far Kitchen"]');
        return {measures,tabs,heroPlaceholder:header?{text:header.innerText,label:header.getAttribute('aria-label')}:null};
      });
      assert.ok(evidence.measures.length>0&&evidence.measures.every(b=>b.w>=44&&b.h>=44&&b.fg[3]===255&&b.bg[3]===255&&b.ratio>=4.5),'Browse explanation controls must be readable and reachable');
      assert.ok(evidence.tabs.length===3&&evidence.tabs.every(b=>b.w>=44&&b.h>=44&&['true','false'].includes(b.pressed)),'Category controls must be reachable and expose selection');
      assert.ok(evidence.heroPlaceholder&&!evidence.heroPlaceholder.text.trim(),'Hero fallback must not duplicate foreground shop labels');
      metrics.menuAccessibility=evidence;
    }
    metrics.visualTheme=visualTheme;
    const file=variant+'-'+state+'-'+width+'-'+theme+'.png';
    await page.screenshot({path:join(out,file),fullPage:true,animations:'disabled'});
    results.push({width,height,theme,variant,state,file,metrics,reads:[...reads],blocked:[...new Set(blocked)],blockedReadTransports:[...blockedReadTransports],mutations:[...mutations],errors:[...errors]});
    await writeFile(join(out,'results.json'),JSON.stringify(results,null,2));
  };
  try{
    await page.goto(origin+'/',{waitUntil:'domcontentloaded'});
    const privacy=page.locator('#popia-legal-bar');
    await privacy.waitFor({timeout:25000});await page.getByRole('button',{name:'Accept',exact:true}).click();
    await page.getByRole('button',{name:'Essential Only',exact:true}).click();
    await page.getByRole('button',{name:'Home',exact:true}).waitFor({timeout:25000});
    const guide=page.getByRole('dialog',{name:'Pickup app guide'});if(await guide.isVisible())await page.keyboard.press('Escape');
    const card=name=>page.getByRole('button',{name:new RegExp('^Fixture '+name+' Kitchen\\.')});
    await card('Nearest').waitFor({timeout:20000});await card('Far').waitFor({timeout:20000});
    await page.waitForFunction(expected=>document.documentElement.classList.contains('dark')===expected,theme==='dark');
    await capture('home');
    await card('Far').evaluate(e=>e.scrollIntoView({block:'center'}));await card('Far').click({trial:true});
    await card('Far').focus();await page.keyboard.press('Enter');
    await page.getByText('Fixture Kota',{exact:true}).first().waitFor({timeout:15000});
    const availability=page.getByTestId('menu-availability-status');await availability.waitFor();
    assert.equal((await availability.innerText()).trim(),variant==='no-location'?'LOCATION NEEDED':'OUTSIDE 4 KM');
    assert.equal(await page.getByText('Fixture Unavailable Item',{exact:true}).count(),0);
    assert.ok(await page.getByText(/R\s*25(?:\.00)?/).count()>0);
    await capture('menu');
    const search=page.locator('#store-menu-search input');await search.fill('Extra Large');
    await page.getByText('Fixture Extra Large Kota with Egg and Cheese',{exact:true}).waitFor();
    assert.equal(await page.getByText('Fixture Juice',{exact:true}).count(),0);
    await capture('filtered');
    const clear=page.getByRole('button',{name:'Clear menu search',exact:true});
    const cb=await clear.boundingBox();assert.ok(cb&&cb.width>=44&&cb.height>=44);
    await clear.focus();await page.keyboard.press('Enter');assert.equal(await search.inputValue(),'');
    await search.fill('no-fixture-matches');await page.getByText('No items found',{exact:true}).waitFor();
    await capture('no-results');
    await search.fill('');
    await page.getByText('Fixture Kota',{exact:true}).first().waitFor();
    const sort=page.getByRole('button',{name:/High.*Low/i});await sort.click();
    const category=page.locator('#category-sec-Kota');const labels=await category.locator('h4').allTextContents();
    assert.deepEqual(labels.map(x=>x.trim()),['Fixture Extra Large Kota with Egg and Cheese','Fixture Kota']);
    await capture('sorted');
    const collapse=category.getByRole('button',{name:'Collapse Kota category',exact:true});
    const collapseBox=await collapse.boundingBox();assert.ok(collapseBox&&collapseBox.height>=44);
    await collapse.focus();await page.keyboard.press('Enter');
    await category.getByRole('button',{name:'Expand Kota category',exact:true}).waitFor();
    assert.equal(await category.locator('h4').count(),0);
    await capture('category-collapsed');
    const expand=category.getByRole('button',{name:'Expand Kota dishes',exact:true});await expand.focus();await page.keyboard.press('Space');
    await category.getByRole('button',{name:'Collapse Kota category',exact:true}).waitFor();assert.equal(await category.locator('h4').count(),2);
    await capture('category-expanded');
    const action=category.getByRole('button',{name:variant==='no-location'?'Location needed':'Outside area',exact:true}).first();
    await action.focus();await page.keyboard.press('Enter');await page.getByText(variant==='no-location'?'You can browse real menus. Allow genuine location access to check pickup eligibility before ordering.':'This shop is more than 4 km away. You can browse its real menu, but ordering is unavailable from your current location.',{exact:true}).waitFor();
    await capture('browse-restriction');
    assert.ok(reads.some(r=>r.path==='/api/v1/catalog/shops'),'Real catalog read must reach fixture');
    assert.ok(results.every(r=>r.metrics.documentWidth<=r.width+1),'No horizontal overflow');
    assert.deepEqual(mutations,[],'Unexpected blocked mutation attempt');assert.deepEqual(errors,[],'Unexpected runtime exception');
  }catch(e){await capture('blocked');throw e;}finally{await c.close();}
 }
 assert.ok(adapted>0,'Fixture auth boundary not loaded');console.log('UX_02B_MENU_CAPTURED',results.length);
}finally{await browser?.close();await server.close();}
