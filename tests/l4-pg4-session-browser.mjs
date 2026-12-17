// Actual original App effect vs guarded App effect from current branch, real React/Chromium.
import {chromium} from 'playwright';
import {build} from 'esbuild';
import ts from 'typescript';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
const pin='7c58a8c3c2442b5590da690ad0112b7ecf03e871';
function extract(source){const tree=ts.createSourceFile('App.tsx',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);let effect;function walk(n){if(ts.isCallExpression(n)&&n.expression.getText(tree)==='useEffect'&&n.arguments[0]?.getText(tree).includes('let readyInboxErrorShown')){assert.equal(effect,undefined);effect=n.arguments[0].getText(tree)}ts.forEachChild(n,walk)}walk(tree);assert.ok(effect);return effect}
const original=extract(execFileSync('git',['show',pin+':src/App.tsx'],{encoding:'utf8',maxBuffer:4*1024*1024}));
const guarded=extract(readFileSync('src/App.tsx','utf8'));
assert.notEqual(guarded,original);assert.ok(guarded.includes('customerPickupApi.orders(false,signal,current)'));assert.ok(guarded.includes('customerPickupApi.notifications(signal,current)'));
const entry=readFileSync('tests/l4-pg4-session-fixture.txt','utf8').replace('__ORIGINAL__',()=>original).replace('__GUARDED__',()=>guarded);
const bundle=(await build({stdin:{contents:entry,resolveDir:process.cwd(),loader:'tsx'},bundle:true,write:false,platform:'browser',format:'iife',define:{'import.meta.env':JSON.stringify({VITE_PICKUP_ORDERING_ENABLED:'false',VITE_LOCALEATS_API_URL:'',PROD:false})},plugins:[{name:'fixture-auth',setup(b){b.onLoad({filter:/[\\/]lib[\\/]firebase\.ts$/},()=>({loader:'js',contents:'export const auth={get currentUser(){const uid=globalThis.user===undefined?"fixture-a":globalThis.user;return uid?{uid,getIdToken:()=>globalThis.token(uid)}:null},beforeAuthStateChanged(fn){globalThis.before=fn;return ()=>{}},onAuthStateChanged(fn){globalThis.observer=fn;return ()=>{}}};'}));}}]})).outputFiles[0].text;
let calls=[],held=[],hold='history',revoked=false,rateLimit=false;
const json=(res,status,body,headers={})=>{res.writeHead(status,{'Content-Type':'application/json',...headers});res.end(JSON.stringify(body));};
const order=id=>({id,user_id:'fixture-a',status:'ready_for_pickup',delivery_type:'collection'});
const server=createServer((req,res)=>{
 const p=new URL(req.url,'http://localhost').pathname;
 if(p==='/'){res.setHeader('Content-Type','text/html');res.end('<!doctype html><div id="root"></div><script src="/bundle.js"></script>');return;}
 if(p==='/bundle.js'){res.setHeader('Content-Type','application/javascript');res.end(bundle);return;}
 assert.ok(['/api/v1/orders','/api/v1/notifications'].includes(p));assert.equal(req.method,'GET');
 const k=p.endsWith('orders')?'history':'inbox';calls.push({kind:k,auth:req.headers.authorization});
 if(req.headers.authorization!=='Bearer fb-fixture-a'||revoked){json(res,401,{success:false,code:'UNAUTHORIZED',error:'revoked'});return;}
 const n=calls.filter(c=>c.kind===k).length;
 const ok=()=>k==='history'?json(res,200,{success:true,orders:[order('order-'+n),{...order('foreign'),user_id:'fixture-b'}]}):json(res,200,{success:true,notifications:[{id:'ready-'+n,order_id:'order-'+n,occurred_at:'2026-12-18T00:00:00Z'}]});
 if(k===hold){held.push({res,release:ok});return;}
 if(k==='inbox'&&rateLimit){json(res,429,{success:false,code:'RATE_LIMITED',error:'retry'},{'Retry-After':'60'});return;}
 ok();
});
server.listen(0,'127.0.0.1');await once(server,'listening');const url='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
const report=(id,extra={})=>console.log('PG4_CUSTOMER '+JSON.stringify({id,...extra}));
async function until(fn){for(let i=0;i<150;i++){if(fn())return;await new Promise(r=>setTimeout(r,20));}throw Error('fixture condition timeout')}
async function page(mode,tokenHold=false){
 calls=[];held=[];revoked=false;rateLimit=false;
 const p=await browser.newPage({serviceWorkers:'block'});await p.route('**/*',r=>r.request().url().startsWith(url+'/')?r.continue():r.abort());await p.goto(url);
 await p.evaluate(({mode,tokenHold})=>{globalThis.tokenHold=tokenHold;globalThis.mount(mode)},{mode,tokenHold});return p;
}
const state=async p=>JSON.parse(await p.locator('#state').textContent());
const waitState=(p,fn)=>p.waitForFunction(fn,undefined,{timeout:3000});
const cycle=p=>p.evaluate(()=>{globalThis.switchUser('fixture-b');globalThis.switchUser('fixture-a')});
try{
 hold='history';let p=await page('original');await until(()=>held.length===1);await cycle(p);held[0].release();
 await waitState(p,()=>JSON.parse(document.querySelector('#state').textContent).orders.length===1);
 assert.equal((await state(p)).orders[0].id,'order-1');report('baseline-stale-history-published');await p.close();
 hold='history';p=await page('guarded');await until(()=>held.length===1);await cycle(p);
 await p.evaluate(()=>globalThis.wake());held[0].release();await until(()=>held.length===2);
 assert.deepEqual((await state(p)).orders,[]);assert.equal(calls.filter(c=>c.kind==='inbox').length,0);
 held[1].release();await waitState(p,()=>JSON.parse(document.querySelector('#state').textContent).notifications.length===1);
 assert.deepEqual((await state(p)).orders.map(o=>o.id),['order-2']);assert.equal(calls.filter(c=>c.kind==='inbox').length,1);report('guarded-history-stale-discard-fresh-wake-owned-only');await p.close();
 hold='inbox';p=await page('guarded');await until(()=>held.length===1);
 await waitState(p,()=>JSON.parse(document.querySelector('#state').textContent).orders[0]?.id==='order-1');await cycle(p);await p.evaluate(()=>globalThis.wake());held[0].release();await until(()=>held.length===2);
 assert.deepEqual((await state(p)).notifications,[]);held[1].release();
 await waitState(p,()=>JSON.parse(document.querySelector('#state').textContent).notifications[0]?.id==='ready-2');report('guarded-inbox-stale-discard-fresh-wake');await p.close();
 hold='history';p=await page('guarded',true);await p.waitForFunction(()=>!!globalThis.releaseToken);assert.equal(calls.length,0);
 await cycle(p);await p.evaluate(()=>{globalThis.wake();globalThis.releaseToken()});await until(()=>held.length===1);assert.equal(calls.length,1);held[0].release();
 await waitState(p,()=>JSON.parse(document.querySelector('#state').textContent).notifications.length===1);assert.equal(calls.length,2);report('stale-token-acquisition-no-request-or-claim');await p.close();
 hold='history';p=await page('guarded');await until(()=>held.length===1);revoked=true;held[0].release();
 await waitState(p,()=>JSON.parse(document.querySelector('#state').textContent).error!==null);
 assert.equal(calls.filter(c=>c.kind==='inbox').length,1);assert.deepEqual((await state(p)).notifications,[]);report('separate-second-read-rechecks-revocation');await p.close();
 hold='history';p=await page('guarded');await until(()=>held.length===1);rateLimit=true;held[0].release();
 await waitState(p,()=>JSON.parse(document.querySelector('#state').textContent).error!==null);await p.evaluate(()=>globalThis.wake());await until(()=>held.length===2);held[1].release();
 await waitState(p,()=>JSON.parse(document.querySelector('#state').textContent).orders[0]?.id==='order-2');assert.equal(calls.filter(c=>c.kind==='inbox').length,1);report('original-scoped-backoff-retained');await p.close();
 hold='history';p=await page('guarded');await until(()=>held.length===1);const pending=held[0];await p.evaluate(()=>globalThis.changeUid(null));await waitState(p,()=>{const s=JSON.parse(document.querySelector('#state').textContent);return s.pickupHistory===null&&s.orders.length===0&&s.notifications.length===0});await until(()=>pending.res.destroyed);assert.equal(calls.length,1);report('signout-aborts-and-clears');await p.close();
 report('FINAL',{fixture_only:true,separate_auth:true,public_orders:false,hosted_requests:0,ui_layout_changed:false});
}finally{await browser.close();server.closeAllConnections();await new Promise(r=>server.close(r));}
