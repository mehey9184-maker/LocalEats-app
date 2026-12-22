import test from "node:test";
import assert from "node:assert/strict";
import {build} from "esbuild";
import {createRequire} from "node:module";
import React from "react";
import {renderToStaticMarkup} from "react-dom/server";

test("actual review hook renders safely before session restoration and while signed out, even with feature off",async()=>{
 for(const flag of ["false","true"]){
  const result=await build({entryPoints:["src/hooks/usePickupMealReview.ts"],bundle:true,write:false,format:"cjs",platform:"node",external:["react","react-dom","sonner"],define:{"import.meta.env":JSON.stringify({VITE_PICKUP_MEAL_REVIEWS_ENABLED:flag})},
   plugins:[{name:"no-external-pickup-services",setup(b){b.onResolve({filter:/\/customerPickup$/},()=>({path:"isolated",namespace:"pickup"}));b.onLoad({filter:/.*/,namespace:"pickup"},()=>({contents:"export const capturePickupSession=()=>{throw Error('No requests during render')};export const customerPickupApi={};"}));}}]});
  const m={exports:{}};new Function("require","module","exports",result.outputFiles[0].text)(createRequire(import.meta.url),m,m.exports);
  function Startup({uid}){const review=m.exports.usePickupMealReview(uid,null,true,true);return React.createElement("div",null,review.prompt===null?"startup available":"unexpected review");}
  for(const uid of [undefined,"customer-a"])assert.match(renderToStaticMarkup(React.createElement(Startup,{uid})),/startup available/);
 }
});
