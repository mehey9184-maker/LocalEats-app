import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
test("pickup profiles have no mandatory delivery address or phone, but invalid supplied phone fails",()=>{
 const app=readFileSync("src/App.tsx","utf8");
 const block=app.slice(app.indexOf("const handleUpdateProfile = async ()"),app.indexOf("const handleUpdateProfile = async ()")+3800);
 assert.doesNotMatch(block,/Phone Number cannot be empty|Delivery address cannot be empty/);
 assert.match(block,/if \(phone\.trim\(\) && !validateSAPhone\(phone\)\)/);
 assert.match(app,/Delivery Address &amp; Pin|Delivery Address & Pin/);
});
test("explicit hosted profile edit does not report success or change the UI before server confirmation",()=>{
 const app=readFileSync("src/App.tsx","utf8");
 const block=app.slice(app.indexOf("const handleUpdateProfile = async (\n"),app.indexOf("const handleUpdateProfile = async (\n")+3000);
 assert.match(block,/await hostedProfileRequest/);
 assert.match(block,/capturePickupSession\(\)/);
 assert.ok(block.indexOf("await hostedProfileRequest")<block.indexOf("setUserProfile"));
 assert.doesNotMatch(block,/upsertProfileWithRPC|supabase\.auth\.updateUser/);
 assert.doesNotMatch(app,/All details verified & saved|Synced to cloud/);
});
