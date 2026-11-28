// Native pointer feedback in the actual catalog components; synthetic selections only.
import {readFileSync,writeFileSync,mkdirSync,existsSync,rmSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {resolve,join} from 'node:path';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
const root=process.cwd(),out=resolve(process.argv[2]);mkdirSync(out,{recursive:true});
const require=createRequire(join(root,'package.json'));const {chromium}=require('playwright');
const {createServer}=await import(require.resolve('vite'));
const source=readFileSync('src/components/ShopCard.tsx','utf8');
const baseline=execFileSync('git',['show','ba4cc89a5c4dd0f2bd68228ea69a134959e2b2b7:src/components/ShopCard.tsx'],{encoding:'utf8'});
assert.equal(source.replace('h-9 min-h-[44px] min-w-[44px] max-w-full px-3.5 rounded-xl flex items-center justify-center gap-1.5 whitespace-nowrap shadow-sm','h-9 min-w-0 max-w-full px-3.5 rounded-xl flex items-center justify-center gap-1.5 whitespace-nowrap shadow-sm').replace('bg-[#C2410C] text-white shadow-orange-600/20 group-hover:bg-[#9A3412] active:scale-95 active:brightness-90 motion-reduce:active:scale-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-700 dark:focus-visible:outline-orange-400 cursor-pointer','bg-orange-600 text-white shadow-orange-600/20 group-hover:bg-orange-700 active:scale-95 active:brightness-90 motion-reduce:active:scale-100 cursor-pointer'),baseline);
const fx='tests/ux04b-temp-feedback.tsx',html='tests/ux04b-temp-feedback.html';
assert.ok(!existsSync(fx)&&!existsSync(html));let fixture=readFileSync('tests/ux03-depth-catalog-fixture.tsx','utf8');
const marker='showAlert={(title,message)=>setNotice(title+": "+message)}';
assert.ok(fixture.includes(marker));fixture=fixture.replace(marker,'onSelect={()=>{document.body.dataset.selected=String(Number(document.body.dataset.selected||0)+1);setNotice("Synthetic selection");}} showAlert={(title,message)=>{document.body.dataset.alerts=String(Number(document.body.dataset.alerts||0)+1);setNotice(title+": "+message);}}');
writeFileSync(fx,fixture);writeFileSync(html,'<!doctype html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body><div id="root"></div><script type="module" src="/tests/ux04b-temp-feedback.tsx"></script></body></html>');
let server,browser;
try{
 server=await createServer({root,configFile:join(root,'vite.config.ts'),server:{host:'127.0.0.1',port:0}});await server.listen();const origin='http://127.0.0.1:'+server.httpServer.address().port;browser=await chromium.launch({headless:true});let cases=0;
 for(const [width,height] of [[320,568],[390,844],[768,1024],[1366,900]])for(const dark of [false,true])for(const mode of ['no-preference','reduce'])for(const muted of ['unknown','outside']){
  const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:false,hasTouch:false,reducedMotion:mode,serviceWorkers:'block',permissions:[]});const errors=[],writes=[];
  await ctx.route('**/*',r=>{const req=r.request(),u=new URL(req.url());if(!['GET','HEAD'].includes(req.method())){writes.push(req.method());return r.abort();}if(u.origin===origin)return r.continue();if(u.hostname==='images.weserv.nl')return r.fulfill({status:200,contentType:'image/png',body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/B7sAAAAASUVORK5CYII=','base64')});return r.abort();});
  const p=await ctx.newPage();p.on('pageerror',e=>errors.push(String(e)));
  try{
   await p.goto(origin+'/'+html+'?muted='+muted,{waitUntil:'domcontentloaded'});await p.getByText('All verified demo menus loaded').waitFor();assert.equal(await p.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches),mode==='reduce');
   await p.evaluate(d=>{document.documentElement.classList.toggle('dark',d);document.querySelector('main').classList.toggle('bg-white',!d);document.querySelector('main').style.background=d?'#020617':'';},dark);
   const card=p.getByTestId('shop-slow-shop').locator(':scope > div').nth(1),button=card.getByRole('button',{name:'Add',exact:true}),mutedButton=p.getByTestId('shop-fast-shop').getByRole('button',{name:muted==='outside'?'Outside area':'Location needed',exact:true});
   const label=width+'-'+(dark?'dark':'light')+'-'+mode+'-'+muted;
   const state=el=>el.evaluate(e=>{const c=getComputedStyle(e),r=e.getBoundingClientRect(),card=e.parentElement.parentElement.parentElement,cr=card.getBoundingClientRect();const canvas=document.createElement('canvas');canvas.width=canvas.height=1;const ctx=canvas.getContext('2d',{willReadFrequently:true});const rgba=v=>{ctx.clearRect(0,0,1,1);ctx.fillStyle='#000';ctx.fillStyle=v;ctx.fillRect(0,0,1,1);return [...ctx.getImageData(0,0,1,1).data];};const rawFg=rgba(c.color),rawBg=rgba(c.backgroundColor);if(rawFg[3]!==255||rawBg[3]!==255)throw Error('Expected opaque button colours');const m=c.filter.match(/^brightness\(([\d.]+)\)$/);if(c.filter!=='none'&&!m)throw Error('Unexpected filter '+c.filter);const factor=m?Number(m[1]):1;const rgb=a=>a.slice(0,3).map(x=>Math.min(255,x*factor));const lum=a=>a.map(x=>x/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);const f=lum(rgb(rawFg)),b=lum(rgb(rawBg));return {rawFg,rawBg,filter:c.filter,ratio:(Math.max(f,b)+.05)/(Math.min(f,b)+.05),w:e.offsetWidth,h:e.offsetHeight,rect:{x:r.x,y:r.y,w:r.width,h:r.height},contained:r.x>=cr.x-.5&&r.right<=cr.right+.5&&r.bottom<=cr.bottom+.5,overflow:e.scrollWidth>e.clientWidth+1,focusVisible:e.matches(':focus-visible'),outline:c.outlineStyle,outlineWidth:c.outlineWidth,outlineColor:c.outlineColor,scale:c.scale,transform:getComputedStyle(card).transform,transition:c.transitionProperty,selected:Number(document.body.dataset.selected||0),alerts:Number(document.body.dataset.alerts||0)};});
   const check=(v,name)=>{assert.ok(v.ratio>=4.5,JSON.stringify({label,name,v}));assert.ok(v.w>=44&&v.h>=44&&v.contained&&!v.overflow,JSON.stringify({label,name,v}));};
   await button.scrollIntoViewIfNeeded();await p.mouse.move(1,1);await p.waitForTimeout(350);
   const rest=await state(button);check(rest,'rest');assert.deepEqual(rest.rawBg,[194,65,12,255]);assert.deepEqual(rest.rawFg,[255,255,255,255]);assert.equal(rest.selected,0);
   await p.screenshot({path:join(out,'customer-'+label+'-rest.png')});
   await button.hover();await p.waitForTimeout(350);const hover=await state(button);check(hover,'hover');assert.deepEqual(hover.rawBg,[154,52,18,255]);assert.deepEqual(hover.rawFg,rest.rawFg);
   await p.screenshot({path:join(out,'customer-'+label+'-hover.png')});
   await p.mouse.down();const frames=[];for(let i=0;i<12;i++){await p.evaluate(()=>new Promise(requestAnimationFrame));const v=await state(button);check(v,'press-frame');assert.equal(v.selected,0);frames.push(v);}
   const pressed=await state(button);check(pressed,'pressed');assert.equal(pressed.filter,'brightness(0.9)');assert.equal(pressed.selected,0);
   if(mode==='reduce'){assert.equal(pressed.transition,'none');assert.ok(frames.every(v=>v.scale==='none'||v.scale==='1'));assert.ok(frames.every(v=>v.transform===hover.transform));}
   await p.screenshot({path:join(out,'customer-'+label+'-pressed.png')});await p.mouse.up();await p.getByText('Synthetic selection',{exact:true}).waitFor();assert.equal((await state(button)).selected,1);
   await p.mouse.move(1,1);await button.focus();await p.keyboard.press('Shift+Tab');await p.keyboard.press('Tab');assert.ok(await button.evaluate(e=>document.activeElement===e));await p.waitForTimeout(350);
   const focus=await state(button);check(focus,'focus');assert.ok(focus.focusVisible&&focus.outline!=='none'&&parseFloat(focus.outlineWidth)>=2,JSON.stringify(focus));assert.deepEqual(focus.rawBg,rest.rawBg);
   await p.screenshot({path:join(out,'customer-'+label+'-focus.png')});await p.keyboard.press('Space');assert.equal((await state(button)).selected,2);
   await mutedButton.scrollIntoViewIfNeeded();await p.mouse.move(1,1);await p.waitForTimeout(350);const unavailable=await state(mutedButton);check(unavailable,'unavailable');assert.notDeepEqual(unavailable.rawBg,rest.rawBg);
   await mutedButton.click();await p.getByTestId('catalog-state').filter({hasText:muted==='outside'?'Outside your pickup area':'Location needed'}).waitFor();assert.equal((await state(button)).selected,2);assert.equal((await state(button)).alerts,1);
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);assert.deepEqual(errors,[]);assert.deepEqual(writes,[]);
   await p.screenshot({path:join(out,'customer-'+label+'-muted.png')});
   writeFileSync(join(out,'customer-'+label+'.json'),JSON.stringify({label,rest,hover,pressed,focus,unavailable,frames,selected:2,alerts:1},null,2));console.log('UX06B_ADD '+JSON.stringify({label,rest:rest.ratio,hover:hover.ratio,pressed:pressed.ratio,focus:focus.ratio,muted:unavailable.ratio,minPress:Math.min(...frames.map(x=>x.ratio)),target:[rest.w,rest.h],selected:2,alerts:1}));cases++;

  }finally{await ctx.close();}
 }
 console.log('UX06B_ADD_PASS '+JSON.stringify({cases,scope:'actual food action rest/hover/press/focus and reduced-motion; opaque rendered colors adjusted for brightness filter; native pointer and keyboard synthetic actions only'}));
}finally{await browser?.close();await server?.close();rmSync(fx,{force:true});rmSync(html,{force:true});}
