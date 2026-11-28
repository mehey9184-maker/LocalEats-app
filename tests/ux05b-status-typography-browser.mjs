// Actual accepted synthetic catalog fixture, one deliberately scoped style substitution.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {resolve,join} from 'node:path';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
const root=process.cwd(),out=resolve(process.argv[2]);mkdirSync(out,{recursive:true});
const require=createRequire(join(root,'package.json'));const {chromium}=require('playwright');
const {createServer}=await import(require.resolve('vite'));
const source=readFileSync('src/components/ShopCard.tsx','utf8');const base=execFileSync('git',['show','7f2b411fe1010e7245cd9c238dde36755d0aa13d:src/components/ShopCard.tsx'],{encoding:'utf8'});assert.equal(source.replace('text-[12px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2 leading-relaxed','text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2 leading-relaxed').replace('bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300 cursor-not-allowed','bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500 cursor-not-allowed'),base);
function sample(el){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=1;const ctx=canvas.getContext('2d',{willReadFrequently:true});
 const rgba=v=>{ctx.clearRect(0,0,1,1);ctx.fillStyle='#000';ctx.fillStyle=v;ctx.fillRect(0,0,1,1);const a=[...ctx.getImageData(0,0,1,1).data];return [a[0],a[1],a[2],a[3]/255];};
 const over=(a,b)=>[0,1,2].map(i=>a[i]*a[3]+b[i]*(1-a[3])).concat(1);
 const chain=[];for(let n=el;n;n=n.parentElement){const c=getComputedStyle(n);if(c.backgroundImage!=='none'||Number(c.opacity)!==1||c.filter!=='none')throw Error('Contrast requires flat unfiltered backgrounds: '+n.tagName);const v=rgba(c.backgroundColor);chain.push(v);if(v[3]===1)break;}
 let bg=[255,255,255,1];for(const v of chain.reverse())bg=over(v,bg);
 const c=getComputedStyle(el),fg=over(rgba(c.color),bg),lum=a=>a.slice(0,3).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);
 const l=lum(bg),k=lum(fg),r=el.getBoundingClientRect();return {text:el.innerText,color:c.color,fg:fg.slice(0,3),bg:bg.slice(0,3),ratio:(Math.max(l,k)+.05)/(Math.min(l,k)+.05),font:c.fontSize,weight:c.fontWeight,x:r.x,y:r.y,w:r.width,h:r.height};
}
const server=await createServer({root,configFile:join(root,'vite.config.ts'),server:{host:'127.0.0.1',port:0}});
let browser;
try{
 await server.listen();const origin='http://127.0.0.1:'+server.httpServer.address().port;browser=await chromium.launch({headless:true});let cases=0;
 for(const [width,height] of [[320,568],[390,844],[768,1024],[1366,900]])for(const dark of [false,true])for(const muted of ['unknown','outside']){
  const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:false,hasTouch:false,reducedMotion:'reduce',serviceWorkers:'block',permissions:[]});const writes=[],errors=[];
  await ctx.route('**/*',r=>{const req=r.request(),u=new URL(req.url());if(!['GET','HEAD'].includes(req.method())){writes.push(req.method());return r.abort();}if(u.origin===origin)return r.continue();if(u.hostname==='images.weserv.nl')return r.fulfill({status:200,contentType:'image/png',body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/B7sAAAAASUVORK5CYII=','base64')});return r.abort();});
  const p=await ctx.newPage();p.on('pageerror',e=>errors.push(String(e)));
  try{await p.goto(origin+'/tests/ux03-depth-catalog-fixture.html?muted='+muted,{waitUntil:'domcontentloaded'});await p.getByText('All verified demo menus loaded').waitFor();await p.evaluate(d=>{document.documentElement.classList.toggle('dark',d);document.querySelector('main').classList.toggle('bg-white',!d);document.querySelector('main').style.background=d?'#020617':'';},dark);
   const label=width+'-'+(dark?'dark':'light')+'-'+muted;await p.waitForTimeout(550);
   const capture=async mode=>{
    const v=await p.evaluate(({sampleSource})=>{const sample=Function('return ('+sampleSource+')')();const cards=[...document.querySelectorAll('[data-testid^="shop-"]')].map(n=>{const c=n.children[1],r=c.getBoundingClientRect(),d=c.querySelector('p.line-clamp-2'),b=c.querySelector('button'),q=b.getBoundingClientRect();return {id:n.dataset.testid,text:c.innerText,rect:[r.x,r.y,r.width,r.height],desc:sample(d),button:sample(b),buttonContained:q.x>=r.x&&q.right<=r.right+.5&&q.bottom<=r.bottom+.5,buttonOverflow:b.scrollWidth>b.clientWidth+1,shopName:n.firstElementChild.firstElementChild.getAttribute('aria-label')};});return {cards,scrollWidth:document.documentElement.scrollWidth};},{sampleSource:sample.toString()});
    await p.screenshot({path:join(out,'customer-'+label+'-'+mode+'.png'),fullPage:true});return v;
   };
   const after=await capture('new');
   await p.evaluate(()=>{for(const n of document.querySelectorAll('[data-testid^="shop-"]')){const c=n.children[1],d=c.querySelector('p.line-clamp-2'),b=c.querySelector('button');d.classList.remove('text-[12px]');d.classList.add('text-[11px]');if(b.classList.contains('cursor-not-allowed')){b.classList.remove('text-slate-600','dark:text-slate-300');b.classList.add('text-slate-400','dark:text-slate-500');}}});
   await p.waitForTimeout(350);const before=await capture('old');assert.equal(after.cards.length,2);assert.equal(before.scrollWidth,width);assert.equal(after.scrollWidth,width);
   for(let i=0;i<2;i++){const n=after.cards[i],o=before.cards[i];assert.equal(n.id,o.id);assert.equal(n.text,o.text);assert.equal(n.shopName,o.shopName);assert.equal(n.rect[2],o.rect[2]);assert.ok(n.rect[3]<=o.rect[3]+16,JSON.stringify({n,o}));assert.equal(n.desc.font,'12px');assert.equal(o.desc.font,'11px');assert.ok(n.desc.ratio>=4.5);assert.ok(n.buttonContained&&!n.buttonOverflow);assert.equal(n.button.text,o.button.text);if(n.id==='shop-fast-shop'){assert.ok(n.button.ratio>=4.5&&n.button.ratio>o.button.ratio,JSON.stringify({n,o}));}else assert.equal(n.button.ratio,o.button.ratio);}
   const mutedCard=p.getByTestId('shop-fast-shop').locator(':scope > div').nth(1);
   await mutedCard.getByRole('button',{name:muted==='outside'?'Outside area':'Location needed',exact:true}).click();
   await p.getByTestId('catalog-state').filter({hasText:muted==='outside'?'Outside your pickup area':'Location needed'}).waitFor();
   assert.deepEqual(errors,[]);assert.deepEqual(writes,[]);
   writeFileSync(join(out,'customer-'+label+'.json'),JSON.stringify({label,before,after,writes,errors,explanation:true},null,2));console.log('UX05B_CUSTOMER '+JSON.stringify({label,before:before.cards.map(c=>({id:c.id,font:c.desc.font,ratio:c.button.ratio,height:c.rect[3]})),after:after.cards.map(c=>({id:c.id,font:c.desc.font,ratio:c.button.ratio,height:c.rect[3]}))}));cases++;

  }finally{await ctx.close();}
 }
 console.log('UX05B_CUSTOMER_PASS '+JSON.stringify({cases,scope:'actual synthetic food description and unavailable button; rendered contrast, containment, original explanation'}));
}finally{await browser?.close();await server.close();}
