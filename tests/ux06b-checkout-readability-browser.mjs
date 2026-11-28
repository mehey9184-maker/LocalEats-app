import {chromium} from 'playwright';
import {createServer} from 'vite';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {resolve,join} from 'node:path';
import assert from 'node:assert/strict';
import {scan,summarize} from './ux01-measure.mjs';
const source=readFileSync('src/screens/CheckoutScreen.tsx','utf8'),cartSource=readFileSync('src/components/CartDrawer.tsx','utf8');
const prior=path=>execFileSync('git',['show','7168be1ee2dd4fff84e06e54982e7b32220fb352:'+path],{encoding:'utf8'});
const checkoutPairs=[["className=\"text-slate-500 hover:text-red-500 p-0.5 hover:bg-slate-50 rounded transition-colors\"","aria-label={`Decrease quantity of ${item.name}`}\n                        className=\"min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-red-600 dark:hover:text-red-400 p-0.5 hover:bg-slate-50 dark:hover:bg-slate-800 rounded transition-colors\""],["className=\"text-slate-500 hover:text-orange-600 p-0.5 hover:bg-slate-50 rounded transition-colors\"","className=\"min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-orange-700 dark:hover:text-orange-400 p-0.5 hover:bg-slate-50 dark:hover:bg-slate-800 rounded transition-colors\""],["className=\"flex items-center gap-3.5 w-full\"","className=\"flex items-center gap-3.5 w-full max-[480px]:flex-wrap\""],["className=\"flex items-center gap-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 px-2 py-1 rounded-xl shadow-sm shrink-0\"","className=\"flex items-center gap-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 px-2 py-1 rounded-xl shadow-sm shrink-0 max-[480px]:ml-auto\""],["className=\"text-[10px] font-black uppercase text-orange-600 hover:underline cursor-pointer shrink-0 ml-2\"","className=\"min-w-[44px] min-h-[44px] px-2 text-[10px] font-black uppercase text-orange-700 dark:text-orange-400 hover:underline cursor-pointer shrink-0 ml-2\""],["className=\"text-[9px] font-black uppercase tracking-widest text-slate-400 ml-1\"","className=\"text-[10px] font-black uppercase tracking-widest text-slate-600 dark:text-slate-300 ml-1\""],["rounded-2xl px-3.5 py-3 text-xs font-bold focus:ring-1 outline-none transition-all dark:text-white","rounded-2xl min-h-[44px] px-3.5 py-3 text-xs font-bold focus:ring-1 outline-none transition-all dark:text-white"],["className=\"text-slate-400 text-[10px] font-bold tracking-tight\"","className=\"text-slate-600 dark:text-slate-300 text-[11px] font-bold tracking-tight\""]];
const cartPairs=[["text-xs sm:text-sm font-black text-orange-600 dark:text-orange-400 shrink-0","text-xs sm:text-sm font-black text-orange-700 dark:text-orange-400 shrink-0"],["text-[10px] text-slate-400 font-semibold","text-[11px] text-slate-600 dark:text-slate-300 font-semibold"],["text-orange-600 dark:text-orange-400 font-mono","text-orange-700 dark:text-orange-400 font-mono"]];
const reverse=(value,pairs)=>[...pairs].reverse().reduce((v,[a,b])=>v.replaceAll(b,a),value);
assert.equal(reverse(source,checkoutPairs),prior('src/screens/CheckoutScreen.tsx'));assert.equal(reverse(cartSource,cartPairs),prior('src/components/CartDrawer.tsx'));
async function measure(locator){
 await locator.scrollIntoViewIfNeeded();
 return locator.evaluate(el=>{
  const canvas=document.createElement('canvas');canvas.width=canvas.height=1;const ctx=canvas.getContext('2d',{willReadFrequently:true});
  const rgba=v=>{ctx.clearRect(0,0,1,1);ctx.fillStyle='#000';ctx.fillStyle=v;ctx.fillRect(0,0,1,1);const a=[...ctx.getImageData(0,0,1,1).data];return [a[0],a[1],a[2],a[3]/255];};
  const over=(a,b)=>[0,1,2].map(i=>a[i]*a[3]+b[i]*(1-a[3])).concat(1);
  const chain=[];for(let n=el;n;n=n.parentElement){const c=getComputedStyle(n);if(c.backgroundImage!=='none'||Number(c.opacity)!==1||c.filter!=='none')throw Error('non-flat target background '+n.tagName);const v=rgba(c.backgroundColor);chain.push(v);if(v[3]===1)break;}
  let bg=[255,255,255,1];for(const v of chain.reverse())bg=over(v,bg);
  const c=getComputedStyle(el),fg=over(rgba(c.color),bg),lum=a=>a.slice(0,3).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);const l=lum(bg),k=lum(fg),r=el.getBoundingClientRect();
  const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
  return {text:el.innerText,ratio:(Math.max(l,k)+.05)/(Math.min(l,k)+.05),fg,bg,font:c.fontSize,w:el.offsetWidth,h:el.offsetHeight,hit:!!hit&&(hit===el||el.contains(hit)),overflow:el.scrollWidth>el.clientWidth+1,rect:{x:r.x,y:r.y,w:r.width,h:r.height}};
 });
}

