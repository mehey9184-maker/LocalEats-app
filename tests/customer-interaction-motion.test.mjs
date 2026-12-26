import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {build} from 'esbuild';
import {createRequire} from 'node:module';
const read=p=>readFileSync(p,'utf8');
const css=read('src/components/homePolish.css')+read('src/index.css'), app=read('src/App.tsx'), cart=read('src/components/CartDrawer.tsx');
const compiled=await build({entryPoints:['src/components/BottomNavigation.tsx'],bundle:true,write:false,format:'cjs',platform:'node',packages:'external'});
const m={exports:{}};new Function('require','module','exports',compiled.outputFiles[0].text)(createRequire(import.meta.url),m,m.exports);
const {BottomNavigation}=m.exports;
test('one persistent decorative nav pill moves across equal tabs, and semantic selection is immediate',()=>{
 for(const [screen,index] of [['home',0],['discover',1],['explore',2],['order-history',3],['profile',4],['settings',4]]){
  const html=renderToStaticMarkup(React.createElement(BottomNavigation,{currentScreen:screen,onNavigate:()=>{},activeOrdersCount:0}));
  assert.equal((html.match(/data-nav-indicator="true"/g)||[]).length,1);
  assert.match(html,new RegExp('--le-nav-offset:'+index*100+'%'));
  assert.equal((html.match(/aria-current="page"/g)||[]).length,1);
 }
 assert.match(css,/\.le-nav-indicator\{[^}]*transform:translateX\(var\(--le-nav-offset\)\)[^}]*transition:transform/);
 assert.match(css,/prefers-reduced-motion:reduce[^}]*\{[^}]*\.le-nav-indicator[^}]*transition:none/);
});
test('search overlay expands in a fixed header without hidden focus targets or focus delay',()=>{
 assert.match(app,/data-search-motion="true"[^>]*inert=\{!isHeaderSearching\}/);
 assert.match(css,/\.le-search-motion\{[^}]*transform-origin:right center[^}]*transition:/);
 assert.match(app,/searchInputRef\.current\?\.focus\(\{preventScroll:true\}\)/);
 assert.doesNotMatch(app,/setTimeout\(focusSearchInput/);
 assert.match(app,/e\.key === "Escape"/);
});
test('quantity value animates visually without interpolating authoritative values or dimensions',()=>{
 assert.match(cart,/<QuantityValue value=\{item\.quantity\}/);
 assert.match(app,/<QuantityValue value=\{quantity\}/);
 assert.match(css,/\.le-quantity-value\{[^}]*animation:le-quantity-enter/);
 assert.match(css,/prefers-reduced-motion:reduce[^}]*\{[^}]*\.le-quantity-value[^}]*animation:none/);
});
