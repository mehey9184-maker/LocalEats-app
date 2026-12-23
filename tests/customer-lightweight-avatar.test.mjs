import test from 'node:test';import assert from 'node:assert/strict';import{readFileSync}from'node:fs';import{build}from'esbuild';import{createRequire}from'node:module';import React from'react';import{renderToStaticMarkup}from'react-dom/server';
const app=readFileSync('src/App.tsx','utf8'),entry=readFileSync('src/screens/auth/CompleteProfileScreen.tsx','utf8');
const profile=app.slice(app.indexOf('function ProfileScreen('),app.indexOf('const QuantityModal'));
test('pickup pilot customer profile and entry use a preset without upload, camera or cropper',()=>{
 for(const source of [profile,entry]){assert.match(source,/<LocalAvatarPicker/);assert.doesNotMatch(source,/uploadAvatar|type="file"|getUserMedia|showCropper|Take Photo|photoURL/);}
});
test('optional avatar menu renders vector choices without external image tags or mandatory gender information',async()=>{
 const r=await build({entryPoints:['src/components/LocalAvatar.tsx'],bundle:true,write:false,format:'cjs',platform:'node',external:['react','react-dom']});
 const m={exports:{}};new Function('require','module','exports',r.outputFiles[0].text)(createRequire(import.meta.url),m,m.exports);
 const {LocalAvatarPicker,LocalAvatarBadge,readLocalAvatar,writeLocalAvatar}=m.exports;
 const storage=new Map();const adapter={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)};
 assert.equal(readLocalAvatar('one',adapter),'initials');assert.equal(writeLocalAvatar('one','braids',adapter),true);assert.equal(readLocalAvatar('one',adapter),'braids');assert.equal(readLocalAvatar('two',adapter),'initials');assert.equal(writeLocalAvatar(null,'braids',adapter),false);
 const html=renderToStaticMarkup(React.createElement(LocalAvatarPicker,{uid:'one',name:'Local Friend'}));
 assert.match(html,/Choose avatar/);assert.doesNotMatch(html,/<img|type="file"|gender|https:/i);
 const badge=renderToStaticMarkup(React.createElement(LocalAvatarBadge,{uid:'one',name:'Local Friend',choice:'braids'}));assert.match(badge,/<svg/);assert.doesNotMatch(badge,/<img/);
});
test('Discover card polish adds a budget filter and results count without network calls',()=>{
 const discover=readFileSync('src/screens/DiscoverMealsScreen.tsx','utf8');
 assert.match(discover,/Under R30/);assert.match(discover,/Clear search/);assert.match(discover,/aria-live="polite"/);assert.doesNotMatch(discover,/fetch\(|supabase|Firestore|XMLHttpRequest/);
});
