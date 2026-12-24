import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=p=>JSON.parse(readFileSync(p,"utf8"));
const ledger=read("src/releases/customer.json").releases;
const semver=/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
const compare=(a,b)=>{const av=a.split(".").map(Number),bv=b.split(".").map(Number);return av[0]-bv[0]||av[1]-bv[1]||av[2]-bv[2];};
test("customer version and release ledger agree with package and lock",()=>{
 assert.ok(ledger.length>0);
 const version=ledger[0].version;
 assert.match(version,semver);
 assert.equal(read("package.json").version,version);
 assert.equal(read("package-lock.json").version,version);
 assert.equal(read("package-lock.json").packages[""].version,version);
 for(let i=0;i<ledger.length;i++){const r=ledger[i];assert.match(r.version,semver);assert.match(r.date,/^\d{4}-\d{2}-\d{2}$/);assert.ok(r.changes.length>=1&&r.changes.length<=5);assert.ok(r.changes.every(note=>typeof note==="string"&&note.trim()&&note.length<=120));if(i>0)assert.ok(compare(ledger[i-1].version,r.version)>0);}
});
test("release details are sourced from build record; target notes are bounded",async()=>{
 const {CUSTOMER_RELEASE,readCustomerReleaseInfo}=await import("../src/services/customerRelease.ts");
 assert.equal(CUSTOMER_RELEASE.version,ledger[0].version);
 assert.deepEqual(readCustomerReleaseInfo(CUSTOMER_RELEASE),{version:ledger[0].version,changes:ledger[0].changes});
 for(const invalid of [null,{version:"latest",changes:["note"]},{version:"4.1.0",changes:[]},{version:"4.1.0",changes:["x".repeat(121)]}])assert.equal(readCustomerReleaseInfo(invalid),null);
});
