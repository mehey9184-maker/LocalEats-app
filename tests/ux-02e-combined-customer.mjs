import {chromium} from 'playwright';
import {createServer} from 'vite';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import assert from 'node:assert/strict';
const customer=true;
const root=process.cwd(), out=resolve('ux-02e-combined-evidence');
await mkdir(out,{recursive:true});
const origin='http://127.0.0.1:41719';
const uid=customer?'ux-fixture-customer':'ux-fixture-merchant', token='UX-FIXTURE-NOT-A-REAL-TOKEN';
const shopId='6f46296d-4815-43c4-a89d-11b0dcdabec5';
const adapterSource="const uxFixtureAuth=(()=>{if(location.origin!=="+JSON.stringify(origin)+"||!(window as any).__UX_SHELL_IDENTITY)throw Error('Synthetic identity is restricted to the isolated shell test');const user=(window as any).__UX_SHELL_IDENTITY;const currentUser={...user,getIdToken:async()=>"+JSON.stringify(token)+",getIdTokenResult:async()=>({token:"+JSON.stringify(token)+",claims:{}})};return {get currentUser(){return user.uid===currentUser.uid?currentUser:{...currentUser,uid:user.uid};},authStateReady:async()=>{},onAuthStateChanged:(next:any)=>{let active=true;queueMicrotask(()=>{if(active){if(typeof next==='function')next(currentUser);else next.next(currentUser);}});return ()=>{active=false;}},onIdTokenChanged:(next:any)=>{let active=true;queueMicrotask(()=>{if(active){if(typeof next==='function')next(currentUser);else next.next(currentUser);}});return ()=>{active=false;}}};})();\n";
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
const server=await createServer({root,server:{host:'127.0.0.1',port:41719,strictPort:true,hmr:false},plugins:[plugin],define:{'import.meta.env.VITE_LOCALEATS_API_URL':JSON.stringify(origin),'import.meta.env.VITE_PICKUP_ORDERING_ENABLED':'"true"','import.meta.env.VITE_PROFILE_WRITES_ENABLED':'"false"'}});
let browser;const results=[];
try{
 await server.listen();browser=await chromium.launch({headless:true});
 const sizes=[[320,568],[390,844],[768,1024],[1440,900]];
 for(const [width,height] of sizes)for(const theme of ['light','dark'])for(const variant of ['located']){
  const c=await browser.newContext({viewport:{width,height},colorScheme:theme,reducedMotion:'reduce',serviceWorkers:'block',permissions:[],timezoneId:'Africa/Johannesburg'});
  const reads=[],blocked=[],blockedReadTransports=[],mutations=[],errors=[],quotes=[],creates=[];let price=31,drop=true,holdFirst=true,releaseFirst,persistedOrder=null,historyUnavailable=false;const firstGate=new Promise(resolve=>{releaseFirst=resolve;});
  await c.routeWebSocket('**/*',ws=>ws.close());
  await c.addInitScript(({uid,theme,variant,customer,shopId})=>{
   window.__UX_SHELL_IDENTITY={uid,email:'ux-fixture@example.invalid',displayName:customer?'UX Fixture Customer':'UX Fixture Merchant',emailVerified:true,isAnonymous:false,phoneNumber:null,metadata:{creationTime:'2026-01-01T00:00:00.000Z'}};
   localStorage.setItem('dark_mode',String(theme==='dark'));
   sessionStorage.setItem('pickup-create:foreign-fixture-account','foreign-fixture-pending');
   // Synthetic saved cart belongs only to the isolated test identity.
   localStorage.setItem('userProfile',JSON.stringify({id:uid,fullName:'UX Fixture Customer',email:'ux-fixture@example.invalid',phone:'',address:'',city:'Johannesburg',country:'South Africa',role:'customer'}));
   // Begin empty: the actual UI must add the food.
   localStorage.removeItem('cart');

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
  ].map(x=>({...x,opening_time:'00:00',closing_time:'23:59',logo_url:'',rating:0,pickup_payment_methods:variant==='cash-only'?['cash']:variant==='no-methods'?[]:['cash','card_machine']}));
  const menu={id:'ux-fixture-menu',shop_id:shopId,name:'Fixture Kota',price:25,is_available:true,image_url:''};
  await c.route('**/*',async r=>{
    const req=r.request(),u=new URL(req.url()),method=req.method(),p=u.pathname;
    if(method==='POST'&&u.origin==='https://firestore.googleapis.com'&&p==='/google.firestore.v1.Firestore/Listen/channel'){blockedReadTransports.push(p);return r.abort();}
    // These exact synthetic POSTs are fulfilled entirely in browser routing; none reaches a server.
    if(method==='POST'&&u.origin===origin&&['/api/v1/orders/quote','/api/v1/orders'].includes(p)){
      assert.equal(req.headers().authorization,'Bearer fb-'+token);
      const body=req.postDataJSON();assert.equal(body.shop_id,shopId);assert.equal(body.delivery_type,'collection');
      assert.equal(body.customer_details.phone,'0700000000');assert.equal(body.customer_details.name,'UX Fixture Customer');
      assert.equal(body.items.length,1);assert.equal(body.items[0].menu_item_id,shopId+'-kota');
      assert.ok(['cash','card_machine'].includes(body.payment_method));if(variant==='cash-only')assert.equal(body.payment_method,'cash');
      assert.notEqual(variant,'no-location');assert.notEqual(variant,'no-methods');
      assert.equal(body.launch_location.lat,-26);assert.equal(body.launch_location.lng,28);
      if(p.endsWith('/quote')){
        const q=body.items[0].quantity,total=price*100*q,unit=price*100;
        const fingerprint='fixture-'+body.idempotency_key+'-'+total+'-'+body.payment_method;
        quotes.push({body,total,fingerprint});
        if(holdFirst&&quotes.length===1)await firstGate;
        try{return await r.fulfill({status:200,json:{success:true,quote:{can_submit:true,lines:[{menu_item_id:shopId+'-kota',name:'Fixture Kota',quantity:q,unit_minor:unit,line_minor:total}],subtotal_minor:total,total_minor:total,service_fee_minor:0,delivery_fee_minor:0,discount_minor:0,tip_minor:0,pricing_fingerprint:fingerprint}}});}catch{return;}
      }
      creates.push(body);
      const match=quotes.find(q=>q.body.idempotency_key===body.idempotency_key);assert.ok(match);
      assert.deepEqual(body.consent,{currency:'ZAR',total_minor:match.total,pricing_fingerprint:match.fingerprint});
      if(drop){drop=false;return r.abort();}
      assert.deepEqual(body,creates[0],'Retry must replay exactly the original confirmed intent');
      persistedOrder={id:'fixture-order-1',shop_id:shopId,user_id:uid,delivery_type:'collection',status:'pending',delivery_status:'none',payment_status:'unpaid',payment_method:body.payment_method,revision:1,customer_name:'UX Fixture Customer',phone:'0700000000',total_price:match.total/100,items:[{menu_item_id:shopId+'-kota',name:'Fixture Kota',quantity:body.items[0].quantity,unit_price:match.total/100/body.items[0].quantity,line_total:match.total/100}],created_at:'2026-11-28T10:00:00Z'};return r.fulfill({status:200,json:{success:true,replayed:true,order:persistedOrder}});
    }
    if(!['GET','HEAD'].includes(method)){mutations.push(method+' '+u.origin+p);return r.abort();}
    if(u.origin===origin&&p.startsWith('/api/')){
      const pub=p==='/api/v1/catalog/shops'||p==='/api/v1/catalog/pickup-shops'||shops.some(shop=>p==='/api/v1/catalog/shops/'+shop.id+'/menu');
      const allowed=pub|| (customer?['/api/v1/profiles/me','/api/v1/orders','/api/v1/orders/history','/api/v1/orders/fixture-order-1','/api/v1/notifications']:['/api/v1/merchant/shop','/api/v1/merchant/orders']).includes(p);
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
      else if(historyUnavailable&&p==='/api/v1/orders')return r.fulfill({status:503,json:{success:false,code:'HISTORY_UNAVAILABLE',error:'Synthetic status outage'}});
      else if(p.endsWith('/fixture-order-1')){payload.order=persistedOrder;payload.events=[];}
      else {payload.orders=persistedOrder?[persistedOrder]:[];payload.has_more=false;}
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
    const visualTheme=await page.evaluate(()=>{const root=document.documentElement;const bg=getComputedStyle(document.body).backgroundColor;return {rootClass:root.className,bodyClass:document.body.className,saved:localStorage.getItem('dark_mode'),bodyBackground:bg,cart:JSON.parse(localStorage.getItem('cart')||'[]').map(i=>({id:i.id,shopId:i.shopId,quantity:i.quantity,price:i.price}))};});
    assert.equal(visualTheme.saved,String(theme==='dark'),'Actual persisted theme must match');
    metrics.visualTheme=visualTheme;
    if(['verified-one','verified-two'].includes(state)){
      const warning=page.getByTestId('pickup-price-change');await warning.waitFor();
      const confirm=page.getByRole('button',{name:'Confirm pickup order'});
      const wb=await warning.boundingBox(),cb=await confirm.boundingBox();
      assert.ok(wb&&cb&&wb.y>=0&&wb.y+wb.height<=cb.y+1&&cb.y+cb.height<=height+1,'Price change and confirmation both visible without scrolling');
      assert.match(await warning.innerText(),state==='verified-one'?/R25\.00 estimate.*R31\.00 verified/:/R50\.00 estimate.*R62\.00 verified/);
    }
    if(state.startsWith('tracking-')&&state!=='tracking-history'){
      const measured=await page.evaluate(()=>{
        const rgb=color=>{const c=document.createElement('canvas');c.width=c.height=1;const ctx=c.getContext('2d',{colorSpace:'srgb'});ctx.fillStyle=color;ctx.fillRect(0,0,1,1);return Array.from(ctx.getImageData(0,0,1,1).data);};
        const lum=arr=>arr.slice(0,3).map(v=>{const x=v/255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4;}).reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);
        const labels=[...document.querySelectorAll('[data-testid="pickup-stage-label"]')].map(e=>{const r=e.getBoundingClientRect(),p=e.parentElement.getBoundingClientRect();return {text:e.innerText,w:r.width,column:p.width,lines:r.height/parseFloat(getComputedStyle(e).lineHeight)};});
        const hint=document.querySelector('[data-testid="pickup-handover-hint"]');let contrast=null;
        if(hint){const bg=rgb(getComputedStyle(hint.closest('article')).backgroundColor),fg=rgb(getComputedStyle(hint).color);contrast=(Math.max(lum(bg),lum(fg))+.05)/(Math.min(lum(bg),lum(fg))+.05);}
        const controls=[...document.querySelectorAll('main button,main a[href],header button')].filter(e=>e.getClientRects().length).map(e=>{const r=e.getBoundingClientRect();return {label:e.getAttribute('aria-label')||e.innerText,w:r.width,h:r.height};});
        return {labels,contrast,controls};
      });
      assert.ok(measured.labels.every(l=>l.w<=l.column+1&&l.lines<=1.1),'Progress labels must fit on one line');
      assert.ok(measured.controls.every(c=>c.h>=44-0.1),'Tracking touch height >=44px');
      if(measured.contrast!==null)assert.ok(measured.contrast>=4.5,'Handover guidance normal-text contrast >=4.5');
      metrics.trackingAccessibility=measured;
    }
    const file=variant+'-'+state+'-'+width+'-'+theme+'.png';
    await page.screenshot({path:join(out,file),fullPage:true,animations:'disabled'});
    results.push({width,height,theme,variant,state,file,metrics,reads:[...reads],blocked:[...new Set(blocked)],blockedReadTransports:[...blockedReadTransports],mutations:[...mutations],syntheticQuoteCount:quotes.length,syntheticCreateCount:creates.length,errors:[...errors]});
    await writeFile(join(out,'results.json'),JSON.stringify(results,null,2));
  };
  try{
    await page.goto(origin+'/',{waitUntil:'domcontentloaded'});
    const privacy=page.locator('#popia-legal-bar');
    await privacy.waitFor({timeout:25000});await page.getByRole('button',{name:'Accept',exact:true}).click();
    await page.getByRole('button',{name:'Essential Only',exact:true}).click();
    await page.getByRole('button',{name:'Home',exact:true}).waitFor({timeout:25000});
    const guide=page.getByRole('dialog',{name:'Pickup app guide'});
    // Fresh contexts always owe the initial guide. Wait for its scheduled appearance
    // and use its actual Escape handler, rather than race isVisible before mount.
    await guide.getByRole('button',{name:'Close guide',exact:true}).waitFor({state:'visible',timeout:15000});
    await page.keyboard.press('Escape');await guide.waitFor({state:'detached'});
    assert.equal(await page.evaluate(()=>localStorage.getItem('localeats_tour_seen')),'true');
    assert.equal(await page.evaluate(()=>localStorage.getItem('localeats_interactive_tour_seen')),'true');
    const card=name=>page.getByRole('button',{name:new RegExp('^Fixture '+name+' Kitchen\\.')});
    await card('Nearest').waitFor({timeout:20000});
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('cart')||'[]').length),0);
    await capture('discovery');
    // Open the distant menu, verify browse-only and no cart changes.
    await card('Far').focus();await page.keyboard.press('Enter');
    // The header badge is visually uppercased by CSS; match its semantic text case-insensitively.
    await page.getByText(/^\s*(?:[•●]\s*)?outside 4 km\s*$/i).first().waitFor();
    await page.getByText('Outside your pickup area',{exact:true}).waitFor();
    await page.getByText(/This shop is 6\.1 km away\. LocalEats supports ordering only within 4 km\./i).waitFor();
    await page.getByRole('button',{name:'Outside area',exact:true}).first().click();
    await page.getByText('This shop is more than 4 km away. You can browse its real menu, but ordering is unavailable from your current location.',{exact:true}).waitFor();
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('cart')||'[]').length),0);
    assert.equal(quotes.length,0,'Outside-area action must not request a pickup quote');
    assert.equal(creates.length,0,'Outside-area action must not create an order');
    await capture('outside-restriction');
    await page.getByRole('button',{name:'OK',exact:true}).click();
    await page.getByRole('button',{name:'Home',exact:true}).click();
    await card('Nearest').waitFor({timeout:20000});
    await card('Nearest').click();
    const dish=page.locator('#category-sec-Kota').locator('h4').filter({hasText:/^Fixture Kota$/i});
    await dish.waitFor();
    const row=dish.locator('xpath=ancestor::div[.//button][1]');
    await capture('menu');
    const add=row.getByRole('button',{name:'Add',exact:true});
    await add.focus();await page.keyboard.press('Enter');
    const basket=page.getByRole('button',{name:/Add to Basket/});
    await basket.waitFor();
    await capture('quantity-selection');
    await basket.click();
    await page.waitForFunction(()=>JSON.parse(localStorage.getItem('cart')||'[]')[0]?.quantity===1);
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('cart')||'[]').length),1);
    await capture('food-added');
    const cartButton=page.getByRole('button',{name:/View shopping cart/});
    await cartButton.waitFor();await cartButton.click();
    const dialog=page.getByRole('dialog',{name:'Review your pickup order'});await dialog.waitFor();
    await dialog.getByLabel('Name',{exact:true}).fill('UX Fixture Customer');
    await dialog.getByLabel('Phone',{exact:true}).fill('0700000000');
    const confirm=dialog.getByRole('button',{name:'Confirm pickup order'});
    assert.equal(await confirm.isDisabled(),true);
    if(['no-methods','no-location'].includes(variant)){
      await page.waitForTimeout(600);
      assert.equal(quotes.length,0);assert.equal(creates.length,0);assert.equal(await confirm.isDisabled(),true);
      await capture('ineligible');
    }else{
      await page.waitForFunction(()=>document.body.innerText.includes('Checking the latest pickup total'));
      for(let i=0;i<100&&!quotes.length;i++)await page.waitForTimeout(50);
      assert.equal(quotes.length,1,'First synthetic quote must be held');
      const plus=dialog.getByRole('button',{name:'Increase quantity of Fixture Kota',exact:true});await plus.click();
      await dialog.getByText('R62.00',{exact:true}).last().waitFor();
      releaseFirst();await page.waitForTimeout(200);
      assert.equal(await dialog.getByText('R31.00',{exact:true}).count(),0,'Stale one-item quote must not replace the two-item total');
      assert.equal(creates.length,0);await capture('verified-two');
      const minus=dialog.getByRole('button',{name:'Decrease quantity of Fixture Kota',exact:true});await minus.click();
      await dialog.getByText('R31.00',{exact:true}).last().waitFor();
      if(variant==='cash-only')assert.equal(await dialog.getByRole('combobox').count(),0);
      else{
        await dialog.getByRole('combobox',{name:/Payment method/}).selectOption('card_machine');
        for(let i=0;i<100&&!quotes.some(q=>q.body.payment_method==='card_machine');i++)await page.waitForTimeout(50);
        assert.ok(quotes.some(q=>q.body.payment_method==='card_machine'));
      }
      await confirm.waitFor();for(let i=0;i<100&&await confirm.isDisabled();i++)await page.waitForTimeout(50);
      assert.equal(await confirm.isDisabled(),false);
      assert.equal(creates.length,0,'No automatic create after quote, quantity or payment edit');
      await capture('verified-one');
      // Simulate identity changing before React's session update; the handler must reject stale ownership.
      await page.evaluate(()=>{window.__UX_SHELL_IDENTITY.uid='foreign-fixture-account';});
      await confirm.evaluate(e=>e.click());await page.waitForTimeout(200);assert.equal(creates.length,0,'Stale account cannot submit a quote');
      await page.evaluate(uid=>{window.__UX_SHELL_IDENTITY.uid=uid;},uid);
      assert.equal(await page.evaluate(()=>sessionStorage.getItem('pickup-create:foreign-fixture-account')),'foreign-fixture-pending');
      await confirm.dblclick({delay:0,timeout:3000}).catch(async()=>{if(!creates.length)throw Error('Confirmation did not reach fixture');});
      await dialog.getByRole('button',{name:'Retry previous submission'}).waitFor();
      assert.equal(creates.length,1,'Rapid duplicate confirmation must make one attempt');
      const pending=await page.evaluate(uid=>JSON.parse(sessionStorage.getItem('pickup-create:'+uid)),uid);
      assert.deepEqual(pending,creates[0]);await dialog.getByText('Previously confirmed total',{exact:true}).waitFor();await capture('interrupted');
      await page.keyboard.press('Escape');await dialog.waitFor({state:'hidden'});
      await cartButton.click();await dialog.getByRole('button',{name:'Retry previous submission'}).waitFor();
      assert.equal(creates.length,1,'Reopen must not auto retry');
      await dialog.getByRole('button',{name:'Retry previous submission'}).click();
      for(let i=0;i<100&&creates.length<2;i++)await page.waitForTimeout(50);
      assert.equal(creates.length,2);assert.deepEqual(creates[0],creates[1]);
      await dialog.waitFor({state:'hidden'});
      assert.equal(await page.evaluate(uid=>sessionStorage.getItem('pickup-create:'+uid),uid),null);
      assert.equal(await page.evaluate(()=>sessionStorage.getItem('pickup-create:foreign-fixture-account')),'foreign-fixture-pending');
      await capture('recovered');
      const maybe=page.getByRole('button',{name:'Maybe later',exact:true});
      if(await maybe.isVisible())await maybe.click();
      await page.getByRole('heading',{name:'Track pickup',exact:true}).waitFor({timeout:20000});
      const progress=page.getByRole('list',{name:'Pickup progress'});
      const refresh=page.getByRole('button',{name:'Refresh pickup status'});
      const expectStage=async(label)=>{
        await progress.locator('[aria-current="step"]').getByText(label,{exact:true}).waitFor();
        assert.equal(await progress.locator('[aria-current="step"]').count(),1);
        assert.equal(await page.getByText(/On the way|Rider assigned|Delivered to your door/i).count(),0);
      };
      await expectStage('Pending');
      await page.getByText('Unpaid · Pay at shop',{exact:true}).waitFor();
      await capture('tracking-pending');
      const cancel=page.getByRole('button',{name:'Cancel pickup',exact:true});
      await cancel.click({trial:true});await cancel.click();
      await page.getByLabel('Cancellation reason').fill('Synthetic reason only; no cancellation requested');
      const keep=page.getByRole('button',{name:'Keep order',exact:true});await keep.focus();await page.keyboard.press('Enter');
      assert.equal(await page.getByRole('button',{name:'Confirm cancellation',exact:true}).count(),0);
      await capture('tracking-keep-order');
      persistedOrder={...persistedOrder,status:'preparing',revision:2};
      await refresh.click();await expectStage('Preparing');
      assert.equal(await page.getByRole('button',{name:'Cancel pickup',exact:true}).count(),0);
      await capture('tracking-preparing');
      historyUnavailable=true;
      await refresh.click();await page.getByText('Couldn’t refresh pickup status. These details are from the last successful update.',{exact:true}).waitFor();
      await expectStage('Preparing');await capture('tracking-stale');
      historyUnavailable=false;
      persistedOrder={...persistedOrder,status:'ready_for_pickup',revision:3};
      await refresh.click();await expectStage('Ready');
      await page.getByRole('heading',{name:'Ready for pickup',exact:true}).waitFor();
      assert.equal(await page.getByRole('link',{name:'Get directions',exact:true}).count(),1);
      const remind=page.getByRole('button',{name:'Remind me in 10 min',exact:true});await remind.click({trial:true});
      await capture('tracking-ready');
      persistedOrder={...persistedOrder,payment_status:'paid',revision:4};
      await refresh.click();await page.getByText('Paid at shop',{exact:true}).waitFor();
      await expectStage('Ready');await capture('tracking-paid-not-collected');
      persistedOrder={...persistedOrder,status:'collected',revision:5};
      await refresh.click();await page.getByRole('heading',{name:'No active pickups',exact:true}).waitFor();
      assert.equal(await progress.count(),0);
      await capture('tracking-collected');
      await page.getByRole('button',{name:'View order history',exact:true}).click();
      await page.getByText('Fixture Nearest Kitchen',{exact:true}).first().waitFor({timeout:20000});
      await capture('tracking-history');
      assert.equal(creates.length,2,'Tracking and recovery must not create another order');
    }
    assert.ok(reads.some(r=>r.path==='/api/v1/catalog/shops'),'Real catalog read must reach fixture');
    assert.ok(results.every(r=>r.metrics.documentWidth<=r.width+1),'No horizontal overflow');
    assert.deepEqual(mutations,[],'Unexpected blocked mutation attempt');assert.deepEqual(errors,[],'Unexpected runtime exception');
  }catch(e){await capture('blocked');throw e;}finally{releaseFirst();await c.close();}
 }
 assert.ok(adapted>0,'Fixture auth boundary not loaded');console.log('UX_02E_COMBINED_CAPTURED',results.length);
}finally{await browser?.close();await server.close();}
