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
 assert.match(css,/#persistent-bottom-navigation button\[aria-current=page\]\{color:#c2410c;background:transparent\}/);
 assert.match(css,/\.le-nav-indicator\{[^}]*background:#fff3e9/);
 assert.match(css,/\.dark #persistent-bottom-navigation button\[aria-current=page\]\{color:#fdba74;background:transparent\}/);
 assert.match(css,/\.dark \.le-nav-indicator\{background:#431407\}/);
 assert.match(css,/\.le-nav-indicator::before/);
 assert.match(css,/scrollbar-gutter:stable/);
 assert.match(css,/grid-template-columns:repeat\(5,minmax\(0,1fr\)\)/);
 for(const [screen,id] of [['home','home'],['discover','discover'],['explore','explore'],['order-tracking','orders'],['order-history','orders'],['profile','profile'],['settings','profile']]){
   const html=renderToStaticMarkup(React.createElement(BottomNavigation,{currentScreen:screen,onNavigate:()=>{},activeOrdersCount:2}));
   assert.equal((html.match(/aria-current="page"/g)||[]).length,1);
   assert.equal((html.match(/data-nav-indicator="true"/g)||[]).length,1);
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
 assert.match(global,/--le-nav-radius: 9999px/);
 assert.match(global,/--le-search-radius: 9999px/);
 assert.match(global,/--le-card-radius: 20px/);
 assert.match(global,/--le-control-radius: 14px/);
 assert.match(css,/#persistent-bottom-navigation\{[^}]*border-radius:var\(--le-nav-radius\)/);
 assert.match(css,/button\{[^}]*border-radius:var\(--le-nav-item-radius\)/);
 assert.match(global,/\.le-search-field,\.le-search-shell\{border-radius:var\(--le-search-radius\)/);
 assert.match(global,/\.le-search-shell:focus-within,\.le-search-field:focus-visible\{outline:2px/);
 assert.match(app,/le-search-shell group relative flex-1/);
 assert.match(read('src/screens/DiscoverMealsScreen.tsx'),/le-search-field/);
 assert.doesNotMatch(app.slice(app.indexOf('id="header-search-input"'),app.indexOf('Three compact, equally tappable quick actions')),/animate-pulse|focus:scale/);
});

test('product surfaces have concentric inset corners and true nav capsules',()=>{
 assert.match(global,/--le-nav-item-radius: 9999px/);
 assert.match(global,/--le-product-radius: 24px/);
 assert.match(global,/--le-product-inset: 12px/);
 assert.match(global,/--le-product-inner-radius: calc\(var\(--le-product-radius\) - var\(--le-product-inset\) - var\(--le-product-border\)\)/);
 assert.match(global,/\.le-product-photo, \.le-product-action[\s\S]*border-radius: max\(0px, var\(--le-product-inner-radius\)\)/);
 const menu=read('src/components/ShopCard.tsx').split('export const MenuItemCard')[1];
 assert.match(menu,/le-product-card le-menu-product/);
 assert.match(menu,/le-product-photo size-20/);
 assert.match(menu,/le-product-action min-h-\[44px\]/);
 assert.match(menu,/whileTap=\{reduceMotion \? undefined/);
 assert.match(read('src/screens/DiscoverMealsScreen.tsx'),/le-product-bleed aspect-/);
});

test('compact chips retain actual 44px targets and box-contained visual paint',()=>{
 assert.match(global,/\.le-filter-chip\.le-compact-chip\[aria-pressed\]\{[\s\S]*min-height:44px;min-width:44px/);
 assert.match(global,/\.le-filter-chip\.le-compact-chip\[aria-pressed\]::before\{[\s\S]*inset:8px 1px;z-index:-1;pointer-events:none/);
 assert.match(global,/\.dark \.le-filter-chip\.le-compact-chip\[aria-pressed=true\]/);
 assert.match(read('src/screens/DiscoverMealsScreen.tsx'),/le-filter-chip le-compact-chip/);
 assert.match(read('src/components/StorePriceSort.tsx'),/aria-pressed=\{value===option\}/);
 assert.match(app,/<StorePriceSort value=\{priceSort\}/);
});


test('context notices fit content and navigation keeps five comfortable capsule targets',()=>{
 assert.match(css,/#persistent-bottom-navigation\{[^}]*max-width:440px/);
 assert.match(global,/\.le-context-action-card\{[\s\S]*padding:10px 12px;border-radius:16px/);
 assert.match(global,/\.le-context-action-card\{width:fit-content;max-width:min\(100%,640px\)/);
 assert.match(global,/\.le-context-actions button\{min-height:44px;min-width:44px/);
 assert.match(read('src/components/CustomerActionCards.tsx'),/le-context-action-card/);
 assert.match(read('src/components/CustomerActionCards.tsx'),/le-context-actions flex flex-wrap/);
 assert.match(app,/mx-4 mt-4 le-context-message/);
});
