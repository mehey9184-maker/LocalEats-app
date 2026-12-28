import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {build} from "esbuild";
import React from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {trackingPickups,pickupAttentionCount} from "../src/services/pickupOrderViews.ts";

const bundle=await build({stdin:{contents:'export {BottomNavigation} from "./src/components/BottomNavigation"; export {OrderAlertActionCard} from "./src/components/CustomerActionCards";',resolveDir:process.cwd()},platform:"node",packages:"external",format:"cjs",bundle:true,write:false});
const mod={exports:{}};
new Function("require","exports","module",bundle.outputFiles[0].text)(createRequire(import.meta.url),mod.exports,mod);
const {BottomNavigation,OrderAlertActionCard}=mod.exports;
const rows=Array.from({length:4},(_,i)=>({id:String(i),status:"ready_for_pickup",delivery_type:"collection",payment_status:i===1?"paid":"unpaid"}));
const active=trackingPickups(rows).length,remaining=pickupAttentionCount(rows,id=>id==="0");
function render(C,props){return renderToStaticMarkup(React.createElement(C,props));}
test("one hidden reminder does not subtract from four active pickups in navigation",()=>{
 assert.equal(active,4);assert.equal(remaining,3);
 const html=render(BottomNavigation,{currentScreen:"home",activeOrdersCount:active,attentionOrdersCount:remaining});
 assert.match(html,/Orders, 4 active pickups/);
 assert.match(html,/>4<\/span>/);
 assert.doesNotMatch(html,/>3<\/span>/);
});
test("Home identifies reminders separately and keeps them optional",()=>{
 const card=(count,attention)=>render(OrderAlertActionCard,{activeCount:count,attentionCount:attention,permission:"default"});
 assert.match(card(active,remaining),/4 active pickups · 3 reminders/);
 assert.match(card(2,1),/2 active pickups · 1 reminder</);
 assert.match(card(1,1),/1 active pickup</);
 assert.match(card(0,0),/Optional/);
 assert.match(card(1,0),/1 active pickup · 0 reminders/);
});
