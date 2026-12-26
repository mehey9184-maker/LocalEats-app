import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const s=readFileSync("src/screens/ContactScreen.tsx","utf8");
test("support links to the owner-supplied Facebook page safely, not a placeholder direct line",()=>{
 assert.match(s,/https:\/\/www\.facebook\.com\/profile\.php\?id=61597127125744/);
 assert.match(s,/target="_blank"[\s\S]{0,60}rel="noopener noreferrer"/);
 assert.doesNotMatch(s,/\+27 12 345 6789/);
});
test("failed support submission does not claim delivery or discard the message",()=>{
 const failure=s.slice(s.indexOf("}catch(err:any)"),s.indexOf("}finally",s.indexOf("}catch(err:any)")));
 assert.match(failure,/Message not sent/);
 assert.match(failure,/Submission not confirmed/);
 assert.match(failure,/setPending/);
 assert.doesNotMatch(failure,/setSent\(true\)|Message Received/);
});
