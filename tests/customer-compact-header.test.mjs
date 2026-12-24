import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync,existsSync} from "node:fs";
const read=p=>readFileSync(p,"utf8");
test("Home presents three actions only, without duplicate Settings; Profile keeps Settings",()=>{
 const app=read("src/App.tsx");
 const header=app.slice(app.indexOf('id="home-sticky-header"'),app.indexOf("</header>",app.indexOf('id="home-sticky-header"')));
 assert.doesNotMatch(header,/settings-menu-toggle-btn|aria-label="App settings"/);
 assert.match(header,/<CustomerHeaderActions/);
 assert.match(app,/aria-label="App settings" onClick=\{onSettings\}/);
 assert.match(app,/onSettings=\{\(\)=>\{setPreviousScreen\("profile"\);setCurrentScreen\("settings"\);\}\}/);
});
test("Home action group fits three 44px controls and handles unread counts without shrinking",()=>{
 const file="src/components/CustomerHeaderActions.tsx";assert.ok(existsSync(file));
 const source=read(file),css=read("src/components/homePolish.css");
 assert.match(source,/data-home-action-group/);
 assert.match(source,/size-11 shrink-0/);
 assert.match(source,/Notifications, \$\{unreadCount\} unread/);
 assert.match(source,/<CustomerThemeButton/);
 assert.doesNotMatch(source,/<Settings|aria-label="App settings"|fetch\(/);
 assert.match(css,/\[data-home-action-group\][^}]*width:max-content/);
});
test("Guest Profile tab opens safe settings, protected editors keep their login gate",async()=>{
 const {profileTabDestination,profileDestination}=await import("../src/lib/profileAccess.ts");
 assert.equal(typeof profileTabDestination,"function","Profile tab routing helper required");
 for(const identity of [null,{uid:"guest",isAnonymous:true}]){
  assert.equal(profileTabDestination(identity,"guest"),"settings");
  assert.equal(profileDestination(identity,"guest","profile"),"login");
 }
 assert.equal(profileTabDestination({uid:"member"},"member"),"profile");
 assert.equal(profileTabDestination({uid:"member"},"different"),"login");
});
