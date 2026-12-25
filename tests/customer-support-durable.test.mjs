import test from "node:test";
import assert from "node:assert/strict";
import {build} from "esbuild";
const b=await build({entryPoints:["src/services/customerSupport.ts"],bundle:true,write:false,format:"esm",platform:"node",logLevel:"silent",define:{"import.meta.env":"{}"}});
const {createSupportJournal,createSupportTransport}=await import("data:text/javascript;base64,"+Buffer.from(b.outputFiles[0].contents).toString("base64"));
const storage=()=>{const state=new Map();return {state,getItem:key=>state.get(key)??null,setItem:(key,value)=>state.set(key,value),removeItem:key=>state.delete(key)};};
const day=new Date().toISOString().slice(0,10);
const uuid="11111111-1111-4111-8111-111111111111";
const receipt="22222222-2222-4222-8222-222222222222";
const draft={email:"fixture@example.test",subject:"Example",message:"Synthetic support"};
test("durable marker is reserved before submission, resumes unchanged, contains no draft or contact data",async()=>{
 const s=storage(),first=createSupportJournal("guest",()=>s,()=>day,()=>uuid);
 const key=await first.reserve();
 assert.equal(key,day+":"+uuid);assert.match(JSON.stringify([...s.state]),/11111111/);
 const resumed=createSupportJournal("guest",()=>s,()=>day,()=>{throw Error("must reuse")});
 assert.equal(await resumed.reserve(),key);
 assert.equal(JSON.stringify([...s.state]).includes(draft.email),false);
 assert.equal(createSupportJournal("other",()=>s).read(),null);
 resumed.clear(key);assert.equal(resumed.read(),null);
});
test("unavailable persistence refuses submission, not an unsafe ephemeral key",async()=>{
 const journal=createSupportJournal("guest",()=>{throw Error("denied")},()=>day,()=>uuid);
 await assert.rejects(journal.reserve(),/SUPPORT_STORAGE_UNAVAILABLE/);
});
test("only exact receipt acknowledgement counts; timeout never fabricates success",async()=>{
 const transport=createSupportTransport("https://api.example.test",async(_url,options)=>{
  assert.equal(options.method,"POST");assert.equal(options.cache,"no-store");
  assert.equal(JSON.parse(options.body).request_key,day+":"+uuid);
  return new Response(JSON.stringify({success:true,status:"received",receipt,received_at:day+"T00:00:00Z"}),{headers:{"content-type":"application/json"}});
 },false,20);
 assert.equal((await transport.submit(day+":"+uuid,draft)).receipt,receipt);
 const bad=createSupportTransport("https://api.example.test",async()=>new Response(JSON.stringify({success:true,status:"received",receipt:""}),{headers:{"content-type":"application/json"}}),false,20);
 await assert.rejects(bad.submit(day+":"+uuid,draft),/SUPPORT_UNCONFIRMED/);
 const slow=createSupportTransport("https://api.example.test",()=>new Promise(()=>{}),false,10);
 await assert.rejects(slow.submit(day+":"+uuid,draft),/SUPPORT_UNCONFIRMED/);
});
