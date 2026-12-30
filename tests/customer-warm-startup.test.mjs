import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createStaticReleaseRecovery,immutableStaticPath} from '../src/services/staticReleaseRecovery.ts';

test('cover art is local, square, versioned and restricted to known release assets',()=>{
 for(const size of [180,192,512]){
  const path='/app-cover-v1-'+size+'.png',png=readFileSync('public'+path);
  assert.equal(png.readUInt32BE(16),size);assert.equal(png.readUInt32BE(20),size);
  assert.equal(immutableStaticPath(path),true);
 }
 for(const path of ['/api/v1/catalog/shops','/api/v1/orders','/uploads/app-cover-v1-192.png','/app-cover-v1-1024.png','/logo.png','/assets/product-abcdefgh.png'])assert.equal(immutableStaticPath(path),false,path);
 assert.equal(immutableStaticPath('/welcome-kota-v1.webp'),true);
 assert.doesNotMatch(readFileSync('src/main.tsx','utf8'),/serviceWorker\.register\(/);
 assert.doesNotMatch(readFileSync('src/lib/firebase.ts','utf8'),/firebase\/functions/);
 const skeleton=readFileSync('src/components/ShopFeedSkeleton.tsx','utf8');
 assert.match(skeleton,/aria-hidden="true"/);assert.match(skeleton,/motion-safe:animate-pulse/);
 assert.doesNotMatch(skeleton,/<button|<a\b|onClick=/);
});

test('warm navigation verifies all release digests in bounded parallel batches, including cover and welcome art',async()=>{
 const origin='https://fixture.invalid',memory=new Map(),checked=new Set();
 let awake=false,active=0,peak=0,calls=0;
 const storage={keys:async()=>[...memory.keys()],delete:async key=>memory.delete(key),open:async name=>{
  if(!memory.has(name))memory.set(name,new Map());const cache=memory.get(name);
  return {match:async key=>{
   if(awake&&name.startsWith('localeats-static-release-v1-')){
    const pathname=new URL(key).pathname;if(!pathname.startsWith("/__"))checked.add(pathname);
    active++;peak=Math.max(peak,active);
    await new Promise(resolve=>setTimeout(resolve,2));active--;
   }
   return cache.get(key)?.clone();
  },put:async(key,value)=>cache.set(key,value.clone())};
 }};
 const js=Array.from({length:8},(_,i)=>'assets/chunk'+i+'-abcdefgh.js');
 const art=['app-cover-v1-180.png','app-cover-v1-192.png','app-cover-v1-512.png','welcome-kota-v1.webp'];
 const release=createStaticReleaseRecovery({origin,storage,manifest:[{url:'index.html',revision:'fixture'},...js,...art.map(url=>({url,revision:'fixture'})),{url:'api/v1/catalog/shops',revision:'excluded'}],release:{version:'1.0.0',changes:['fixture']},network:async request=>{
  calls++;const p=new URL(request.url).pathname;
  assert.equal(request.credentials,'omit');assert.ok(!p.startsWith('/api/'));
  const mime=p.endsWith('.js')?'application/javascript':p.endsWith('.png')?'image/png':p.endsWith('.webp')?'image/webp':'text/html';
  const body=p==='/index.html'?'<html><head><script type="module" src="/assets/chunk0-abcdefgh.js"></script></head><body>fixture</body></html>':'fixture '+p;
  return new Response(body,{headers:{'Content-Type':mime}});
 }});
 await release.install();await release.activate();calls=0;awake=true;
 assert.equal((await release.navigate(new Request(origin+'/'))).status,200);
 assert.ok(peak>=2&&peak<=4,'bounded parallel cache checks: '+peak);
 assert.equal(checked.size,1+js.length+art.length);assert.equal(calls,0);
 const status=await release.status(),cache=memory.get('localeats-static-release-v1-'+status.selected.id);
 cache.set(origin+'/assets/chunk7-abcdefgh.js',new Response('tampered',{headers:{'Content-Type':'application/javascript'}}));
 assert.equal((await release.navigate(new Request(origin+'/'))).status,503,'A corrupt lazy chunk must not pass warm startup');
 assert.equal(calls,0);
});
