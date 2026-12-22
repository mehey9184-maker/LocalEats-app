import test from "node:test";
import assert from "node:assert/strict";
import {readEntryChoices,saveEntryChoices,cookieChoice,needsGuidedEntry,ENTRY_COOKIES,ENTRY_PRIVACY} from "../src/services/entryConsent.ts";
const storage=()=>{const data=new Map();return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}};
test("only explicit entry choices persist, remain valid after reload and preserve optional refusal",()=>{
 const s=storage();
 assert.deepEqual(readEntryChoices(s,"new",true),{privacy:false,cookies:null});
 saveEntryChoices(s,"new",cookieChoice(false));
 assert.deepEqual(readEntryChoices(s,"new",true),{privacy:true,cookies:cookieChoice(false)});
 assert.equal(readEntryChoices(s,"different",true).privacy,false);
 assert.equal(readEntryChoices(s,"existing",false).privacy,true);
});
test("existing consent is not repeated and malformed cookies are not accepted",()=>{
 const s=storage();s.setItem(ENTRY_PRIVACY,"acknowledged");s.setItem(ENTRY_COOKIES,'{"essential":true,"analytics":true}');
 assert.deepEqual(readEntryChoices(s),{privacy:true,cookies:null});
 saveEntryChoices(s,undefined,cookieChoice(true));
 assert.deepEqual(readEntryChoices(s),{privacy:true,cookies:cookieChoice(true)});
});
test("storage failures never imply consent",()=>{
 const s={getItem(){throw Error("denied")},setItem(){throw Error("denied")}};
 assert.deepEqual(readEntryChoices(s),{privacy:false,cookies:null});
 assert.throws(()=>saveEntryChoices(s,"new",cookieChoice(false)));
});

test("returning users and guests never get a surprise entry modal during startup",()=>{
 for(const uid of [undefined,"existing"])assert.equal(needsGuidedEntry({enabled:true,uid,newAccount:false,privacy:false,cookies:null}),false);
 assert.equal(needsGuidedEntry({enabled:true,uid:"new",newAccount:true,privacy:false,cookies:null}),true);
 assert.equal(needsGuidedEntry({enabled:true,uid:"new",newAccount:true,privacy:true,cookies:cookieChoice(false)}),false);
});
