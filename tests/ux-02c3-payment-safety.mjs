import {chromium} from 'playwright';
import {createServer} from 'vite';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import assert from 'node:assert/strict';
const customer=true;
const root=process.cwd(), out=resolve('ux-02c3-payment-evidence');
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
   // Synthetic saved cart belongs only to the isolated test identity.
   localStorage.setItem('userProfile',JSON.stringify({id:uid,fullName:'UX Fixture Customer',email:'ux-fixture@example.invalid',phone:'',address:'',city:'Johannesburg',country:'South Africa',role:'customer'}));
   localStorage.setItem('cart',JSON.stringify([{id:shopId+'-kota',shopId,name:'Fixture Kota',price:25,quantity:1,image:'',selectedCustomizations:[],specialInstructions:''}]));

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
    const visualTheme=await page.evaluate(()=>{const root=document.documentElement;const bg=getComputedStyle(document.body).backgroundColor;return {rootClass:root.className,bodyClass:document.body.className,saved:localStorage.getItem('dark_mode'),bodyBackground:bg,cart:JSON.parse(localStorage.getItem('cart')||'[]').map(i=>({id:i.id,shopId:i.shopId,quantity:i.quantity,price:i.price}))};});
    assert.equal(visualTheme.saved,String(theme==='dark'),'Actual persisted theme must match');
    const measured=await page.evaluate(()=>{const rect=e=>{const r=e.getBoundingClientRect();const s=getComputedStyle(e);return {text:e.innerText,w:r.width,h:r.height,whiteSpace:s.whiteSpace,client:e.clientWidth,scroll:e.scrollWidth};};return {prices:[...document.querySelectorAll('[data-testid="cart-unit-price"],[data-testid="cart-proceed-estimate"],[data-testid="checkout-preview-estimate"]')].filter(e=>e.getClientRects().length).map(rect),quantities:[...document.querySelectorAll('button[aria-label^="Increase quantity"],button[aria-label^="Decrease quantity"],button[aria-label^="Remove Fixture"]')].filter(e=>e.getClientRects().length).map(rect),clear:[...document.querySelectorAll('button[title="Clear Cart"]')].filter(e=>e.getClientRects().length).map(rect)};});
    if(state==='cart-one'||state==='cart-two'){
      assert.ok(measured.prices.length>=2&&measured.prices.every(p=>p.whiteSpace==='nowrap'&&p.scroll<=p.client+1),'Cart prices must stay on one line');
      assert.ok(measured.quantities.length>=2&&measured.quantities.every(p=>p.w>=44&&p.h>=44),'Cart quantity targets >=44px');
      assert.ok(measured.clear.length===1&&measured.clear[0].h>=44,'Clear cart target >=44px');
    }
    if(state==='checkout'||state==='checkout-review-reachable'){
      assert.ok(measured.prices.length>=1&&measured.prices.every(p=>p.whiteSpace==='nowrap'&&p.scroll<=p.client+1),'Checkout amount must stay on one line');
    }
    metrics.paymentAudit=await page.evaluate(()=>{const info=e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return {text:(e.innerText||e.getAttribute('aria-label')||'').trim().slice(0,160),w:r.width,h:r.height,client:e.clientWidth,scroll:e.scrollWidth,display:s.display,font:s.fontSize,tabIndex:e.tabIndex};};return {stepLabels:[...document.querySelectorAll('button span')].filter(e=>/^[234]\. (Pickup details|Payment|Review pickup quote)$/.test(e.innerText.trim())).map(info),radios:[...document.querySelectorAll('input[name="payment"]')].map(e=>({...info(e),value:e.value,checked:e.checked})),credentialFieldCount:[...document.querySelectorAll('input')].filter(e=>['e.g. 5231 4452 8890 1204','MM/YY','***'].includes(e.placeholder)&&e.getClientRects().length).length,credentialSaveVisible:document.body.innerText.includes('Save card details securely for 1-Tap future checkouts')};});
    if(['cash-at-shop','card-at-shop'].includes(state)){
      assert.equal(metrics.paymentAudit.credentialFieldCount,0);
      assert.equal(metrics.paymentAudit.radios.length,2);
      assert.ok(metrics.paymentAudit.radios.every(r=>r.display!=='none'&&r.tabIndex>=0));
    }
    metrics.cartAccessibility=measured;metrics.visualTheme=visualTheme;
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
    const guide=page.getByRole('dialog',{name:'Pickup app guide'});
    // Fresh contexts always owe the initial guide. Wait for its scheduled appearance
    // and use its actual Escape handler, rather than race isVisible before mount.
    await guide.getByRole('button',{name:'Close guide',exact:true}).waitFor({state:'visible',timeout:15000});
    await page.keyboard.press('Escape');await guide.waitFor({state:'detached'});
    assert.equal(await page.evaluate(()=>localStorage.getItem('localeats_tour_seen')),'true');
    assert.equal(await page.evaluate(()=>localStorage.getItem('localeats_interactive_tour_seen')),'true');
    const card=name=>page.getByRole('button',{name:new RegExp('^Fixture '+name+' Kitchen\\.')});
    await card('Nearest').waitFor({timeout:20000});
    const cartButton=page.getByRole('button',{name:/View shopping cart/});
    await cartButton.waitFor({timeout:20000});
    await capture('home-cart');
    await cartButton.click();
    await page.getByText('Your Food Cart',{exact:true}).waitFor();
    await page.getByText('Estimated pay at shop',{exact:true}).waitFor();
    const plus=page.getByRole('button',{name:'Increase quantity of Fixture Kota',exact:true});
    const dialog=page.getByRole('dialog').filter({hasText:'Your Food Cart'});
    await capture('cart-one');
    await plus.focus();await page.keyboard.press('Enter');
    await page.waitForFunction(()=>JSON.parse(localStorage.getItem('cart')||'[]')[0]?.quantity===2);
    await page.getByText('Subtotal (2 items)',{exact:true}).waitFor();
    assert.ok(await dialog.getByText('R 50.00',{exact:true}).count()>0,'Expected R50 estimate after increment');
    await capture('cart-two');
    const minus=page.getByRole('button',{name:'Decrease quantity of Fixture Kota',exact:true});
    await minus.focus();await page.keyboard.press('Space');
    await page.waitForFunction(()=>JSON.parse(localStorage.getItem('cart')||'[]')[0]?.quantity===1);
    const proceed=page.getByRole('button',{name:/Proceed to Checkout/i});
    await proceed.click({trial:true});await proceed.click();
    await page.getByText('Secure Checkout',{exact:true}).waitFor({timeout:20000});
    await page.getByText('Ordering is temporarily disabled. You can review your cart; no order or payment will be submitted.',{exact:true}).waitFor();
    assert.ok(await page.getByText('Cart Summary Preview',{exact:true}).count()>0);
    assert.equal(await page.getByRole('button',{name:'Place pickup order',exact:true}).count(),0);
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('cart')||'[]')[0]?.quantity),1);
    await page.getByText('Review your pickup details',{exact:true}).waitFor();
    const summary=page.getByRole('button',{name:/Cart Summary Preview/i});await summary.focus();await page.keyboard.press('Enter');assert.equal(await summary.getAttribute('aria-expanded'),'true');await page.keyboard.press('Space');assert.equal(await summary.getAttribute('aria-expanded'),'false');
    await capture('checkout');
    const review=page.getByRole('button',{name:'4. Review pickup quote',exact:true});
    await review.waitFor({timeout:10000});
    // Audit pointer reachability only; never execute the quote POST.
    await review.evaluate(e=>e.scrollIntoView({block:'center'}));
    await review.click({trial:true});
    await capture('checkout-review-reachable');
    // Walk only the local form stages. Use invented contact data, never payment credentials.
    await page.getByPlaceholder('e.g. Thabo Mokoena').fill('UX Fixture Customer');
    await page.getByPlaceholder('e.g. 072 123 4567').fill('0700000000');
    const save=page.getByLabel(/Save change details to user profile/i);
    if(await save.isChecked())await save.uncheck();
    await page.getByRole('button',{name:'Continue to Payment Method',exact:true}).click();
    await page.getByText('Settlement Method',{exact:true}).waitFor();
    await capture('cash-at-shop');
    const cash=page.getByRole('radio',{name:/Cash at the counter/i});
    const cardOption=page.getByRole('radio',{name:/Card at the counter/i});
    await cash.focus();assert.equal(await cash.evaluate(e=>document.activeElement===e),true);
    await page.keyboard.press('ArrowRight');assert.equal(await cardOption.isChecked(),true);
    await page.getByText('Pay using the shop’s physical card terminal when collecting your food, where available. No online payment or card details required.',{exact:true}).waitFor();
    await capture('card-at-shop');
    const credentialFields=page.locator('input[placeholder="e.g. 5231 4452 8890 1204"],input[placeholder="MM/YY"],input[placeholder="***"],input[autocomplete^="cc-"]');
    assert.equal(await credentialFields.count(),0,'Pickup must never request card credentials');
    assert.equal(await page.getByText(/Saved Cards|Enter Credit \/ Debit Card Payment Details|Save card details securely|Terminal Charge Authorized/i).count(),0);
    await cardOption.focus();await page.keyboard.press('ArrowLeft');assert.equal(await cash.isChecked(),true);
    await page.getByRole('button',{name:'Continue to Final Review',exact:true}).click();
    await page.getByText('Estimated pay at shop',{exact:true}).waitFor();
    await capture('final-review-estimate');
    assert.equal(await page.getByRole('button',{name:'Place pickup order',exact:true}).count(),0);
    const quote=page.getByRole('button',{name:'Review pickup quote',exact:true}).last();
    await quote.click({trial:true});
    await capture('final-quote-reachable');
    assert.ok(reads.some(r=>r.path==='/api/v1/catalog/shops'),'Real catalog read must reach fixture');
    assert.ok(results.every(r=>r.metrics.documentWidth<=r.width+1),'No horizontal overflow');
    assert.deepEqual(mutations,[],'Unexpected blocked mutation attempt');assert.deepEqual(errors,[],'Unexpected runtime exception');
  }catch(e){await capture('blocked');throw e;}finally{await c.close();}
 }
 assert.ok(adapted>0,'Fixture auth boundary not loaded');console.log('UX_02C_CART_CHECKOUT_CAPTURED',results.length);
}finally{await browser?.close();await server.close();}
