import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {createRequire} from 'node:module';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
const b=await build({entryPoints:['src/components/ActiveOrderMiniTracker.tsx'],bundle:true,write:false,platform:'node',format:'cjs',packages:'external'});
const mod={exports:{}}; new Function('require','module','exports',b.outputFiles[0].text)(createRequire(import.meta.url),mod,mod.exports);
const ready={id:'ready-a',user_id:'customer',shop_id:'shop-a',delivery_type:'collection',status:'ready_for_pickup'};
const pending={...ready,id:'pending-b',shop_id:'shop-b',status:'pending'};
const render=(orders,ack=()=>false)=>renderToStaticMarkup(React.createElement(mod.exports.ActiveOrderMiniTracker,{orders,shops:[{id:'shop-a',name:'Ready Kitchen'},{id:'shop-b',name:'Pending Kitchen'}],currentScreen:'home',onOpenTracking:()=>{},isReadyAcknowledged:ack}));
test('acknowledged Ready pickup is hidden from floating tracker, not another pending pickup',()=>{
 assert.match(render([ready]),/Ready Kitchen/);
 assert.equal(render([ready],id=>id==='ready-a'),'');
 assert.equal(render([{...ready,status:'ready'}],id=>id==='ready-a'),'');
 const html=render([ready,pending],id=>id==='ready-a');
 assert.match(html,/Pending Kitchen/);assert.doesNotMatch(html,/Ready Kitchen/);
 assert.match(render([pending],()=>true),/Pending Kitchen/);
});
