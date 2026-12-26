import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {restorePickupCart,addPickupCartLine,changePickupCartLine} from "../src/services/pickupCartRules.ts";
import {readMenuCategoryOrder,storeDirectionsUrl,copyStoreAddress} from "../src/services/storefrontTools.ts";
import {pickupRecipientErrors} from "../src/services/pickupRecipient.ts";
import {readRememberedCart,persistRememberedCart,saveEntryChoices,cookieChoice} from "../src/services/entryConsent.ts";
const item={id:"kota",shopId:"shop",name:"Kota",image:"",price:25,quantity:1,specialInstructions:""};
test("restore validates a legacy-shaped basket, rejecting unclear totals, mixed shops and unsupported options",()=>{
 assert.deepEqual(restorePickupCart([item]).items,[{...item,selectedCustomizations:[]}]);
 for(const candidate of [[{...item,price:NaN}],[{...item,quantity:21}],[{...item,selectedCustomizations:[{name:"extra",price:1}]}],[item,{...item,shopId:"other"}]]) assert.equal(restorePickupCart(candidate).repaired,true);
});
test("cart quantity and notes limits are enforced across all instruction lines",()=>{
 const large={...item,quantity:19,specialInstructions:"No spice"};
 const second={...item,quantity:1,specialInstructions:"Extra spice"};
 const full=addPickupCartLine([large],second).items;
 assert.equal(full.length,2);
 assert.ok(addPickupCartLine(full,second).error);
 assert.ok(changePickupCartLine(full,second,1).error);
 assert.ok(addPickupCartLine([{...item,specialInstructions:"x".repeat(490)}],{...item,specialInstructions:"y".repeat(20)}).error);
 assert.equal(changePickupCartLine(full,second,-1).items.length,1);
});
test("saved basket scope never exposes another account and opt-out removes recovery",()=>{
 const map=new Map(),storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
 saveEntryChoices(storage,undefined,cookieChoice(true));
 persistRememberedCart(storage,[item],"account:A");assert.equal(readRememberedCart(storage,"account:A").length,1);
 assert.deepEqual(readRememberedCart(storage,"account:B"),[]);assert.deepEqual(readRememberedCart(storage,"guest"),[]);
 saveEntryChoices(storage,undefined,cookieChoice(false));persistRememberedCart(storage,[item],"account:A");assert.equal(map.has("cart"),false);
});
test("category preferences validate and directions use verified pins rather than ambiguous addresses",()=>{
 assert.deepEqual(readMenuCategoryOrder({getItem:()=>JSON.stringify(["A",null,"A","B"])},"shop"),["A","B"]);
 assert.deepEqual(readMenuCategoryOrder({getItem(){throw Error("denied");}},"shop"),[]);
 assert.match(storeDirectionsUrl({latitude:-26,longitude:28,address:"Unknown"}),/destination=-26%2C28/);
 assert.equal(storeDirectionsUrl({latitude:NaN,longitude:28,address:""}),null);
});
test("clipboard is truthful for denial, missing API and confirmed copy",async()=>{
 assert.equal(await copyStoreAddress("Somewhere",undefined),false);
 assert.equal(await copyStoreAddress("Somewhere",{writeText:async()=>{throw Error("denied");}}),false);
 assert.equal(await copyStoreAddress("Somewhere",{writeText:async()=>{}}),true);
});
test("recipient validates supported SA forms without inventing names",()=>{
 assert.deepEqual(pickupRecipientErrors("Example","0712345678"),{});
 assert.deepEqual(pickupRecipientErrors("Example","+27 71 234 5678"),{});
 for(const phone of ["123","07123456789","hello0712345678","+44 11 222 3333"])assert.ok(pickupRecipientErrors("Example",phone).phone);
 assert.ok(pickupRecipientErrors(" ","0712345678").name);
});
test("storefront and checkout present truthful accessible controls",()=>{
 const app=readFileSync("src/App.tsx","utf8"),sheet=readFileSync("src/components/PickupCheckoutSheet.tsx","utf8"),help=readFileSync("src/components/ShopChatModal.tsx","utf8"),sort=readFileSync("src/components/StorePriceSort.tsx","utf8");
 assert.match(app,/aria-expanded=\{!categoryCollapsed\}/);
 assert.match(app,/BlurUpImage[\s\S]*Pause slideshow/);
 assert.doesNotMatch(help,/fetch\("\/api\/shop-chat"/);
 assert.match(sort,/within categor/i);
 assert.match(sheet,/Discount/);assert.match(sheet,/Physical card machine/);assert.match(sheet,/Check pickup price/);
});
