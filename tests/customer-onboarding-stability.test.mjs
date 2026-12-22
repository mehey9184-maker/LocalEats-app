import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(p,'utf8');
test('mobile consent and welcome surfaces avoid animated transparency and nested filters',()=>{
 const css=read('src/index.css');
 for(const p of ['CookieConsentBanner','PopiaLegalDrawer','CustomerCommunityIntro']){
  assert.match(read('src/components/'+p+'.tsx'),/le-onboarding-steady/,p);
 }
 assert.match(css,/@media \(max-width: 640px\)[\s\S]*\.le-onboarding-steady[\s\S]*animation:\s*none[\s\S]*backdrop-filter:\s*none/);
});
test('welcome opens before paint, focuses its heading without jumping, and dismisses once',()=>{
 const s=read('src/components/CustomerCommunityIntro.tsx');
 assert.match(s,/useLayoutEffect\(\(\)=>\{const d=dialog.current/);
 assert.match(s,/heading\.current\?\.focus\(\{preventScroll:true\}\)/);
 assert.match(s,/localStorage.setItem\(key,"dismissed"\)/);
});
test('privacy banner is not rendered beneath its open detail overlay',()=>{
 const s=read('src/components/PopiaLegalDrawer.tsx');
 assert.match(s,/enabled && !hasAcknowledged && !isOpen/);
});
