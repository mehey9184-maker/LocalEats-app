import {menuServer} from "../dashboard/localeats-api/local-menu.mjs";
import {createServer} from "node:http";
import {DatabaseSync} from "node:sqlite";
import {randomInt,randomUUID} from "node:crypto";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {mkdtempSync,unlinkSync,rmdirSync,readFileSync} from "node:fs";
import {once} from "node:events";
import {gzipSync} from "node:zlib";
import {fileURLToPath,pathToFileURL} from "node:url";

const roles=["client","dashboard","rider"];
const now=()=>new Date().toISOString();
const shop={id:"local-shop",name:"Corner Kitchen",shop_name:"Corner Kitchen",lat:-26.20,lng:28.00,
  latitude:-26.20,longitude:28.00,address:"Community Hall",linked_rider_id:"local-rider",is_open:true};
const fail=(message,status=409)=>{throw Object.assign(Error(message),{status})};
const steps={
  preparing:["pending","preparing",null],ready:["preparing","ready","finding_rider"],
  claim:["finding_rider","ready","rider_assigned"],"picked-up":["rider_assigned","dispatched","picked_up"],
  delivering:["picked_up","dispatched","delivering"],delivered:["delivering","completed","delivered"]
};
export async function serve(filename=":memory:",port=0,drop=()=>false,menuFile=":memory:"){
  // Two SQLite connections need the same catalog, even for an isolated test run.
  const temporary=menuFile===":memory:"?mkdtempSync(join(tmpdir(),"localeats-menu-")):null;
  if(temporary)menuFile=join(temporary,"menu.sqlite");
  const db=new DatabaseSync(filename);
  db.exec("CREATE TABLE IF NOT EXISTS orders (id TEXT PRIMARY KEY, request TEXT UNIQUE, input TEXT, data TEXT)");
  db.exec("PRAGMA busy_timeout=2500");
  db.prepare("ATTACH DATABASE ? AS catalog").run(menuFile);
  db.exec("CREATE TABLE IF NOT EXISTS catalog.menu(id TEXT PRIMARY KEY, revision INTEGER NOT NULL, item TEXT NOT NULL, created TEXT NOT NULL, updated TEXT NOT NULL)");
  const catalog=db.prepare("SELECT id,revision,item FROM catalog.menu ORDER BY rowid DESC");
  const saveStock=db.prepare("UPDATE catalog.menu SET item=?,revision=revision+1,updated=? WHERE id=?");
  function menu(){
    return catalog.all().map(({id,revision,item})=>{
      const data=JSON.parse(item);
      return {...data,id,revision,shopId:shop.id,shopName:shop.name,
        is_available:data.is_available===true&&data.stock_quantity!==0,
        displayPrice:"R "+data.price.toFixed(2)};
    });
  }
  const servers=[];
  const list=()=>db.prepare("SELECT data FROM orders ORDER BY rowid DESC").all().map(r=>JSON.parse(r.data));
  const find=id=>list().find(o=>o.id===id)??fail("Unknown order",404);
  function checkout(body){
    const {request,lines,tip,total,address,name,phone,notes}=body;
    if(typeof request!=="string"||!/^[a-f0-9-]{36}$/.test(request))fail("Missing checkout reference",400);
    const prior=db.prepare("SELECT * FROM orders WHERE request=?").get(request);
    if(prior){
      if(prior.input!==JSON.stringify(body))fail("Checkout reference already used");
      return JSON.parse(prior.data);
    }
    if(!Array.isArray(lines)||!lines.length||lines.length>60||!Number.isInteger(tip)||tip<0||tip>10000)
      fail("Check basket and tip.",400);
    const products=new Map(catalog.all().map(r=>[r.id,JSON.parse(r.item)]));
    const quantities=new Map();
    let subtotal=0,quantity=0;
    const items=lines.map(line=>{
      const product=products.get(line?.id);
      if(!product?.is_available||product.name!==line.name||line.price!==product.price)
        fail("The menu changed. Review the basket and add changed items again.");
      if(!Number.isInteger(line.quantity)||line.quantity<1||typeof line.notes!=="string"||line.notes.length>500)
        fail("Check item quantity and instructions.",400);
      const count=(quantities.get(line.id)||0)+line.quantity;
      if(count>20||(product.stock_quantity!==null&&count>product.stock_quantity))
        fail("Not enough stock for "+product.name+". Review your basket.");
      quantities.set(line.id,count);
      quantity+=line.quantity;
      subtotal+=Math.round(product.price*100)*line.quantity*(line.quantity>5?0.85:1);
      return {id:line.id,name:product.name,price:product.price,quantity:line.quantity,notes:line.notes};
    });
    subtotal=Math.round(subtotal);
    if(total!==subtotal+500+(subtotal?250:0)+tip)fail("Review menu prices and choose standard delivery.");
    for(const [id,count] of quantities){
      const product=products.get(id);
      if(product.stock_quantity===null)continue;
      product.stock_quantity-=count;
      if(!product.stock_quantity)product.is_available=false;
      saveStock.run(JSON.stringify(product),now(),id);
    }
    if(![address,name,phone,notes].every(x=>typeof x==="string"&&x.length<=500)||
       address.trim().length<5||!name.trim()||phone.replace(/\D/g,"").length<9)fail("Check recipient details",400);
    const order={id:randomUUID(),shop_id:shop.id,shop_name:shop.name,restaurant_name:shop.name,
      shop_address:shop.address,shop_lat:shop.lat,shop_lng:shop.lng,user_id:"local-customer",
      product_name:items.map(i=>i.quantity+" × "+i.name).join(", "),quantity,price:subtotal/100,total_price:total/100,total:total/100,
      delivery_fee:5,service_fee:subtotal?2.5:0,tip:tip/100,items,payment_method:"cash_on_delivery",
      city:"Practice area",customer_name:name,phone,customer_phone:phone,address,delivery_address:address,delivery_instructions:notes,
      lat:-26.202,lng:28.003,latitude:-26.202,longitude:28.003,customer_lat:-26.202,customer_lng:28.003,
      created_at:now(),updated_at:now(),revision:1,status:"pending",rider_id:null,delivery_status:null,
      delivery_type:"delivery",order_type:"delivery",is_delivery:true,delivery_pin:String(randomInt(1000,10000))};
    db.prepare("INSERT INTO orders VALUES(?,?,?,?)").run(order.id,request,JSON.stringify(body),JSON.stringify(order));
    return order;
  }
  function handle(role,path,method,body){
    const get=method==="GET";
    const view=o=>{
      const {delivery_pin,...rest}=o;
      if(role==="client")return o;
      if(role==="rider"&&!o.rider_id){
        for(const key of ["phone","customer_phone","customer_name","address","delivery_address","delivery_instructions"])delete rest[key];
        rest.address="Practice route";
      }
      return rest;
    };
    if(role==="client"){
      if(get&&path==="menu")return {shop:{...shop,is_active:true,distance:0.37,menu:menu()}};
      if(!get&&path==="checkout"){
        db.exec("BEGIN IMMEDIATE");
        try{
          const order=checkout(body);
          db.exec("COMMIT");
          return {order};
        }catch(error){db.exec("ROLLBACK");throw error}
      }
      if(get&&path.startsWith("receipt/")){
        const row=db.prepare("SELECT data FROM orders WHERE request=?").get(path.slice(8));
        return {order:row?JSON.parse(row.data):null};
      }
    }
    if(get&&path==="orders"&&role!=="rider")return {orders:list().map(view)};
    if(role==="rider"&&get){
      const scope={"orders/available":"available","orders/mine?scope=active":"active","orders/mine?scope=history":"history"}[path];
      if(scope)return {orders:list().filter(o=>scope==="available"?o.delivery_status==="finding_rider":
        o.rider_id==="local-rider"&&(o.status==="completed")===(scope==="history")).map(view)};
      if(/^orders\/[\da-f-]+$/.test(path)){
        const order=find(path.slice(7));
        if(order.rider_id!=="local-rider")fail("Not assigned",403);
        return {order:view(order)};
      }
    }
    const match=/^orders\/([a-f0-9-]+)\/([a-z-]+)$/.exec(path);
    if(get||!match||role==="client")fail("Unknown operation",404);
    const [,id,action]=match;
    const merchant=role==="dashboard";
    if(!Object.hasOwn(steps,action)||merchant!==["preparing","ready"].includes(action))fail("Wrong role",403);
    const order=find(id);
    const [before,status,delivery_status]=steps[action];
    if((merchant?order.status:order.delivery_status)!==before||
      (merchant&&body.revision!==order.revision))fail("Order changed. Refresh.");
    if(action==="claim"){
      if(list().some(o=>o.rider_id&&o.status!=="completed"))fail("Finish the current trip first");
      Object.assign(order,{rider_id:"local-rider",rider_name:"Local Rider"});
    }
    if(action==="delivered"&&body.delivery_pin!==order.delivery_pin)fail("Incorrect delivery PIN",422);
    Object.assign(order,{status,delivery_status,updated_at:now(),revision:order.revision+1});
    db.prepare("UPDATE orders SET data=? WHERE id=?").run(JSON.stringify(order),id);
    return {order:view(order)};
  }
  const close=async()=>{
    await Promise.all(servers.map(s=>new Promise(resolve=>{s.close(resolve);s.closeAllConnections()})));
    db.close();
    if(temporary){unlinkSync(menuFile);rmdirSync(temporary)}
  };
  try{
    for(const role of roles){
      const assets=new Map();
      const server=role==="dashboard"?menuServer(menuFile):createServer();
      const [editor]=server.listeners("request");
      if(editor)server.off("request",editor);
      server.on("request",async(req,res)=>{
        if(editor && (req.url==="/api/local/menu"||req.url.startsWith("/api/local/menu/")))return editor(req,res);
        res.setHeader("Cache-Control","no-store");
        res.setHeader("Content-Security-Policy","default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; media-src 'self' blob:; connect-src 'self'; worker-src blob:; frame-ancestors 'none'");
        const send=(code,data)=>res.writeHead(code,{"Content-Type":"application/json"}).end(JSON.stringify(data));
        try{
          const host="127.0.0.1:"+server.address().port;
          if(req.headers.host!==host||(req.headers.origin&&req.headers.origin!=="http://"+host)||
            (req.headers["sec-fetch-site"]==="cross-site"&&!(req.method==="GET"&&req.url==="/")))fail("Local access only",403);
          const type=Object.assign(Object.create(null),{"/":"text/html","/app.js":"text/javascript","/app.css":"text/css"})[req.url];
          if(req.method==="GET"&&type){
            if(!assets.has(req.url))assets.set(req.url,gzipSync(req.url==="/"
              ?'<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>LocalEats · Local '+role+'</title><link rel="stylesheet" href="/app.css"><div id="root"></div><script defer src="/app.js"></script>'
              :readFileSync(new URL("./dist/"+role+req.url,import.meta.url))));
            return res.writeHead(200,{"Content-Type":type+"; charset=utf-8","Content-Encoding":"gzip"}).end(assets.get(req.url));
          }
          const prefix="/api/v1/"+role+"/";
          if(!req.url.startsWith(prefix)||!["GET","POST"].includes(req.method))fail("Unknown endpoint",404);
          const path=req.url.slice(prefix.length);
          let body={};
          if(req.method==="POST"){
            if(req.headers["content-type"]!=="application/json")fail("JSON required",415);
            let raw="";
            req.setEncoding("utf8");
            for await(const chunk of req){raw+=chunk;if(raw.length>65536)fail("Too large",413)}
            try{body=JSON.parse(raw)}catch{fail("Invalid JSON",400)}
            if(!body||typeof body!=="object"||Array.isArray(body))fail("Invalid request",400);
          }
          const data=handle(role,path,req.method,body);
          if(req.method==="POST"&&drop(role,path))return send(504,{success:false,error:"Reply lost"});
          send(200,{success:true,...data});
        }catch(e){send(e.status||500,{success:false,error:e.status?e.message:"Local service unavailable"})}
      });
      server.listen(port?port+servers.length:0,"127.0.0.1");
      await once(server,"listening");
      servers.push(server);
    }
    return {close,urls:Object.fromEntries(roles.map((role,i)=>[role,"http://127.0.0.1:"+servers[i].address().port]))};
  }catch(e){await close();throw e}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const app=await serve(new URL("./orders.sqlite",import.meta.url),4721,undefined,
    fileURLToPath(new URL("../dashboard/.local-menu/menu.sqlite",import.meta.url)));
  console.log(app.urls);
}
