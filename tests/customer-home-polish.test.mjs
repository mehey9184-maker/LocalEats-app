import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=p=>readFileSync(p,"utf8"),app=read("src/App.tsx"),css=read("src/components/homePolish.css"),nav=read("src/components/BottomNavigation.tsx"),tracker=read("src/components/ActiveOrderMiniTracker.tsx");
test("Home polish is scoped to Home without styling checkout or sign-in",()=>{
 assert.match(app,/currentScreen==="home"\?"le-home-polish":""/);
 assert.match(app,/le-home-content bg-white/);
 assert.match(app,/import "\.\/components\/homePolish\.css"/);
 assert.doesNotMatch(css,/#root>div\.fixed|min-height:0!important/);
});
test("five original nav destinations and actions remain unchanged",()=>{
 for(const id of ["home","discover","explore","orders","profile"])assert.match(nav,new RegExp('id="nav-tab-'+id+'"'));
 assert.match(css,/#persistent-bottom-navigation button\[aria-current=page\]/);
 assert.match(nav,/if \(screen === currentScreen\) return/);
});
test("pickup tracker reserves separate cart and non-cart positions and remains scoped to Home",()=>{
 assert.match(tracker,/data-home-pickup-tracker=\{currentScreen==="home"\?"true":undefined\}/);
 assert.match(tracker,/data-cart-present=\{hasCart\?"true":"false"\}/);
 assert.match(css,/\[data-cart-present="false"\]\{bottom:calc\(88px/);
 assert.match(css,/\[data-cart-present="true"\]\{bottom:calc\(170px/);
 assert.doesNotMatch(css,/#tour-help-trigger\{bottom:calc/);
 assert.match(read("src/components/AppHelp.tsx"),/const floatingGuide = currentScreen === "explore"/);
});

test("Home measures the real sticky header after the skeleton exits",()=>{
 assert.match(app,/const homeSkeletonVisible=loadingShops&&shops.length===0&&!fetchError/);
 assert.match(app,/useLayoutEffect\(\(\) *=>[\s\S]*?header\.offsetHeight[\s\S]*?\}, \[homeSkeletonVisible\]\)/);
 assert.match(app,/if \(homeSkeletonVisible\) \{[\s\S]*?<AppSkeletonLoader/);
});
