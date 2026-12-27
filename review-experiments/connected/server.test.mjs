import test from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {mkdtempSync,unlinkSync,rmdirSync} from "node:fs";
import {join} from "node:path";
import {tmpdir} from "node:os";
import {serve} from "./server.mjs";

import {testMenu} from "./test-menu.mjs";
const id=randomUUID();
async function save(menu,changes={}){
  const r=await fetch(menu.origin+"/api/local/menu/"+id,{method:"PUT",
    headers:{"Content-Type":"application/json",Origin:menu.origin,"X-Local-Menu":"1"},
    body:JSON.stringify({expected_revision:0,name:"Test meal",category:"Lunch",price:40,description:"",
      stock_quantity:2,is_available:true,dietary_tags:[],...changes})});
  assert.equal(r.status,200);
}
const order=()=>({request:randomUUID(),lines:[{id,name:"Test meal",quantity:1,price:40,notes:""}],total:4750,tip:0,address:"12 Practice Road",name:"Test",phone:"0000000000",notes:""});
function api(app){
  return async(role,path,body,status=200,headers={})=>{
    const response=await fetch(app.urls[role]+"/api/v1/"+role+"/"+path,{
      method:body?"POST":"GET",body:body?JSON.stringify(body):undefined,
      headers:{"Content-Type":"application/json",...headers}});
    assert.equal(response.status,status,path);
    return response.json();
  };
}
test("price validation, role separation and cross-origin refusal",async t=>{
  const menu=await testMenu();
  const app=await serve(":memory:",0,undefined,menu.file);
  t.after(async()=>{await app.close();await menu.close()});
  await save(menu);
  const call=api(app);
  await call("client","checkout",{...order(),total:1},409);
  await call("client","checkout",order(),403,{origin:app.urls.dashboard});
  await call("dashboard","checkout",order(),404);
  const {order:o}=await call("client","checkout",order());
  const base="orders/"+o.id+"/";
  await call("rider",base+"preparing",{revision:1},403);
  await call("dashboard",base+"claim",{},403);
  await call("client",base+"ready",{},404);
  await call("rider",base+"claim",{},409);
  assert.deepEqual((await call("rider","orders/available")).orders,[]);
});
test("duplicate checkout, stale kitchen updates, restart and dropped completion response",async()=>{
  const dir=mkdtempSync(join(tmpdir(),"le-local-")),file=join(dir,"order.sqlite");
  const menu=await testMenu();
  await save(menu);
  let app=await serve(file,0,undefined,menu.file);
  try{
    let call=api(app);
    const body=order();
    const pair=await Promise.all([call("client","checkout",body),call("client","checkout",body)]);
    const o=pair[0].order;
    assert.deepEqual(pair[0],pair[1]);
    assert.equal((await menu.read())[0].stock_quantity,1);
    await call("client","checkout",{...body,notes:"different"},409);
    const base="orders/"+o.id+"/";
    await call("dashboard",base+"ready",{revision:1},409);
    await call("dashboard",base+"preparing",{revision:1});
    await call("dashboard",base+"ready",{revision:1},409);
    await call("dashboard",base+"ready",{revision:2});
    const [offer]=(await call("rider","orders/available")).orders;
    assert.equal(offer.delivery_pin,undefined);
    assert.equal(offer.phone,undefined);
    await call("rider",base+"claim",{});
    await call("rider",base+"claim",{},409);
    await call("rider",base+"picked-up",{});
    await app.close();
    app=await serve(file,0,(_,path)=>path.endsWith("/delivered"),menu.file);
    call=api(app);
    assert.equal((await call("rider","orders/mine?scope=active")).orders[0].delivery_status,"picked_up");
    await call("rider",base+"delivering",{});
    await call("rider",base+"delivered",{delivery_pin:"wrong"},422);
    await call("rider",base+"delivered",{delivery_pin:o.delivery_pin},504);
    await call("rider",base+"delivered",{delivery_pin:o.delivery_pin},409);
    assert.equal((await call("client","receipt/"+body.request)).order.revision,7);
    assert.equal((await call("dashboard","orders")).orders.length,1);
    assert.equal((await call("rider","orders/mine?scope=history")).orders.length,1);
  }finally{await app.close();await menu.close();unlinkSync(file);rmdirSync(dir)}
});

test("menu edits, insufficient stock and simultaneous last-item checkouts",async t=>{
  const menu=await testMenu();
  const app=await serve(":memory:",0,undefined,menu.file);
  t.after(async()=>{await app.close();await menu.close()});
  const call=api(app);
  const catalog=async()=>(await call("client","menu")).shop.menu;
  assert.deepEqual(await catalog(),[]);
  await save(menu);
  assert.equal((await catalog())[0].price,40);
  await save(menu,{expected_revision:1,price:45,stock_quantity:1});
  await call("client","checkout",order(),409);
  const body=order();
  body.lines[0].price=45;
  body.total=5250;
  await call("client","checkout",{...body,total:9750,lines:[...body.lines,...body.lines]},409);
  await call("client","checkout",{...body,phone:""},400);
  assert.equal((await menu.read())[0].stock_quantity,1);
  const results=await Promise.all([body,{...body,request:randomUUID()}].map(input=>
    fetch(app.urls.client+"/api/v1/client/checkout",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(input)})));
  assert.deepEqual(results.map(r=>r.status).sort(),[200,409]);
  assert.equal((await catalog())[0].is_available,false);
  assert.equal((await menu.read())[0].stock_quantity,0);
  assert.equal((await call("client","orders")).orders.length,1);
});
