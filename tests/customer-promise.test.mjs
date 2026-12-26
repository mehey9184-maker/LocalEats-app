import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {build} from 'esbuild';
import {createRequire} from 'node:module';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
const read=p=>readFileSync(p,'utf8');
test('actual Settings shows a non-blocking About disclosure with four approved principles and separate privacy controls',async()=>{
 const built=await build({entryPoints:['src/screens/SettingsScreen.tsx'],bundle:true,write:false,format:'cjs',platform:'node',packages:'external'});
 const mod={exports:{}};new Function('require','module','exports',built.outputFiles[0].text)(createRequire(import.meta.url),mod,mod.exports);
 const html=renderToStaticMarkup(React.createElement(mod.exports.SettingsScreen,{userProfile:{},signedIn:false,onBack:()=>{},onLogout:()=>{},onProfile:()=>{},onOrderHistory:()=>{}}));
 assert.match(html,/<details[^>]*>\s*<summary[^>]*>[\s\S]*?About LocalEats/);
 for(const text of ['Good food. Closer to home.','Your time matters.','Your choice matters.','Your privacy matters.','Your community matters.','Review privacy information','Cookie preferences'])assert.ok(html.includes(text),text);
 assert.doesNotMatch(html,/guaranteed uptime|zero ads|100% secure/i);
});
test('existing optional welcome uses shared promise and preserves skip with no additional prompt',()=>{
 const welcome=read('src/components/CustomerCommunityIntro.tsx');
 assert.match(welcome,/CUSTOMER_PROMISE_TAGLINE/);
 assert.match(welcome,/Continue to LocalEats/);
 assert.doesNotMatch(welcome,/<iframe|fetch\(/);
 assert.match(read('src/components/StartupExperience.tsx'),/!entryNeeded&&entry\.privacy&&Boolean\(entry\.cookies\)/);
});
