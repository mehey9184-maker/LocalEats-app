import test from "node:test";import assert from "node:assert/strict";import{readFileSync}from"node:fs";
const cardPath="src/components/CustomerCommunityIntro.tsx";
test("optional community links open the owner's exact video/page without loading Facebook automatically",()=>{
 const s=readFileSync(cardPath,"utf8");assert.match(s,/4097580040373737/);assert.match(s,/61597127125744/);assert.match(s,/target="_blank" rel="noopener noreferrer"/);assert.doesNotMatch(s,/<iframe|<script|fetch\(/);assert.match(s,/localeats-community-intro-v1:/);
});
test("Home eligibility is scoped to new signed-in customers and help stays in Support",()=>{
 const app=readFileSync("src/App.tsx","utf8"),support=readFileSync("src/screens/ContactScreen.tsx","utf8");assert.match(app,/community=\{currentScreen === "home" && cart.length===0/);assert.match(app,/auth.currentUser\?\.uid===session.user.id/);assert.match(support,/How LocalEats works/);
});