const root=process.cwd(),out=resolve(process.argv[2]);mkdirSync(out,{recursive:true});
const server=await createServer({root,configFile:join(root,'vite.config.ts'),server:{host:'127.0.0.1',port:0}});
let browser;
try{
 await server.listen();const origin='http://127.0.0.1:'+server.httpServer.address().port;
 browser=await chromium.launch({headless:true});let cases=0;
 for(const [width,height] of [[320,568],[390,844],[768,1024],[1366,900]])for(const dark of [false,true])for(const mode of ['no-preference','reduce']){
  const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:width<500,hasTouch:width<500,reducedMotion:mode,serviceWorkers:'block',permissions:[]});
  const writes=[],errors=[],outbound=new Set();
  await ctx.route('**/*',r=>{const req=r.request(),u=new URL(req.url());if(!['GET','HEAD'].includes(req.method())){writes.push(req.method());return r.abort();}if(u.origin===origin)return r.continue();outbound.add(u.hostname);return r.abort();});
  const p=await ctx.newPage();p.on('pageerror',e=>errors.push(String(e)));p.setDefaultTimeout(15000);
  const key=width+'-'+(dark?'dark':'light')+'-'+mode,shell=p.getByTestId('ux06-shell');
  const record=[],targets=[];
  const target=async(name,locator,{size=false,hit=false}={})=>{const v=await measure(locator);assert.ok(v.ratio>=4.5,JSON.stringify({key,name,v}));if(size)assert.ok(v.w>=44&&v.h>=44,JSON.stringify({key,name,v}));if(hit)assert.ok(v.hit,JSON.stringify({key,name,v}));assert.ok(!v.overflow,JSON.stringify({key,name,v}));targets.push({name,...v});await p.screenshot({path:join(out,key+'-target-'+name+'.png')});return v;};
  async function capture(name){await p.waitForTimeout(650);const data=await p.evaluate(scan);const summary=summarize(data);record.push({name,data,summary});await p.screenshot({path:join(out,key+'-'+name+'.png'),fullPage:false});console.log('UX06_STAGE '+JSON.stringify({key,name,...summary}));}
  const qty=async n=>assert.equal(await shell.getAttribute('data-cart-qty'),String(n));
  try{
   await p.goto(origin+'/tests/ux06-customer-journey-fixture.html',{waitUntil:'domcontentloaded'});await p.getByRole('button',{name:'Explore local food'}).waitFor();
   await p.evaluate(d=>{document.documentElement.classList.toggle('dark',d);document.documentElement.style.background=d?'#020617':'#fff';document.body.style.background=d?'#020617':'#fff';},dark);await capture('01-welcome');
   await p.getByRole('button',{name:'Explore local food'}).click();
   await p.getByRole('button',{name:/Browse Only Kitchen.*Location needed/}).waitFor();await capture('02-home');
   await p.getByRole('button',{name:/Browse Only Kitchen.*Location needed/}).click();await p.getByRole('button',{name:'Location needed',exact:true}).click();await qty(0);
   await p.getByText(/Location needed: You can browse real menus/).waitFor();await capture('03-muted-explanation');
   await p.getByRole('button',{name:'Dismiss notification'}).click();await p.getByRole('button',{name:'Back to kitchens (fixture)'}).click();
   await p.getByRole('button',{name:/Demo Kitchen.*View menu/}).click();await p.getByRole('button',{name:'Add',exact:true}).waitFor();await capture('04-menu');
   await p.getByRole('button',{name:'Add',exact:true}).click();await qty(1);
   await p.getByRole('button',{name:/View shopping cart: 1 item/}).click();const dialog=p.getByRole('dialog',{name:'Your Food Cart'});await dialog.waitFor();await capture('05-cart');
   await target('unit-price',dialog.getByText('R 25.00 each',{exact:true}));await target('line-price',dialog.locator('span.text-orange-700.shrink-0').filter({hasText:'R 25.00'}));await target('total-price',dialog.locator('span.text-orange-700.font-mono').filter({hasText:'R 25.00'}));
   await dialog.getByRole('button',{name:'Increase quantity of Classic Demo Kota'}).click();await qty(2);
   await dialog.getByRole('button',{name:'Decrease quantity of Classic Demo Kota'}).click();await qty(1);
   await dialog.getByRole('button',{name:/Proceed to Checkout/}).click();
   await p.getByText('Secure Checkout',{exact:true}).waitFor();await p.getByText(/Ordering is temporarily disabled/).waitFor();await qty(1);await capture('06-checkout-details');
   for(const label of ['Receive Name','Mobile Number'])await target(label.replaceAll(' ','-'),p.getByText(label,{exact:true}));
   for(const placeholder of ['e.g. Thabo Mokoena','e.g. 072 123 4567']){const input=p.getByPlaceholder(placeholder);await input.scrollIntoViewIfNeeded();const r=await input.boundingBox();assert.ok(r.width>=44&&r.height>=44,JSON.stringify(r));targets.push({name:placeholder,w:r.width,h:r.height});}
   await p.getByRole('button',{name:/Continue to Payment Method/}).first().click();await p.getByRole('button',{name:/Continue to Final Review/}).first().waitFor();await capture('07-checkout-payment');
   const inc=p.getByRole('button',{name:'Increase quantity of Classic Demo Kota'}).last(),dec=p.getByRole('button',{name:'Decrease quantity of Classic Demo Kota'});await target('increase',inc,{size:true,hit:true});await target('decrease',dec,{size:true,hit:true});await inc.click();await qty(2);await dec.click();await qty(1);
   await target('cash-description',p.getByText('Pay cash directly to the shop assistant at the counter when you retrieve your order.',{exact:true}));await target('card-description',p.getByText("Simply swipe or tap your credit/debit card on the shop's terminal machine when you arrive to fetch your food.",{exact:true}));
   await p.getByRole('button',{name:/Continue to Final Review/}).first().click();
   await p.getByText(/Pay cash at the shop/).first().waitFor();await capture('08-checkout-review');
   const edits=p.getByRole('button',{name:'Edit',exact:true});assert.equal(await edits.count(),3);for(let i=0;i<3;i++)await target('edit-'+i,edits.nth(i),{size:true,hit:true});await edits.nth(2).click();await p.getByRole('button',{name:/Continue to Final Review/}).first().waitFor();await p.getByRole('button',{name:/Continue to Final Review/}).first().click();await p.getByText(/Pay cash at the shop/).first().waitFor();
   await qty(1);assert.equal(await p.getByRole('button',{name:/Place pickup order/i}).count(),0);
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);assert.deepEqual(errors,[]);assert.deepEqual(writes,[]);
   writeFileSync(join(out,key+'.json'),JSON.stringify({key,record,targets,errors,writes,blockedHosts:[...outbound],scope:'mounted components with synthetic route and cart state, no actual App router, no quote or order submission'},null,2));console.log('UX06B_CHECKOUT '+JSON.stringify({key,targets:targets.map(({name,ratio,w,h,font,hit})=>({name,ratio,w,h,font,hit}))}));cases++;
  }finally{await ctx.close();}
 }
 console.log('UX06B_CHECKOUT_PASS '+JSON.stringify({cases,stages:cases*8,scope:'actual Welcome, ShopCard, MenuItemCard, navigation, CartDrawer, CheckoutScreen; synthetic composition and zero writes; no live GPS/auth/order'}));
}finally{await browser?.close();await server.close();}
