import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {mapPickupShop} from '../src/services/pickupMapping.ts';
import {menuHelpReply} from '../src/services/menuHelp.ts';
const app=readFileSync('src/App.tsx','utf8');
const home=app.slice(app.indexOf('function HomeScreen('),app.indexOf('function QRScannerModal('));
test('F4-M02 pickup pilot does not expose unsupported halal filtering or platform claims',()=>{
 assert.doesNotMatch(home,/id:\s*"halal"|value:\s*"Halal"|selectedQuickFilter\s*===\s*"Halal"|chip\.value\s*===\s*"Halal"/i);
 for(const id of ['all','favorites','nearby','kota','braai','open_now','top_rated']) assert.match(home,new RegExp('id: "'+id+'"'));
});
test('unverified hypothetical evidence never removes a genuine shop or becomes an authoritative verification',()=>{
 const base={id:'fictional-shop',name:'Fixture Kitchen',lat:-26.01,lng:28.18,is_active:true,opening_time:'08:00',closing_time:'17:00'};
 const rows=[
  {},
  {hypothetical_certificate:{branch:'different branch',status:'active'}},
  {hypothetical_certificate:{expiry:'2020-01-01',status:'active'}},
  {hypothetical_certificate:{status:'suspended'}},
  {hypothetical_certificate:{scope:'supplier only',status:'active'}},
  {hypothetical_certificate:{scope:'restaurant',status:'active',expiry:'2099-01-01'}},
 ];
 for(const fields of rows){
  const shop=mapPickupShop({...base,...fields},[{id:'meal',name:'Ordinary meal',price:20,is_available:true}]);
  assert.equal(shop.id,base.id);
  assert.equal(shop.menu.length,1);
  assert.equal(shop.menu[0].price,20);
  assert.doesNotMatch(menuHelpReply('Is this shop halal?',shop),/\b(?:certified|verified) halal\b/i);
  assert.match(menuHelpReply('Is this shop halal?',shop),/cannot confirm/i);
 }
});
