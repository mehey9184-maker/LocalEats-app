import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
const read = name=>readFileSync(name,'utf8');
test('deferred photo uploads fail closed; no legacy storage or direct profile update path remains',()=>{
 const avatar=read('src/lib/avatar.ts');
 assert.match(avatar,/throw new Error\("AVATAR_UPLOAD_DISABLED"\)/);
 assert.doesNotMatch(avatar,/supabase\.storage|client-avatars\/\$\{|\.from\('profiles'\)/);
 assert.doesNotMatch(read('src/App.tsx'),/import \{ uploadClientAvatar \}/);
 assert.match(read('src/App.tsx'),/<LocalAvatarPicker/);
});
test('static production and local Express enforce compatible security headers',()=>{
 const server=read('server.ts');
 assert.match(server,/app\.disable\("x-powered-by"\)/);
 assert.match(server,/applyCustomerSecurityHeaders/);
 const headers=JSON.parse(read('vercel.json')).headers?.find(x=>x.source==='/(.*)')?.headers;
 assert.ok(headers);
 const map=Object.fromEntries(headers.map(h=>[h.key,h.value]));
 assert.equal(map['X-Content-Type-Options'],'nosniff');
 assert.equal(map['X-Frame-Options'],'SAMEORIGIN');
 assert.equal(map['Referrer-Policy'],'strict-origin-when-cross-origin');
 assert.match(map['Content-Security-Policy'],/object-src 'none'/);
 assert.match(map['Content-Security-Policy'],/base-uri 'self'/);
 assert.match(map['Content-Security-Policy'],/frame-ancestors 'self'/);
 // Deliberately avoid default CSP script restrictions and opener policies: the
 // app uses inline boot scripts and Google popups. Full CSP needs provider testing.
 assert.doesNotMatch(map['Content-Security-Policy'],/script-src|default-src/);
 assert.equal(map['Cross-Origin-Opener-Policy'],undefined);
});
test('npm lockfile has Vite in the patched 6.x line and no unsafe broad raw-body override',()=>{
 const pkg=JSON.parse(read('package.json')),lock=JSON.parse(read('package-lock.json'));
 assert.equal(pkg.dependencies.vite,'^6.4.6');assert.equal(pkg.devDependencies.vite,'^6.4.6');
 assert.match(lock.packages['node_modules/vite'].version,/^6\.4\.(?:[6-9]|\d{2,})$/);
 assert.equal(Object.keys(pkg.overrides||{}).some(k=>k.includes('raw-body')),false);
});

test('production Express headers match the Vercel static configuration; development stays iframe-compatible',async()=>{
 const {applyCustomerSecurityHeaders,customerProductionHeaders}=await import('../src/services/customerSecurityHeaders.ts');
 const express=(await import('express')).default;
 const {legacyOrderGuard}=await import('../legacyOrderGuards.ts');
 const app=express();app.disable('x-powered-by');
 app.use((req,res,next)=>{applyCustomerSecurityHeaders(res,req.path!=='/dev');next()});
 app.use(legacyOrderGuard);
 app.use(express.json({limit:'1kb'})); // bounded fixture only; production remains 10mb
 app.get('/dev',(_req,res)=>res.json({ok:true}));
 app.post('/echo',(req,res)=>res.json(req.body));
 const server=await new Promise(resolve=>{const s=app.listen(0,'127.0.0.1',()=>resolve(s));});
 const base='http://127.0.0.1:'+server.address().port;
 try{
  const send=(path,payload)=>fetch(base+path,{method:'POST',headers:{'Content-Type':'application/json'},body:payload});
  const good=await send('/echo',JSON.stringify({a:1}));
  assert.equal(good.status,200);assert.deepEqual(await good.json(),{a:1});
  const vercel=JSON.parse(read('vercel.json')).headers[0].headers;
  assert.deepEqual(Object.fromEntries(vercel.map(h=>[h.key,h.value])),customerProductionHeaders);
  for(const [name,value] of Object.entries(customerProductionHeaders))assert.equal(good.headers.get(name),value);
  assert.equal(good.headers.has('x-powered-by'),false);
  const invalid=await send('/echo','{');assert.equal(invalid.status,400);
  const oversized=await send('/echo',JSON.stringify({body:'x'.repeat(2000)}));assert.equal(oversized.status,413);
  const order=await send('/api/orders','{}');assert.equal(order.status,426);
  const dev=await fetch(base+'/dev');assert.equal(dev.status,200);assert.equal(dev.headers.get('x-content-type-options'),'nosniff');assert.equal(dev.headers.has('x-frame-options'),false);
 }finally{server.closeAllConnections?.();await new Promise(resolve=>server.close(resolve));}
});

test('scoped gRPC and build-only glob overrides use verified package APIs',async()=>{
 const {createRequire}=await import('node:module');const require=createRequire(import.meta.url);
 const grpc=require('@grpc/grpc-js');
 const s=new grpc.Server();
 const marshall=value=>Buffer.from(JSON.stringify(value));
 const unmarshall=buffer=>JSON.parse(buffer.toString());
 const service={check:{path:'/fixture.Security/Check',requestStream:false,responseStream:false,requestSerialize:marshall,requestDeserialize:unmarshall,responseSerialize:marshall,responseDeserialize:unmarshall}};
 s.addService(service,{check:(call,cb)=>cb(null,{received:call.request.value})});
 const port=await new Promise((resolve,reject)=>s.bindAsync('127.0.0.1:0',grpc.ServerCredentials.createInsecure(),(err,p)=>err?reject(err):resolve(p)));
 const Client=grpc.makeGenericClientConstructor(service,'Security');
 const client=new Client('127.0.0.1:'+port,grpc.credentials.createInsecure());
 try{
  const result=await new Promise((resolve,reject)=>client.check({value:'isolated'}, {deadline:Date.now()+3000},(err,v)=>err?reject(err):resolve(v)));
  assert.deepEqual(result,{received:'isolated'});
 }finally{client.close();s.forceShutdown();}
 const workboxRequire=createRequire(require.resolve('workbox-build/package.json'));
 const glob=workboxRequire('glob');
 assert.equal(typeof glob.globSync,'function');
 assert.ok(glob.globSync('src/releases/*.json',{cwd:process.cwd(),ignore:['**/node_modules/**']}).some(x=>x.includes('customer.json')));
});

test('updated Firebase SDKs initialise offline and reject malformed admin identity locally',async()=>{
 const {initializeApp,deleteApp}=await import('firebase/app');
 const {getFirestore,disableNetwork,terminate}=await import('firebase/firestore');
 const {getAuth}=await import('firebase/auth');
 const {initializeApp:adminInitialize,deleteApp:adminDelete}=await import('firebase-admin/app');
 const {getAuth:adminAuth}=await import('firebase-admin/auth');
 const app=initializeApp({apiKey:'fixture-only',projectId:'demo-localeats-security',appId:'fixture-only'},'security-fixture');
 const db=getFirestore(app);
 const admin=adminInitialize({projectId:'demo-localeats-security'},'security-fixture');
 try{
  await disableNetwork(db);
  assert.equal(getAuth(app).currentUser,null);
  await assert.rejects(()=>adminAuth(admin).verifyIdToken('not-a-jwt'));
 }finally{await terminate(db);await deleteApp(app);await adminDelete(admin);}
});
