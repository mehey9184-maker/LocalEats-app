import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {build} from 'esbuild';
import {createRequire} from 'node:module';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
const read=p=>readFileSync(p,'utf8');
const src=read('src/components/BottomNavigation.tsx'),css=read('src/components/homePolish.css'),global=read('src/index.css'),app=read('src/App.tsx');
const compiled=await build({entryPoints:['src/components/BottomNavigation.tsx'],bundle:true,write:false,format:'cjs',platform:'node',packages:'external'});
const m={exports:{}};new Function('require','module','exports',compiled.outputFiles[0].text)(createRequire(import.meta.url),m,m.exports);
const {BottomNavigation}=m.exports;
test('all five destinations use one selected visual rule and equal tap feedback on every route',()=>{
 assert.doesNotMatch(css,/\.le-home-polish\s+#persistent-bottom-navigation/);
 assert.match(css,/#persistent-bottom-navigation button\[aria-current=page\]\{color:#c2410c;background:#fff3e9\}/);
 assert.match(css,/\.dark #persistent-bottom-navigation button\[aria-current=page\]\{color:#fdba74;background:#431407\}/);
 assert.match(css,/button\[aria-current=page\]::before/);
 assert.match(css,/scrollbar-gutter:stable/);
 assert.match(css,/grid-template-columns:repeat\(5,minmax\(0,1fr\)\)/);
 for(const [screen,id] of [['home','home'],['discover','discover'],['explore','explore'],['order-tracking','orders'],['order-history','orders'],['profile','profile']]){
   const html=renderToStaticMarkup(React.createElement(BottomNavigation,{currentScreen:screen,onNavigate:()=>{},activeOrdersCount:2}));
   assert.equal((html.match(/aria-current="page"/g)||[]).length,1);
   assert.match(html,new RegExp('id="nav-tab-'+id+'"[^>]*aria-current="page"'));
   assert.equal((html.match(/active:scale-\[0\.98\]/g)||[]).length,5);
 }
 assert.match(src,/if \(isOrdersActive\) return;/);
});
test('Home, Discover and Map category/sort/radius buttons share semantic selection and 44px minimum',()=>{
 assert.match(global,/\.le-filter-chip\[aria-pressed\]\{min-height:44px/);
 assert.match(global,/\.le-filter-chip\[aria-pressed=true\]/);
 assert.match(app,/aria-pressed=\{isSelected\}/);
 assert.match(app,/aria-pressed=\{selectedCategory === cat\}/);
 assert.match(app,/aria-pressed=\{sortPriority === "distance"\}/);
 assert.match(app,/aria-pressed=\{maxDistance === dist\}/);
 assert.match(read('src/screens/DiscoverMealsScreen.tsx'),/aria-pressed=\{selected===value\}[^\n]*le-filter-chip/);
 assert.match(read('src/screens/DiscoverMealsScreen.tsx'),/aria-pressed=\{budget\}[^\n]*le-filter-chip/);
});
test('customer section header type shared across actual screens, with proper back buttons',()=>{
 for(const file of ['DiscoverMealsScreen','PickupTrackingScreen','OrderHistoryScreen','NotificationsScreen','SettingsScreen','ContactScreen']){
   assert.match(read('src/screens/'+file+'.tsx'),/le-customer-page-title/);
 }
 assert.match(app.slice(app.indexOf('function ProfileScreen(')),/le-customer-page-title flex-1 text-left/);
 assert.match(read('src/screens/ContactScreen.tsx'),/aria-label="Back"/);
});
test('corner hierarchy distinguishes bar/search capsules from cards and controls',()=>{
 assert.match(global,/--le-nav-radius: 999px/);
 assert.match(global,/--le-search-radius: 999px/);
 assert.match(global,/--le-card-radius: 20px/);
 assert.match(global,/--le-control-radius: 14px/);
 assert.match(css,/#persistent-bottom-navigation\{[^}]*border-radius:var\(--le-nav-radius\)/);
 assert.match(css,/button\{[^}]*border-radius:var\(--le-nav-item-radius\)/);
 assert.match(global,/\.le-search-field,\.le-search-shell\{border-radius:var\(--le-search-radius\)/);
 assert.match(global,/\.le-search-shell:focus-within,\.le-search-field:focus-visible\{outline:2px/);
 assert.match(app,/le-search-shell group relative flex-1/);
 assert.match(read('src/screens/DiscoverMealsScreen.tsx'),/le-search-field/);
 assert.doesNotMatch(app.slice(app.indexOf('id="header-search-input"'),app.indexOf('Right Action Icons Grouped')),/animate-pulse|focus:scale/);
});
