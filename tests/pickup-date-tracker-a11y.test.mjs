import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {createRequire} from 'node:module';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {formatPickupHistoryDate} from '../src/services/pickupOrderViews.ts';
import {readFileSync} from 'node:fs';
test('history shows previous calendar year across Dec/Jan and keeps current year compact',()=>{
 const now=new Date('2027-01-01T01:00:00+02:00');const older='2026-12-31T23:59:00+02:00',current='2027-01-01T00:05:00+02:00';
 assert.match(formatPickupHistoryDate(older,now,'en-ZA'),/2026/);
 assert.doesNotMatch(formatPickupHistoryDate(current,now,'en-ZA'),/2027/);
 assert.match(formatPickupHistoryDate(older,new Date('2026-12-31T23:59:00+02:00'),'en-ZA'),/Dec/);
 for(const input of [null,undefined,'','not-a-timestamp','1','2026-02-30T10:00:00Z'])assert.equal(formatPickupHistoryDate(input,now,'en-ZA'),'Date unavailable');
});
const artifact=await build({entryPoints:['src/components/ActiveOrderMiniTracker.tsx'],bundle:true,write:false,platform:'node',format:'cjs',packages:'external'});
const mod={exports:{}};new Function('require','module','exports',artifact.outputFiles[0].text)(createRequire(import.meta.url),mod,mod.exports);
test('tracker has one native Track button with summary description, not a redundant click-only surface',()=>{
 const html=renderToStaticMarkup(React.createElement(mod.exports.ActiveOrderMiniTracker,{orders:[{id:'fixture',shop_id:'kitchen',delivery_type:'collection',status:'pending'}],shops:[{id:'kitchen',name:'Fixture kitchen'}],currentScreen:'home',onOpenTracking(){}}));
 assert.equal((html.match(/<button\b/g)??[]).length,2);
 assert.match(html,/<button[^>]+type="button"[^>]+aria-describedby="([^"]+)"[^>]*><span>Track<\/span>/);
 const id=html.match(/aria-describedby="([^"]+)"/)?.[1];assert.ok(html.includes(`id="${id}"`));
 assert.match(html,/Fixture kitchen/);assert.match(html,/Awaiting shop/);assert.match(html,/focus-visible:outline/);
 const source=readFileSync('src/components/ActiveOrderMiniTracker.tsx','utf8');assert.equal((source.match(/onClick=\{handleClick\}/g)??[]).length,1);
});
